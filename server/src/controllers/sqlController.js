
import {
  evaluateQuestionFixture,
  executePracticeQuery,
} from '../services/sqlEvaluationService.js';
import { resultsMatch } from '../services/sqlResultComparator.js';
import pool from '../config/db.js';

export const runSQLQuery = async (req, res) => {
  try {
    const query = req.body?.query;

    const result = await executePracticeQuery(query);

    return res.status(200).json({
      success: true,
      message: 'Query executed successfully.',
      data: result,
    });
  } catch (error) {
    console.error('SQL execution failed:', error.databaseCode || 'RequestError');

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.safeMessage ||
        'Something went wrong while running your query. Please try again.',
      ...(Number.isFinite(error.executionTimeMs)
        ? { executionTimeMs: error.executionTimeMs }
        : {}),
    });
  }
};

const safeSubmissionError = (res, error) => {
  console.error('SQL submission failed:', error.databaseCode || 'EvaluationError');
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.safeMessage || 'We could not evaluate this answer. Please try again.',
  });
};

export const submitSQLAnswer = async (req, res) => {
  const questionId = Number(req.body?.questionId);
  const query = req.body?.query;

  if (!Number.isSafeInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ success: false, message: 'Choose a practice question before submitting.' });
  }
  if (typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ success: false, message: 'Enter a SQL query before submitting your answer.' });
  }
  if (query.length > 10000) {
    return res.status(400).json({ success: false, message: 'This query is too long. Shorten it and try again.' });
  }

  let totalTestCases = 0;
  let passedTestCases = 0;
  let executionTimeMs = 0;
  let firstQueryFeedback = '';

  try {
    const questionResult = await pool.query(
      `SELECT id, points
       FROM questions
       WHERE id = $1 AND is_published = TRUE`,
      [questionId]
    );
    if (!questionResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'This practice question is not available for submissions.',
      });
    }

    const testCasesResult = await pool.query(
      `SELECT tc.expected_query,
              tc.order_matters,
              f.fixture_data
       FROM question_test_cases tc
       JOIN question_test_fixtures f ON f.id = tc.fixture_id
       WHERE tc.question_id = $1
       ORDER BY tc.case_order`,
      [questionId]
    );

    if (!testCasesResult.rows.length) {
      return res.status(503).json({
        success: false,
        message: 'Tests for this question are not available yet. Please try again later.',
      });
    }

    totalTestCases = testCasesResult.rows.length;
    for (const testCase of testCasesResult.rows) {
      try {
        const evaluation = await evaluateQuestionFixture(
          query,
          [testCase.expected_query],
          testCase.fixture_data
        );
        executionTimeMs += evaluation.executionTimeMs;
        const expected = evaluation.expectedResults[0];
        if (expected && resultsMatch(expected, evaluation.actualResult, testCase.order_matters)) {
          passedTestCases += 1;
        }
      } catch (error) {
        if (!error.isStudentQueryError) throw error;
        if (!firstQueryFeedback) firstQueryFeedback = error.safeMessage;
        if (Number.isFinite(error.executionTimeMs)) executionTimeMs += error.executionTimeMs;
      }
    }

    const isCorrect = totalTestCases > 0 && passedTestCases === totalTestCases;
    const client = await pool.connect();
    let transactionOpen = false;
    let pointsAwarded = 0;
    let alreadySolved = false;

    try {
      await client.query('BEGIN');
      transactionOpen = true;
      await client.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1::text || \':\' || $2::text, 0))',
        [req.userId, questionId]
      );

      const solvedResult = await client.query(
        `SELECT EXISTS (
           SELECT 1 FROM submissions
           WHERE user_id = $1 AND question_id = $2 AND is_correct = TRUE
         ) AS already_solved`,
        [req.userId, questionId]
      );
      alreadySolved = solvedResult.rows[0].already_solved;
      const firstSuccessfulSolve = isCorrect && !alreadySolved;
      if (firstSuccessfulSolve) {
        pointsAwarded = Number(questionResult.rows[0].points) || 0;
      }

      await client.query(
        `INSERT INTO submissions (
           user_id, question_id, submitted_query, is_correct, score,
           execution_time_ms, passed_test_cases, total_test_cases
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          req.userId,
          questionId,
          query,
          isCorrect,
          pointsAwarded,
          Math.round(executionTimeMs),
          passedTestCases,
          totalTestCases,
        ]
      );

      if (firstSuccessfulSolve) {
        await client.query(
          `INSERT INTO learning_activity (user_id, activity_type, reference_id)
           VALUES ($1, 'question_solved', $2)`,
          [req.userId, questionId]
        );
      }

      await client.query('COMMIT');
      transactionOpen = false;
    } catch (error) {
      if (transactionOpen) await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    const feedback = isCorrect
      ? alreadySolved
        ? 'All test cases passed. You have already earned points for this question.'
        : 'All test cases passed. Great work!'
      : firstQueryFeedback ||
        (passedTestCases > 0
          ? 'Some test data matched. Check the result columns, filters, joins, and aggregate values, then try again.'
          : 'The results did not match the expected output. Review the question and check your query logic.');

    return res.status(200).json({
      success: true,
      passed: isCorrect,
      status: isCorrect ? 'Passed' : 'Failed',
      attempted: true,
      solved: Boolean(alreadySolved || isCorrect),
      progressStatus: alreadySolved || isCorrect ? 'Solved' : 'Attempted',
      passedTestCases,
      totalTestCases,
      pointsAwarded,
      alreadySolved: Boolean(alreadySolved),
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
      feedback,
    });
  } catch (error) {
    return safeSubmissionError(res, error);
  }
};
