
import {
  evaluateQuestionFixture,
  executePracticeQuery,
  executeQuestionFixtureQuery,
  getReferencedFixtureTableNames,
  APPROVED_PRACTICE_TABLES,
  resultRowsAsObjects,
  resolveFixtureTableDefinitions,
} from '../services/sqlEvaluationService.js';
import { resultsMatch } from '../services/sqlResultComparator.js';
import { awardEligibleAchievements } from '../services/achievementService.js';
import pool from '../config/db.js';
import practicePool from '../config/practiceDb.js';

export const getPracticeSchema = async (req, res) => {
  const questionId = req.query.questionId === undefined
    ? null
    : Number(req.query.questionId);
  if (questionId !== null && (!Number.isSafeInteger(questionId) || questionId <= 0)) {
    return res.status(400).json({ success: false, message: 'Invalid question ID.' });
  }

  try {
    let questionDataset = null;
    if (questionId !== null) {
      const questionResult = await pool.query(
        `SELECT id, title, description, topic,
                to_jsonb(q) ->> 'requirements' AS requirements
         FROM questions q
         WHERE q.id = $1 AND q.is_published = TRUE`,
        [questionId]
      );
      if (!questionResult.rows.length) {
        return res.status(404).json({ success: false, message: 'This practice question is not available.' });
      }

      const question = questionResult.rows[0];
      const sampleResult = await pool.query(
        `SELECT tc.fixture_id AS dataset_id,
                tc.expected_query,
                tc.table_definitions
         FROM question_test_cases tc
         WHERE tc.question_id = $1 AND tc.is_public = TRUE
         ORDER BY tc.case_order, tc.id
         LIMIT 1`,
        [questionId]
      );
      const sample = sampleResult.rows[0];
      const tableDefinitions = sample
        ? resolveFixtureTableDefinitions(sample.table_definitions)
        : null;
      const fixtureTableNames = sample
        ? getReferencedFixtureTableNames(sample.expected_query)
        : [];
      questionDataset = {
        id: question.id,
        datasetId: sample?.dataset_id || null,
        title: question.title,
        label: `Question data · ${question.title}`,
        tables: fixtureTableNames.map((name) => ({
          name,
          columns: tableDefinitions[name].map(([column, dataType]) => ({
            name: column,
            dataType,
            nullable: true,
            isPrimaryKey: false,
            foreignKeys: [],
          })),
        })),
        relationships: [],
        constraintsDeclared: false,
      };
    }

    const [columnsResult, foreignKeysResult] = await Promise.all([
      practicePool.query(
      `SELECT column_info.table_name,
              column_info.column_name,
              CASE
                WHEN column_info.data_type = 'USER-DEFINED' THEN column_info.udt_name
                ELSE column_info.data_type
              END AS data_type,
              column_info.is_nullable = 'YES' AS nullable,
              column_info.ordinal_position,
              EXISTS (
                SELECT 1
                FROM information_schema.table_constraints primary_constraint
                JOIN information_schema.key_column_usage primary_column
                  ON primary_column.constraint_catalog = primary_constraint.constraint_catalog
                 AND primary_column.constraint_schema = primary_constraint.constraint_schema
                 AND primary_column.constraint_name = primary_constraint.constraint_name
                 AND primary_column.table_schema = primary_constraint.table_schema
                 AND primary_column.table_name = primary_constraint.table_name
                WHERE primary_constraint.constraint_type = 'PRIMARY KEY'
                  AND primary_column.table_schema = column_info.table_schema
                  AND primary_column.table_name = column_info.table_name
                  AND primary_column.column_name = column_info.column_name
              ) AS is_primary_key
       FROM information_schema.columns column_info
       WHERE column_info.table_schema = 'practice'
         AND column_info.table_name = ANY($1::TEXT[])
       ORDER BY column_info.table_name, column_info.ordinal_position`,
      [APPROVED_PRACTICE_TABLES]
      ),
      practicePool.query(
        `SELECT source_table.relname AS from_table,
                source_column.attname AS from_column,
                target_table.relname AS to_table,
                target_column.attname AS to_column,
                constraint_row.conname AS constraint_name
         FROM pg_catalog.pg_constraint constraint_row
         JOIN pg_catalog.pg_class source_table
           ON source_table.oid = constraint_row.conrelid
         JOIN pg_catalog.pg_namespace source_schema
           ON source_schema.oid = source_table.relnamespace
         JOIN pg_catalog.pg_class target_table
           ON target_table.oid = constraint_row.confrelid
         JOIN pg_catalog.pg_namespace target_schema
           ON target_schema.oid = target_table.relnamespace
         CROSS JOIN LATERAL unnest(constraint_row.conkey) WITH ORDINALITY source_key(attnum, key_order)
         CROSS JOIN LATERAL unnest(constraint_row.confkey) WITH ORDINALITY target_key(attnum, key_order)
         JOIN pg_catalog.pg_attribute source_column
           ON source_column.attrelid = source_table.oid
          AND source_column.attnum = source_key.attnum
         JOIN pg_catalog.pg_attribute target_column
           ON target_column.attrelid = target_table.oid
          AND target_column.attnum = target_key.attnum
         WHERE constraint_row.contype = 'f'
           AND source_schema.nspname = 'practice'
           AND target_schema.nspname = 'practice'
           AND source_table.relname = ANY($1::TEXT[])
           AND target_table.relname = ANY($1::TEXT[])
           AND source_key.key_order = target_key.key_order
         ORDER BY source_table.relname, source_column.attname,
                  target_table.relname, target_column.attname`,
        [APPROVED_PRACTICE_TABLES]
      ),
    ]);

    const tableMap = new Map();
    const relationships = new Map();
    for (const column of columnsResult.rows) {
      if (!tableMap.has(column.table_name)) {
        tableMap.set(column.table_name, { name: column.table_name, columns: [] });
      }
      tableMap.get(column.table_name).columns.push({
        name: column.column_name,
        dataType: column.data_type,
        nullable: column.nullable,
        isPrimaryKey: column.is_primary_key,
        foreignKeys: [],
      });
    }
    for (const foreignKey of foreignKeysResult.rows) {
      const sourceColumn = tableMap.get(foreignKey.from_table)?.columns
        .find((column) => column.name === foreignKey.from_column);
      if (!sourceColumn) continue;
      sourceColumn.foreignKeys.push({
        table: foreignKey.to_table,
        column: foreignKey.to_column,
        constraint: foreignKey.constraint_name,
      });
      const relationship = {
        fromTable: foreignKey.from_table,
        fromColumn: foreignKey.from_column,
        toTable: foreignKey.to_table,
        toColumn: foreignKey.to_column,
        constraint: foreignKey.constraint_name,
      };
      relationships.set(
        `${relationship.fromTable}.${relationship.fromColumn}:${relationship.toTable}.${relationship.toColumn}`,
        relationship
      );
    }

    return res.status(200).json({
      success: true,
      database: {
        schema: 'practice',
        label: 'Practice database',
        tables: [...tableMap.values()],
        relationships: [...relationships.values()],
      },
      questionDataset,
    });
  } catch (error) {
    console.error('Practice schema read failed:', error.code || 'DatabaseError');
    return res.status(503).json({ success: false, message: 'Unable to load database schema metadata.' });
  }
};

export const runSQLQuery = async (req, res) => {
  try {
    const query = req.body?.query;
    const questionId = req.body?.questionId === undefined || req.body?.questionId === null
      ? null
      : Number(req.body.questionId);
    if (questionId !== null && (!Number.isSafeInteger(questionId) || questionId <= 0)) {
      return res.status(400).json({ success: false, message: 'Choose a valid practice question.' });
    }

    let result;
    if (questionId === null) {
      result = await executePracticeQuery(query);
    } else {
      const sampleResult = await pool.query(
        `SELECT tc.table_definitions,
                fixture.fixture_data
         FROM questions q
         JOIN question_test_cases tc ON tc.question_id = q.id AND tc.is_public = TRUE
         JOIN question_test_fixtures fixture ON fixture.id = tc.fixture_id
         WHERE q.id = $1 AND q.is_published = TRUE
         ORDER BY tc.case_order, tc.id
         LIMIT 1`,
        [questionId]
      );
      if (!sampleResult.rows.length) {
        return res.status(503).json({
          success: false,
          message: 'A verified sample dataset is not available for this question yet.',
        });
      }
      const sample = sampleResult.rows[0];
      const evaluation = await executeQuestionFixtureQuery(
        query,
        sample.fixture_data,
        sample.table_definitions
      );
      const actual = resultRowsAsObjects(evaluation.actualResult);
      result = {
        columns: actual.columns,
        rows: actual.rows,
        rowCount: actual.rows.length,
        truncated: actual.truncated,
        rowLimit: 500,
        executionTimeMs: evaluation.executionTimeMs,
      };
    }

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
              tc.table_definitions,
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
          testCase.fixture_data,
          testCase.table_definitions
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

      await awardEligibleAchievements(client, req.userId);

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
