import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import pool from '../config/db.js';
import practicePool from '../config/practiceDb.js';
import { questionReferenceQueries, questionSeedRows } from '../config/questionTestSeedData.js';

const email = `sql-submission-check-${Date.now()}@example.invalid`;
const referenceEmail = `${email.replace('@', '-reference@')}`;
let userId;
let referenceUserId;
let server;

const submit = async (baseUrl, token, questionId, query, clientClaims = {}) => {
  const response = await fetch(`${baseUrl}/api/sql/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...clientClaims, questionId, query }),
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  assert.equal(result.attempted, true);
  assert.equal(typeof result.solved, 'boolean');
  assert.equal(/expected_query|fixture_data|expectedResults/i.test(JSON.stringify(result)), false);
  return result;
};

const getQuestions = async (baseUrl, token) => {
  const response = await fetch(`${baseUrl}/api/questions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  assert.equal(Array.isArray(result.questions), true);
  assert.equal(/expected_query|fixture_data|expectedResults/i.test(JSON.stringify(result)), false);
  assert.equal(new Set(result.questions.map((question) => String(question.id))).size, result.questions.length);
  return result.questions;
};

const questionStatus = (questions, questionId) => {
  const question = questions.find((item) => String(item.id) === String(questionId));
  assert.ok(question, `Question ${questionId} should be present in the practice list.`);
  return question.solved ? 'Solved' : question.attempted ? 'Attempted' : 'Not Attempted';
};

const progressCounts = (questions) => ({
  total: questions.length,
  attempted: questions.filter((question) => question.attempted).length,
  solved: questions.filter((question) => question.solved).length,
  remaining: questions.filter((question) => !question.solved).length,
});

const runQuery = async (baseUrl, token, query) => {
  const response = await fetch(`${baseUrl}/api/sql/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  assert.equal(Number.isFinite(result.data.executionTimeMs), true);
  return result.data;
};

const runQueryFailure = async (baseUrl, token, query, expectedStatus, messagePattern) => {
  const response = await fetch(`${baseUrl}/api/sql/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
  });
  const result = await response.json();
  assert.equal(response.status, expectedStatus, result.message);
  assert.equal(result.success, false);
  assert.match(result.message, messagePattern);
};

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured for the integration check.');
  const userResult = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ('SQL submission integration check', $1, 'test-only-placeholder')
     RETURNING id`,
    [email]
  );
  userId = userResult.rows[0].id;
  const referenceUserResult = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ('SQL reference integration check', $1, 'test-only-placeholder')
     RETURNING id`,
    [referenceEmail]
  );
  referenceUserId = referenceUserResult.rows[0].id;

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const referenceToken = jwt.sign({ userId: referenceUserId }, process.env.JWT_SECRET, { expiresIn: '5m' });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const initialQuestions = await getQuestions(baseUrl, token);
  const initialReferenceQuestions = await getQuestions(baseUrl, referenceToken);
  assert.equal(questionStatus(initialQuestions, 15), 'Not Attempted');
  assert.equal(questionStatus(initialReferenceQuestions, 15), 'Not Attempted');
  assert.deepEqual(progressCounts(initialQuestions), {
    total: questionSeedRows.length,
    attempted: 0,
    solved: 0,
    remaining: questionSeedRows.length,
  });

  const playgroundResult = await runQuery(
    baseUrl,
    token,
    'SELECT id, name FROM students ORDER BY id LIMIT 2'
  );
  assert.equal(playgroundResult.rowCount, 2);

  await runQuery(
    baseUrl,
    token,
    'SELECT id, name FROM students WHERE marks >= 80'
  );
  await runQuery(
    baseUrl,
    token,
    'SELECT e.name, d.department_name FROM employees e JOIN departments d ON e.department_id = d.id'
  );
  await runQuery(
    baseUrl,
    token,
    'SELECT department, COUNT(*) AS total FROM students GROUP BY department'
  );
  await runQuery(
    baseUrl,
    token,
    'SELECT id, name FROM students ORDER BY id DESC LIMIT 3'
  );

  await runQueryFailure(baseUrl, token, 'SELECT * FROM students WHRE id = 1', 400, /syntax error/i);
  await runQueryFailure(baseUrl, token, '   ', 400, /enter a SQL query/i);
  await runQueryFailure(baseUrl, token, 'SELECT * FROM missing_table', 400, /table could not be found/i);
  await runQueryFailure(baseUrl, token, 'SELECT missing_column FROM students', 400, /column could not be found/i);
  await runQueryFailure(
    baseUrl,
    token,
    'SELECT * FROM students; SELECT * FROM users',
    400,
    /only one SQL statement/i
  );
  for (const query of [
    'INSERT INTO students (name) VALUES (\'Unauthorized\')',
    'UPDATE students SET name = \'Unauthorized\'',
    'DELETE FROM students',
  ]) {
    await runQueryFailure(baseUrl, token, query, 400, /read-only/i);
  }
  await runQueryFailure(baseUrl, token, 'DROP TABLE students', 400, /read-only/i);
  await runQueryFailure(baseUrl, token, 'ALTER TABLE students ADD COLUMN hacked TEXT', 400, /read-only/i);
  await runQueryFailure(
    baseUrl,
    token,
    'SELECT * FROM users',
    400,
    /table could not be found|approved practice tables/i
  );

  await runQueryFailure(
    baseUrl,
    token,
    'SELECT count(*) FROM students s1 CROSS JOIN students s2 CROSS JOIN students s3 CROSS JOIN students s4 CROSS JOIN students s5 CROSS JOIN students s6 CROSS JOIN students s7 CROSS JOIN students s8 CROSS JOIN students s9 CROSS JOIN students s10',
    400,
    /took too long/i
  );

  const originalConnect = practicePool.connect;
  practicePool.connect = async () => {
    const error = new Error('Practice database connection refused');
    error.code = 'ECONNREFUSED';
    throw error;
  };
  try {
    await runQueryFailure(
      baseUrl,
      token,
      'SELECT * FROM students',
      503,
      /database connection is temporarily unavailable/i
    );
  } finally {
    practicePool.connect = originalConnect;
  }

  const firstCorrect = await submit(
    baseUrl,
    token,
    15,
    'SELECT id, name, email FROM customers WHERE email IS NULL',
    {
      points: 999999,
      pointsAwarded: 999999,
      score: 999999,
      passedTestCases: 0,
      totalTestCases: 0,
      isCorrect: false,
      userId: referenceUserId,
    }
  );
  assert.deepEqual([firstCorrect.status, firstCorrect.passedTestCases, firstCorrect.totalTestCases, firstCorrect.pointsAwarded], ['Passed', 2, 2, 20]);
  assert.deepEqual([firstCorrect.solved, firstCorrect.progressStatus], [true, 'Solved']);

  const afterFirstSolve = await getQuestions(baseUrl, token);
  const otherUserAfterFirstSolve = await getQuestions(baseUrl, referenceToken);
  assert.equal(questionStatus(afterFirstSolve, 15), 'Solved');
  assert.equal(questionStatus(otherUserAfterFirstSolve, 15), 'Not Attempted');
  assert.deepEqual(progressCounts(afterFirstSolve), {
    total: questionSeedRows.length,
    attempted: 1,
    solved: 1,
    remaining: questionSeedRows.length - 1,
  });

  const repeatedCorrect = await submit(
    baseUrl,
    token,
    15,
    'SELECT id, name, email FROM customers WHERE email IS NULL',
    { points: 999999, score: 999999, passedTestCases: 999, userId: referenceUserId }
  );
  assert.deepEqual([repeatedCorrect.status, repeatedCorrect.passedTestCases, repeatedCorrect.totalTestCases, repeatedCorrect.pointsAwarded, repeatedCorrect.alreadySolved], ['Passed', 2, 2, 0, true]);

  const partial = await submit(
    baseUrl,
    token,
    15,
    'SELECT id, name, email FROM customers WHERE email IS NULL AND id = 3'
  );
  assert.deepEqual([partial.status, partial.passedTestCases, partial.totalTestCases, partial.pointsAwarded], ['Failed', 1, 2, 0]);

  const incorrect = await submit(
    baseUrl,
    token,
    15,
    'SELECT id, name, email FROM customers WHERE email IS NOT NULL',
    {
      points: 999999,
      pointsAwarded: 999999,
      score: 999999,
      passedTestCases: 2,
      totalTestCases: 2,
      isCorrect: true,
      userId: referenceUserId,
    }
  );
  assert.deepEqual([incorrect.status, incorrect.passedTestCases, incorrect.totalTestCases], ['Failed', 0, 2]);
  assert.equal(incorrect.solved, true, 'A failed resubmission must not unset a previously solved status.');

  const firstFailedAttempt = await submit(
    baseUrl,
    token,
    4,
    'SELECT missing_column FROM students'
  );
  assert.deepEqual(
    [firstFailedAttempt.status, firstFailedAttempt.solved, firstFailedAttempt.progressStatus],
    ['Failed', false, 'Attempted']
  );
  const afterFailedAttempt = await getQuestions(baseUrl, token);
  assert.equal(questionStatus(afterFailedAttempt, 4), 'Attempted');
  assert.equal(questionStatus(afterFailedAttempt, 1), 'Not Attempted');

  const orderedCorrect = await submit(
    baseUrl,
    token,
    17,
    'SELECT name, salary FROM employees ORDER BY salary DESC'
  );
  assert.deepEqual([orderedCorrect.status, orderedCorrect.passedTestCases, orderedCorrect.totalTestCases, orderedCorrect.pointsAwarded], ['Passed', 2, 2, 10]);

  const unorderedMismatch = await submit(
    baseUrl,
    token,
    17,
    'SELECT name, salary FROM employees'
  );
  assert.equal(unorderedMismatch.status, 'Failed');

  const unorderedRows = await submit(
    baseUrl,
    token,
    3,
    'SELECT DISTINCT department FROM students ORDER BY department DESC'
  );
  assert.deepEqual([unorderedRows.status, unorderedRows.passedTestCases, unorderedRows.totalTestCases, unorderedRows.pointsAwarded], ['Passed', 2, 2, 10]);

  const numericAggregate = await submit(
    baseUrl,
    token,
    26,
    'SELECT SUM(total_amount)::double precision FROM orders'
  );
  assert.deepEqual([numericAggregate.status, numericAggregate.passedTestCases, numericAggregate.totalTestCases, numericAggregate.pointsAwarded], ['Passed', 2, 2, 20]);

  const rejectedWrite = await submit(
    baseUrl,
    token,
    15,
    'DELETE FROM customers'
  );
  assert.deepEqual([rejectedWrite.status, rejectedWrite.passedTestCases, rejectedWrite.totalTestCases], ['Failed', 0, 2]);

  const rejectedUnauthorizedTable = await submit(
    baseUrl,
    token,
    15,
    'SELECT * FROM users'
  );
  assert.equal(rejectedUnauthorizedTable.status, 'Failed');

  const rejectedPersistentPracticeTable = await submit(
    baseUrl,
    token,
    15,
    'SELECT id, name, email FROM practice.students'
  );
  assert.equal(rejectedPersistentPracticeTable.status, 'Failed');

  const rejectedMultipleStatements = await submit(
    baseUrl,
    token,
    15,
    'SELECT * FROM students; SELECT * FROM users'
  );
  assert.equal(rejectedMultipleStatements.status, 'Failed');

  const syntaxError = await submit(
    baseUrl,
    token,
    15,
    'SELECT * FROM students WHRE id = 1'
  );
  assert.deepEqual([syntaxError.status, syntaxError.passedTestCases, syntaxError.totalTestCases], ['Failed', 0, 2]);
  assert.match(syntaxError.feedback, /syntax error/i);

  const invalidColumn = await submit(
    baseUrl,
    token,
    15,
    'SELECT missing_column FROM customers'
  );
  assert.deepEqual([invalidColumn.status, invalidColumn.passedTestCases, invalidColumn.totalTestCases], ['Failed', 0, 2]);
  assert.match(invalidColumn.feedback, /column could not be found/i);

  const refreshedToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const refreshedUserQuestions = await getQuestions(baseUrl, refreshedToken);
  const beforeReferenceSubmissions = await getQuestions(baseUrl, referenceToken);
  assert.deepEqual(progressCounts(refreshedUserQuestions), {
    total: questionSeedRows.length,
    attempted: 5,
    solved: 4,
    remaining: questionSeedRows.length - 4,
  });
  assert.equal(questionStatus(refreshedUserQuestions, 4), 'Attempted');
  assert.equal(questionStatus(refreshedUserQuestions, 15), 'Solved');
  assert.equal(questionStatus(refreshedUserQuestions, 1), 'Not Attempted');
  assert.equal(questionStatus(beforeReferenceSubmissions, 4), 'Not Attempted');
  assert.equal(questionStatus(beforeReferenceSubmissions, 15), 'Not Attempted');

  const stored = await pool.query(
    `SELECT COUNT(*)::INTEGER AS attempts,
            COUNT(*) FILTER (WHERE is_correct)::INTEGER AS correct,
            COALESCE(SUM(score), 0)::INTEGER AS points,
            COUNT(*) FILTER (WHERE submitted_at IS NOT NULL)::INTEGER AS timestamped,
            COUNT(*) FILTER (WHERE passed_test_cases = 1 AND total_test_cases = 2)::INTEGER AS partial_attempts
     FROM submissions WHERE user_id = $1`,
    [userId]
  );
  const activity = await pool.query(
    `SELECT COUNT(*)::INTEGER AS count,
            COUNT(DISTINCT reference_id)::INTEGER AS distinct_questions
     FROM learning_activity
     WHERE user_id = $1 AND activity_type = 'question_solved'`,
    [userId]
  );
  assert.deepEqual(
    [
      stored.rows[0].attempts,
      stored.rows[0].correct,
      stored.rows[0].points,
      stored.rows[0].timestamped,
      stored.rows[0].partial_attempts,
      activity.rows[0].count,
      activity.rows[0].distinct_questions,
    ],
    [15, 5, 60, 15, 1, 4, 4]
  );

  for (const question of questionSeedRows) {
    const referenceAnswer = await submit(
      baseUrl,
      referenceToken,
      question.id,
      questionReferenceQueries[question.id]
    );
    if (question.id === 1) {
      assert.equal(questionStatus(await getQuestions(baseUrl, referenceToken), 1), 'Solved');
      assert.equal(questionStatus(await getQuestions(baseUrl, refreshedToken), 1), 'Not Attempted');
    }
    assert.deepEqual(
      [referenceAnswer.status, referenceAnswer.passedTestCases, referenceAnswer.totalTestCases, referenceAnswer.pointsAwarded],
      ['Passed', 2, 2, question.points],
      `Reference answer failed for question ${question.id}`
    );
  }

  const referenceAfterAllQuestions = await getQuestions(baseUrl, referenceToken);
  const userAfterReferenceSubmissions = await getQuestions(baseUrl, refreshedToken);
  assert.deepEqual(progressCounts(referenceAfterAllQuestions), {
    total: questionSeedRows.length,
    attempted: questionSeedRows.length,
    solved: questionSeedRows.length,
    remaining: 0,
  });
  assert.deepEqual(progressCounts(userAfterReferenceSubmissions), {
    total: questionSeedRows.length,
    attempted: 5,
    solved: 4,
    remaining: questionSeedRows.length - 4,
  });

  console.log('SQL Playground integration checks passed: valid queries, SQL errors, empty/multiple statements, write/DDL/schema/table rejection, timeout, connection failure, submission scoring, duplicate awards, ordering, unordered rows, numeric aggregates, and all 50 seeded reference answers.');
} catch (error) {
  console.error('SQL submission integration check failed:', error.code || error.message || 'Unexpected integration check error.');
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (userId) await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  if (referenceUserId) await pool.query('DELETE FROM users WHERE id = $1', [referenceUserId]).catch(() => {});
  await pool.end();
  await practicePool.end();
}
