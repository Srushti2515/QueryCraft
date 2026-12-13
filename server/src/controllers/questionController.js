import pool from '../config/db.js';
import {
  evaluateQuestionFixture,
  getReferencedFixtureTableNames,
  resultRowsAsObjects,
  resolveFixtureTableDefinitions,
} from '../services/sqlEvaluationService.js';

const questionFields = `
  q.id,
  q.title,
  q.description,
  q.requirements,
  q.difficulty,
  q.topic,
  q.points,
  EXISTS (
    SELECT 1
    FROM submissions s
    WHERE s.user_id = $1
      AND s.question_id = q.id
  ) AS attempted,
  EXISTS (
    SELECT 1
    FROM submissions s
    WHERE s.user_id = $1
      AND s.question_id = q.id
      AND s.is_correct = TRUE
  ) AS solved`;

const unavailableSample = {
  sampleStatus: 'unavailable',
  datasetReference: null,
  sampleInput: null,
  sampleOutput: null,
};

const buildPublicSample = async (questionId) => {
  const result = await pool.query(
    `SELECT tc.fixture_id AS "datasetId",
            tc.expected_query AS reference_query,
            tc.table_definitions,
            fixture.fixture_key AS "datasetKey",
            fixture.fixture_data
     FROM question_test_cases tc
     JOIN question_test_fixtures fixture ON fixture.id = tc.fixture_id
     WHERE tc.question_id = $1 AND tc.is_public = TRUE
     ORDER BY tc.case_order, tc.id
     LIMIT 1`,
    [questionId]
  );
  if (!result.rows.length) return unavailableSample;

  const sampleCase = result.rows[0];
  const tableDefinitions = resolveFixtureTableDefinitions(sampleCase.table_definitions);
  const tableNames = getReferencedFixtureTableNames(sampleCase.reference_query);
  if (!tableNames.length) return unavailableSample;

  const tables = tableNames.map((name) => {
    const columns = tableDefinitions[name];
    const rows = sampleCase.fixture_data[name];
    if (!Array.isArray(rows)) throw new Error('Invalid public question sample dataset.');
    return {
      name,
      columns: columns.map(([columnName, dataType]) => ({ name: columnName, dataType })),
      rows: rows.map((row) => Object.fromEntries(
        columns.map(([columnName]) => [columnName, row[columnName] ?? null])
      )),
    };
  });

  const evaluation = await evaluateQuestionFixture(
    sampleCase.reference_query,
    [],
    sampleCase.fixture_data,
    sampleCase.table_definitions
  );
  const formattedResult = resultRowsAsObjects(evaluation.actualResult);

  return {
    sampleStatus: 'available',
    datasetReference: {
      id: sampleCase.datasetId,
      label: sampleCase.datasetKey,
    },
    sampleInput: {
      datasetId: sampleCase.datasetId,
      tables,
    },
    sampleOutput: {
      columns: formattedResult.columns,
      rows: formattedResult.rows,
      rowCount: formattedResult.rows.length,
    },
  };
};

export const getPracticeQuestions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${questionFields}
       FROM questions q
       WHERE q.is_published = TRUE
       ORDER BY q.id`,
      [req.userId]
    );

    return res.status(200).json({ success: true, questions: result.rows });
  } catch (error) {
    console.error('Practice questions error:', error.code || 'DatabaseError');
    return res.status(500).json({
      success: false,
      message: 'Unable to load practice questions.',
    });
  }
};

export const getPracticeQuestion = async (req, res) => {
  const questionId = Number(req.params.id);
  if (!Number.isSafeInteger(questionId) || questionId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid question ID.' });
  }

  try {
    const result = await pool.query(
      `SELECT ${questionFields}
       FROM questions q
       WHERE q.id = $2 AND q.is_published = TRUE`,
      [req.userId, questionId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'This practice question is not available.',
      });
    }

    let sample;
    try {
      sample = await buildPublicSample(questionId);
    } catch (error) {
      console.error('Public question sample could not be verified:', error.code || 'EvaluationError');
      sample = unavailableSample;
    }

    return res.status(200).json({
      success: true,
      question: { ...result.rows[0], ...sample },
    });
  } catch (error) {
    console.error('Practice question detail error:', error.code || 'DatabaseError');
    return res.status(500).json({
      success: false,
      message: 'Unable to load this practice question.',
    });
  }
};
