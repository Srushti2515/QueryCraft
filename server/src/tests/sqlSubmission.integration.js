import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import pool from '../config/db.js';
import practicePool from '../config/practiceDb.js';
import { questionReferenceQueries, questionSeedRows } from '../config/questionTestSeedData.js';
import {
  evaluateQuestionFixture,
  getReferencedFixtureTableNames,
  resultRowsAsObjects,
  resolveFixtureTableDefinitions,
} from '../services/sqlEvaluationService.js';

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

const getQuestion = async (baseUrl, token, questionId) => {
  const response = await fetch(`${baseUrl}/api/questions/${questionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  assert.ok(result.question);
  return result.question;
};

const getDashboardProgress = async (baseUrl, token) => {
  const response = await fetch(`${baseUrl}/api/dashboard/progress`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  assert.ok(result.progress?.summary, 'Dashboard progress summary should be returned.');
  return result.progress;
};

const getPracticeSchema = async (baseUrl, token, questionId) => {
  const response = await fetch(
    `${baseUrl}/api/sql/schema${questionId ? `?questionId=${questionId}` : ''}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  return result;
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

const runQuestionQuery = async (baseUrl, token, questionId, query) => {
  const response = await fetch(`${baseUrl}/api/sql/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ questionId, query }),
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.message);
  assert.equal(result.success, true);
  return result.data;
};

const submitRaw = async (baseUrl, token, payload) => {
  const response = await fetch(`${baseUrl}/api/sql/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return { status: response.status, body: await response.json() };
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

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  const referenceToken = jwt.sign({ userId: referenceUserId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const initialQuestions = await getQuestions(baseUrl, token);
  const initialReferenceQuestions = await getQuestions(baseUrl, referenceToken);
  const schema = await getPracticeSchema(baseUrl, token, 15);
  assert.deepEqual(
    schema.database.tables.map((table) => table.name).sort(),
    ['departments', 'employees', 'orders', 'students'],
    'The explorer should show the approved tables in the real practice schema.'
  );
  for (const table of schema.database.tables) {
    assert.ok(table.columns.length > 0, `${table.name} should include actual database columns.`);
    for (const column of table.columns) {
      assert.equal(typeof column.dataType, 'string');
      assert.equal(typeof column.isPrimaryKey, 'boolean');
      assert.equal(Array.isArray(column.foreignKeys), true);
    }
  }
  const actualColumns = await practicePool.query(
    `SELECT table_name, column_name,
            CASE WHEN data_type = 'USER-DEFINED' THEN udt_name ELSE data_type END AS data_type,
            is_nullable = 'YES' AS nullable
     FROM information_schema.columns
     WHERE table_schema = 'practice'
       AND table_name = ANY($1::TEXT[])
     ORDER BY table_name, ordinal_position`,
    [['students', 'employees', 'departments', 'orders']]
  );
  const explorerColumns = schema.database.tables.flatMap((table) => table.columns.map((column) => ({
    table_name: table.name,
    column_name: column.name,
    data_type: column.dataType,
    nullable: column.nullable,
  }))).sort((a, b) => `${a.table_name}.${a.column_name}`.localeCompare(`${b.table_name}.${b.column_name}`));
  const orderedActualColumns = actualColumns.rows.sort((a, b) => `${a.table_name}.${a.column_name}`.localeCompare(`${b.table_name}.${b.column_name}`));
  assert.deepEqual(explorerColumns, orderedActualColumns, 'The explorer columns and types should match PostgreSQL information_schema.');
  const actualPrimaryKeys = await practicePool.query(
    `SELECT key_column.table_name, key_column.column_name
     FROM information_schema.table_constraints primary_constraint
     JOIN information_schema.key_column_usage key_column
       ON key_column.constraint_catalog = primary_constraint.constraint_catalog
      AND key_column.constraint_schema = primary_constraint.constraint_schema
      AND key_column.constraint_name = primary_constraint.constraint_name
      AND key_column.table_schema = primary_constraint.table_schema
      AND key_column.table_name = primary_constraint.table_name
     WHERE primary_constraint.constraint_type = 'PRIMARY KEY'
       AND key_column.table_schema = 'practice'
       AND key_column.table_name = ANY($1::TEXT[])
     ORDER BY key_column.table_name, key_column.column_name`,
    [['students', 'employees', 'departments', 'orders']]
  );
  const explorerPrimaryKeys = schema.database.tables.flatMap((table) => table.columns
    .filter((column) => column.isPrimaryKey)
    .map((column) => `${table.name}.${column.name}`)).sort();
  assert.deepEqual(
    explorerPrimaryKeys,
    actualPrimaryKeys.rows.map((column) => `${column.table_name}.${column.column_name}`).sort(),
    'Primary-key labels should match PostgreSQL constraints.'
  );
  assert.ok(schema.questionDataset.tables.some((table) => table.name === 'customers'));
  assert.equal(schema.questionDataset.constraintsDeclared, false);
  assert.equal(/fixture_data|expected_query|fixture rows/i.test(JSON.stringify(schema)), false);
  const schemaUnauthenticated = await fetch(`${baseUrl}/api/sql/schema`);
  assert.equal(schemaUnauthenticated.status, 401);

  const actualForeignKeys = await practicePool.query(
    `SELECT source_table.relname AS from_table,
            source_column.attname AS from_column,
            target_table.relname AS to_table,
            target_column.attname AS to_column
     FROM pg_catalog.pg_constraint constraint_row
     JOIN pg_catalog.pg_class source_table ON source_table.oid = constraint_row.conrelid
     JOIN pg_catalog.pg_namespace source_schema ON source_schema.oid = source_table.relnamespace
     JOIN pg_catalog.pg_class target_table ON target_table.oid = constraint_row.confrelid
     JOIN pg_catalog.pg_namespace target_schema ON target_schema.oid = target_table.relnamespace
     CROSS JOIN LATERAL unnest(constraint_row.conkey) WITH ORDINALITY source_key(attnum, key_order)
     CROSS JOIN LATERAL unnest(constraint_row.confkey) WITH ORDINALITY target_key(attnum, key_order)
     JOIN pg_catalog.pg_attribute source_column
       ON source_column.attrelid = source_table.oid AND source_column.attnum = source_key.attnum
     JOIN pg_catalog.pg_attribute target_column
       ON target_column.attrelid = target_table.oid AND target_column.attnum = target_key.attnum
     WHERE constraint_row.contype = 'f'
       AND source_schema.nspname = 'practice' AND target_schema.nspname = 'practice'
       AND source_table.relname = ANY($1::TEXT[]) AND target_table.relname = ANY($1::TEXT[])
       AND source_key.key_order = target_key.key_order
     ORDER BY from_table, from_column, to_table, to_column`,
    [['students', 'employees', 'departments', 'orders']]
  );
  assert.deepEqual(
    schema.database.relationships.map((item) => `${item.fromTable}.${item.fromColumn}->${item.toTable}.${item.toColumn}`).sort(),
    actualForeignKeys.rows.map((item) => `${item.from_table}.${item.from_column}->${item.to_table}.${item.to_column}`).sort(),
    'The explorer should display only real PostgreSQL foreign-key constraints.'
  );
  const employeeQuestionSchema = await getPracticeSchema(baseUrl, token, 17);
  assert.ok(employeeQuestionSchema.questionDataset.tables.some((table) => table.name === 'employees'));
  assert.equal(employeeQuestionSchema.questionDataset.tables.some((table) => table.name === 'customers'), false);
  const initialDashboardProgress = await getDashboardProgress(baseUrl, token);
  const initialReferenceDashboardProgress = await getDashboardProgress(baseUrl, referenceToken);
  for (const progress of [initialDashboardProgress, initialReferenceDashboardProgress]) {
    assert.deepEqual(
      [
        progress.summary.totalQuestionsAttempted,
        progress.summary.totalQuestionsSolved,
        progress.summary.totalPoints,
        progress.summary.coursesEnrolled,
        progress.summary.currentStreak,
        progress.summary.overallLearningProgress,
      ],
      [0, 0, 0, 0, 0, 0],
      'A new account should have meaningful zero dashboard statistics.'
    );
    assert.deepEqual(progress.recentActivity, [], 'A new account should have no recorded recent activity.');
    assert.ok(progress.achievements.length > 0, 'The milestone catalog should be available to new accounts.');
    assert.equal(progress.achievements.some((item) => item.unlockedAt), false, 'New accounts should start with every achievement locked.');
  }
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
  const failedOnlyProgress = await getDashboardProgress(baseUrl, token);
  assert.equal(
    failedOnlyProgress.achievements.find((item) => item.title === '5 Questions Solved')?.currentProgress,
    1,
    'A failed submission must not increase the solved-question achievement counter.'
  );
  assert.equal(
    failedOnlyProgress.achievements.find((item) => item.title === '5 Questions Solved')?.unlockedAt,
    null,
    'A failed submission must not unlock a solved-question achievement.'
  );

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

  const refreshedToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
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

  const userDashboardProgress = await getDashboardProgress(baseUrl, refreshedToken);
  const otherUserDashboardProgress = await getDashboardProgress(baseUrl, referenceToken);
  assert.deepEqual(
    [
      userDashboardProgress.summary.totalQuestionsAttempted,
      userDashboardProgress.summary.totalQuestionsSolved,
      userDashboardProgress.summary.totalPoints,
    ],
    [5, 4, 60],
    'Dashboard totals should match the authenticated user’s distinct question and awarded score records.'
  );
  assert.equal(
    userDashboardProgress.achievements.find((item) => item.title === 'First SQL Question Solved')?.unlockedAt != null,
    true,
    'The first fully evaluated successful solve should unlock the first-solve achievement.'
  );
  const fiveSolvedAchievement = userDashboardProgress.achievements.find((item) => item.title === '5 Questions Solved');
  assert.equal(fiveSolvedAchievement?.unlockedAt, null, 'Four distinct successful solves must not unlock the five-solve milestone.');
  assert.equal(fiveSolvedAchievement?.currentProgress, 4, 'Locked milestones should show progress from successful distinct questions.');
  const userEarnedAchievementRows = await pool.query(
    `SELECT COUNT(*)::INTEGER AS count
     FROM user_achievements ua
     JOIN achievements a ON a.id = ua.achievement_id
     WHERE ua.user_id = $1 AND a.title = 'First SQL Question Solved'`,
    [userId]
  );
  assert.equal(userEarnedAchievementRows.rows[0].count, 1, 'Repeating a solved submission must not duplicate its achievement record.');
  assert.equal(
    userDashboardProgress.summary.accuracy,
    Math.round((stored.rows[0].correct / stored.rows[0].attempts) * 1000) / 10,
    'The displayed success rate should use the existing successful-submissions / total-submissions calculation.'
  );
  const latestStoredSubmissions = await pool.query(
    `SELECT q.title, s.is_correct, s.score
     FROM submissions s
     JOIN questions q ON q.id = s.question_id
     WHERE s.user_id = $1
     ORDER BY s.submitted_at DESC, s.id DESC
     LIMIT 10`,
    [userId]
  );
  assert.deepEqual(
    userDashboardProgress.recentActivity.map((item) => [item.title, item.status, item.points]),
    latestStoredSubmissions.rows.map((item) => [
      item.title,
      item.is_correct ? 'Solved' : 'Attempted',
      item.score,
    ]),
    'Recent progress activity should match this user’s latest successful and unsuccessful PostgreSQL submissions.'
  );
  assert.ok(userDashboardProgress.recentActivity.some((item) => item.status === 'Attempted'));
  assert.ok(userDashboardProgress.recentActivity.some((item) => item.status === 'Solved'));
  assert.equal(userDashboardProgress.summary.currentStreak, 1, 'Submissions today should start a one-day streak.');
  assert.deepEqual(
    [userDashboardProgress.streak.currentDays, userDashboardProgress.streak.longestDays],
    [1, 1],
    'Multiple attempts on the same date count as one active streak day.'
  );
  assert.equal(new Set(userDashboardProgress.activityDates).size, userDashboardProgress.activityDates.length);
  const activeUserReminderPreference = await fetch(`${baseUrl}/api/preferences/reminders`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${refreshedToken}`,
    },
    body: JSON.stringify({ enabled: true, time: '00:00', timeZone: 'UTC' }),
  });
  assert.equal(activeUserReminderPreference.status, 200);
  const activeUserReminderCheck = await fetch(`${baseUrl}/api/preferences/reminders/check`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${refreshedToken}` },
  });
  const activeUserReminderData = await activeUserReminderCheck.json();
  assert.equal(activeUserReminderData.reminder.activityToday, true, 'A recorded SQL submission counts as practice activity for the reminder date.');
  assert.equal(activeUserReminderData.reminder.reminderDue, false, 'A practice activity suppresses that day’s reminder.');
  assert.deepEqual(
    [
      otherUserDashboardProgress.summary.totalQuestionsAttempted,
      otherUserDashboardProgress.summary.totalQuestionsSolved,
      otherUserDashboardProgress.summary.totalPoints,
      otherUserDashboardProgress.summary.currentStreak,
    ],
    [0, 0, 0, 0],
    'One user’s practice statistics must not be visible to another user.'
  );
  assert.deepEqual(otherUserDashboardProgress.recentActivity, [], 'Recent activity must remain private to each user.');

  const refreshedProgress = await getDashboardProgress(baseUrl, refreshedToken);
  assert.deepEqual(refreshedProgress.summary, userDashboardProgress.summary);
  assert.deepEqual(refreshedProgress.recentActivity, userDashboardProgress.recentActivity);

  const questionAuditRows = [];
  for (const question of questionSeedRows) {
    const questionDetail = await getQuestion(baseUrl, referenceToken, question.id);
    assert.equal(questionDetail.title, question.title, `Question ${question.id} title should match the reviewed catalog.`);
    assert.ok(questionDetail.description.length > questionDetail.title.length, `Question ${question.id} needs a complete description.`);
    assert.ok(questionDetail.requirements, `Question ${question.id} needs requirements or constraints.`);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(questionDetail.difficulty));
    assert.equal(questionDetail.topic, question.topic);
    assert.equal(Number(questionDetail.points), question.points);
    assert.equal(questionDetail.sampleStatus, 'available', `Question ${question.id} needs a verified public sample.`);
    assert.ok(questionDetail.sampleInput?.tables?.length, `Question ${question.id} needs sample input tables.`);
    assert.ok(questionDetail.sampleOutput?.columns?.length, `Question ${question.id} needs expected output columns.`);
    assert.equal(/fixture_data|expected_query|expectedResults|hidden/i.test(JSON.stringify(questionDetail)), false);

    const sampleCaseResult = await pool.query(
      `SELECT tc.fixture_id AS dataset_id, tc.expected_query,
              tc.table_definitions, fixture.fixture_key, fixture.fixture_data
       FROM question_test_cases tc
       JOIN question_test_fixtures fixture ON fixture.id = tc.fixture_id
       WHERE tc.question_id = $1 AND tc.is_public = TRUE`,
      [question.id]
    );
    assert.equal(sampleCaseResult.rowCount, 1, `Question ${question.id} should have exactly one visible sample case.`);
    const sampleCase = sampleCaseResult.rows[0];
    assert.equal(String(questionDetail.datasetReference.id), String(sampleCase.dataset_id));
    const schema = resolveFixtureTableDefinitions(sampleCase.table_definitions);
    const relevantTables = getReferencedFixtureTableNames(questionReferenceQueries[question.id]);
    assert.deepEqual(questionDetail.sampleInput.tables.map((table) => table.name), relevantTables);
    for (const table of questionDetail.sampleInput.tables) {
      assert.deepEqual(
        table.columns.map((column) => [column.name, column.dataType]),
        schema[table.name],
        `Question ${question.id} ${table.name} sample schema should match its configured dataset.`
      );
      assert.deepEqual(
        table.rows,
        sampleCase.fixture_data[table.name].map((row) => Object.fromEntries(
          schema[table.name].map(([column]) => [column, row[column] ?? null])
        )),
        `Question ${question.id} ${table.name} sample records should come from its actual PostgreSQL fixture.`
      );
    }

    const sampleEvaluation = await evaluateQuestionFixture(
      sampleCase.expected_query,
      [],
      sampleCase.fixture_data,
      sampleCase.table_definitions
    );
    const verifiedSampleOutputData = resultRowsAsObjects(sampleEvaluation.actualResult);
    const verifiedSampleOutput = {
      ...verifiedSampleOutputData,
      rowCount: verifiedSampleOutputData.rows.length,
    };
    assert.deepEqual(
      questionDetail.sampleOutput,
      verifiedSampleOutput,
      `Question ${question.id} expected sample output should match its reference query evaluated on its sample fixture.`
    );

    const runResult = await runQuestionQuery(
      baseUrl,
      referenceToken,
      question.id,
      questionReferenceQueries[question.id]
    );
    assert.deepEqual(
      { columns: runResult.columns, rows: runResult.rows, rowCount: runResult.rowCount },
      verifiedSampleOutput,
      `Run Query for question ${question.id} should use the same public dataset as its displayed sample.`
    );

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
    questionAuditRows.push({
      id: question.id,
      title: question.title,
      sampleInput: 'Verified',
      expectedOutput: 'Verified',
      dataset: `Verified · ${sampleCase.fixture_key} (${sampleCase.dataset_id})`,
      evaluation: `Passed ${referenceAnswer.passedTestCases}/${referenceAnswer.totalTestCases}`,
    });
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
  const referenceProgressAfterFiftySolves = await getDashboardProgress(baseUrl, referenceToken);
  for (const title of [
    'First SQL Question Solved',
    '5 Questions Solved',
    '10 Questions Solved',
    '25 Questions Solved',
    '50 Questions Solved',
  ]) {
    assert.ok(
      referenceProgressAfterFiftySolves.achievements.find((item) => item.title === title)?.unlockedAt,
      `${title} should unlock only after the successful question evaluations reach its threshold.`
    );
  }
  const referenceRefreshToken = jwt.sign({ userId: referenceUserId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  const referenceProgressAfterRefresh = await getDashboardProgress(baseUrl, referenceRefreshToken);
  assert.deepEqual(
    referenceProgressAfterRefresh.achievements.map((item) => [item.title, item.unlockedAt]),
    referenceProgressAfterFiftySolves.achievements.map((item) => [item.title, item.unlockedAt]),
    'Earned achievements should remain persisted after a refreshed authenticated session.'
  );
  assert.equal(
    (await getDashboardProgress(baseUrl, refreshedToken)).achievements.find((item) => item.title === '50 Questions Solved')?.unlockedAt,
    null,
    'One user’s solved-question achievements must not appear for another account.'
  );

  const auditReport = [
    '# SQL Practice Question Audit',
    '',
    `Verified ${questionAuditRows.length} questions against their public sample fixtures, question-specific Run Query results, and both public/hidden submission cases.`,
    '',
    '| ID | Question title | Sample input | Expected output | Dataset | Evaluation |',
    '| ---: | --- | --- | --- | --- | --- |',
    ...questionAuditRows.map((row) => `| ${row.id} | ${row.title.replaceAll('|', '\\|')} | ${row.sampleInput} | ${row.expectedOutput} | ${row.dataset} | ${row.evaluation} |`),
    '',
  ].join('\n');
  await writeFile(new URL('./question-audit-report.md', import.meta.url), auditReport, 'utf8');

  const retrieveEmployee = await getQuestion(baseUrl, refreshedToken, 4);
  assert.deepEqual(retrieveEmployee.sampleInput.tables.map((table) => [
    table.name,
    table.columns.map((column) => column.name),
    table.rows.length,
  ]), [['employees', ['id', 'name', 'salary', 'department_id'], 10]]);
  const questionFourSchema = await getPracticeSchema(baseUrl, refreshedToken, 4);
  assert.deepEqual(
    questionFourSchema.questionDataset.tables[0].columns.map((column) => column.name),
    ['id', 'name', 'salary', 'department_id'],
    'Retrieve Employee Details should use the four-column question dataset rather than the generic six-column fixture schema.'
  );
  const starRun = await runQuestionQuery(baseUrl, refreshedToken, 4, 'SELECT * FROM employees;');
  assert.deepEqual(starRun.columns, ['id', 'name', 'salary', 'department_id']);
  assert.equal(starRun.rowCount, 10);
  const starSubmission = await submit(baseUrl, refreshedToken, 4, 'SELECT * FROM employees;');
  assert.deepEqual(
    [starSubmission.status, starSubmission.passedTestCases, starSubmission.totalTestCases, starSubmission.pointsAwarded],
    ['Passed', 2, 2, 10],
    'SELECT * on Retrieve Employee Details should pass both cases and award its points once.'
  );
  const explicitQuery = await runQuestionQuery(
    baseUrl,
    refreshedToken,
    4,
    'SELECT id, name, salary, department_id FROM employees ORDER BY id;'
  );
  assert.deepEqual(explicitQuery.rows, retrieveEmployee.sampleOutput.rows);
  const explicitSubmission = await submit(
    baseUrl,
    refreshedToken,
    4,
    'SELECT id, name, salary, department_id FROM employees ORDER BY id;'
  );
  assert.deepEqual(
    [explicitSubmission.status, explicitSubmission.passedTestCases, explicitSubmission.totalTestCases, explicitSubmission.pointsAwarded, explicitSubmission.alreadySolved],
    ['Passed', 2, 2, 0, true],
    'The equivalent explicit-column query should pass without awarding duplicate points.'
  );
  const wrongEmployeeQuery = await submit(baseUrl, refreshedToken, 4, 'SELECT id, name FROM employees WHERE id = 1;');
  assert.deepEqual([wrongEmployeeQuery.status, wrongEmployeeQuery.passedTestCases, wrongEmployeeQuery.totalTestCases, wrongEmployeeQuery.pointsAwarded], ['Failed', 0, 2, 0]);
  const wrongEmployeeColumn = await submit(baseUrl, refreshedToken, 4, 'SELECT missing_column FROM employees;');
  assert.deepEqual([wrongEmployeeColumn.status, wrongEmployeeColumn.passedTestCases, wrongEmployeeColumn.totalTestCases], ['Failed', 0, 2]);
  assert.match(wrongEmployeeColumn.feedback, /column could not be found/i);
  const emptyEmployeeQuery = await submitRaw(baseUrl, refreshedToken, { questionId: 4, query: '  ' });
  assert.equal(emptyEmployeeQuery.status, 400);
  assert.match(emptyEmployeeQuery.body.message, /enter a SQL query/i);
  const invalidEmployeeQuery = await submit(baseUrl, refreshedToken, 4, 'SELECT * FORM employees;');
  assert.deepEqual([invalidEmployeeQuery.status, invalidEmployeeQuery.passedTestCases, invalidEmployeeQuery.totalTestCases], ['Failed', 0, 2]);
  assert.match(invalidEmployeeQuery.feedback, /syntax error/i);

  const employeeSubmissions = await pool.query(
    `SELECT COALESCE(SUM(score), 0)::INTEGER AS points,
            COUNT(*) FILTER (WHERE is_correct)::INTEGER AS solved_submissions
     FROM submissions WHERE user_id = $1 AND question_id = 4`,
    [userId]
  );
  assert.deepEqual(employeeSubmissions.rows[0], { points: 10, solved_submissions: 2 });

  const concurrentSolveResults = await Promise.all([
    submit(baseUrl, refreshedToken, 1, questionReferenceQueries[1]),
    submit(baseUrl, refreshedToken, 1, questionReferenceQueries[1]),
  ]);
  assert.ok(concurrentSolveResults.every((result) => result.status === 'Passed'));
  assert.deepEqual(
    concurrentSolveResults.map((result) => result.pointsAwarded).sort((left, right) => left - right),
    [0, 10],
    'Concurrent successful submissions for one question should award its points only once.'
  );
  const concurrentQuestionRecords = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE is_correct)::INTEGER AS solved_submissions,
            COALESCE(SUM(score), 0)::INTEGER AS points
     FROM submissions
     WHERE user_id = $1 AND question_id = 1`,
    [userId]
  );
  assert.deepEqual(concurrentQuestionRecords.rows[0], { solved_submissions: 2, points: 10 });
  const progressAfterConcurrentSolve = await getDashboardProgress(baseUrl, refreshedToken);
  assert.ok(progressAfterConcurrentSolve.achievements.find((item) => item.title === '5 Questions Solved')?.unlockedAt);
  assert.equal(progressAfterConcurrentSolve.achievements.find((item) => item.title === '10 Questions Solved')?.currentProgress, 6);

  await pool.query(
    `INSERT INTO learning_activity (user_id, activity_type, activity_date)
     SELECT $1, 'quiz_completed', CURRENT_DATE - day_offset
     FROM generate_series(1, 6) AS days(day_offset)`,
    [userId]
  );
  const progressWithSevenActivityDays = await getDashboardProgress(baseUrl, refreshedToken);
  assert.deepEqual(
    [progressWithSevenActivityDays.streak.currentDays, progressWithSevenActivityDays.streak.longestDays],
    [7, 7],
    'Consecutive submission and learning dates should produce accurate current and longest streaks.'
  );
  assert.ok(progressWithSevenActivityDays.achievements.find((item) => item.title === '3-Day Learning Streak')?.unlockedAt);
  assert.ok(progressWithSevenActivityDays.achievements.find((item) => item.title === '7-Day Learning Streak')?.unlockedAt);

  const activityWindow = await pool.query(
    `SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS as_of_date,
            TO_CHAR(DATE_TRUNC('month', CURRENT_DATE)::DATE, 'YYYY-MM-DD') AS month_start,
            TO_CHAR(LEAST(CURRENT_DATE - 6, DATE_TRUNC('month', CURRENT_DATE)::DATE), 'YYYY-MM-DD') AS range_start,
            TO_CHAR(CURRENT_DATE - 6, 'YYYY-MM-DD') AS week_start`,
    []
  );
  await pool.query(
    `INSERT INTO submissions (
       user_id, question_id, submitted_query, is_correct, score,
       passed_test_cases, total_test_cases, submitted_at
     )
     SELECT $1, chart_rows.question_id, 'SELECT 1', chart_rows.is_correct,
            0, CASE WHEN chart_rows.is_correct THEN 1 ELSE 0 END, 1,
            chart_rows.activity_date::TIMESTAMP AT TIME ZONE CURRENT_SETTING('TimeZone')
     FROM (
       SELECT 31::BIGINT AS question_id, TRUE AS is_correct,
              LEAST(CURRENT_DATE - 6, DATE_TRUNC('month', CURRENT_DATE)::DATE) AS activity_date
       UNION ALL
       SELECT 32::BIGINT, FALSE, DATE_TRUNC('month', CURRENT_DATE)::DATE
       UNION ALL
       SELECT 33::BIGINT, FALSE, CURRENT_DATE
       UNION ALL
       SELECT 34::BIGINT, FALSE, CURRENT_DATE + 1
     ) chart_rows`,
    [userId]
  );
  const chartUserProgress = await getDashboardProgress(baseUrl, refreshedToken);
  const otherChartUserProgress = await getDashboardProgress(baseUrl, referenceToken);
  assert.equal(chartUserProgress.activityAsOfDate, activityWindow.rows[0].as_of_date);
  assert.equal(chartUserProgress.activityByDate.some((row) => row.date > chartUserProgress.activityAsOfDate), false);
  assert.ok(chartUserProgress.activityByDate.some((row) => row.date === activityWindow.rows[0].range_start));
  assert.ok(chartUserProgress.activityByDate.some((row) => row.date === activityWindow.rows[0].month_start));

  const expectedActivityByDate = async (forUserId, rangeStart) => {
    const result = await pool.query(
      `SELECT TO_CHAR(submitted_at::DATE, 'YYYY-MM-DD') AS date,
              COUNT(*)::INTEGER AS submissions,
              COUNT(*) FILTER (WHERE is_correct = TRUE)::INTEGER AS correct
       FROM submissions
       WHERE user_id = $1
         AND submitted_at >= $2::DATE
         AND submitted_at < CURRENT_DATE + INTERVAL '1 day'
       GROUP BY submitted_at::DATE
       ORDER BY submitted_at::DATE`,
      [forUserId, rangeStart]
    );
    return result.rows;
  };
  assert.deepEqual(
    chartUserProgress.activityByDate,
    await expectedActivityByDate(userId, activityWindow.rows[0].range_start),
    'The chart API daily attempted and passed counts must match this user’s PostgreSQL submission rows.'
  );
  assert.deepEqual(
    otherChartUserProgress.activityByDate,
    await expectedActivityByDate(referenceUserId, activityWindow.rows[0].range_start),
    'The chart API must return only the authenticated user’s activity.'
  );

  const weeklyRows = chartUserProgress.activityByDate.filter(
    (row) => row.date >= activityWindow.rows[0].week_start
  );
  const weeklyDatabaseTotals = await pool.query(
    `SELECT COUNT(*)::INTEGER AS submissions,
            COUNT(*) FILTER (WHERE is_correct = TRUE)::INTEGER AS correct
     FROM submissions
     WHERE user_id = $1
       AND submitted_at >= $2::DATE
       AND submitted_at < CURRENT_DATE + INTERVAL '1 day'`,
    [userId, activityWindow.rows[0].week_start]
  );
  assert.deepEqual(
    weeklyRows.reduce((total, row) => ({
      submissions: total.submissions + row.submissions,
      correct: total.correct + row.correct,
    }), { submissions: 0, correct: 0 }),
    weeklyDatabaseTotals.rows[0],
    'The last-seven-day chart totals should match PostgreSQL, including the current day.'
  );

  const monthlyRows = chartUserProgress.activityByDate.filter(
    (row) => row.date >= activityWindow.rows[0].month_start
  );
  const monthlyDatabaseTotals = await pool.query(
    `SELECT COUNT(*)::INTEGER AS submissions,
            COUNT(*) FILTER (WHERE is_correct = TRUE)::INTEGER AS correct
     FROM submissions
     WHERE user_id = $1
       AND submitted_at >= $2::DATE
       AND submitted_at < CURRENT_DATE + INTERVAL '1 day'`,
    [userId, activityWindow.rows[0].month_start]
  );
  assert.deepEqual(
    monthlyRows.reduce((total, row) => ({
      submissions: total.submissions + row.submissions,
      correct: total.correct + row.correct,
    }), { submissions: 0, correct: 0 }),
    monthlyDatabaseTotals.rows[0],
    'The current-month chart totals should match PostgreSQL from the first of the month through the database date.'
  );
  const chartRefreshToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  const chartProgressAfterRefresh = await getDashboardProgress(baseUrl, chartRefreshToken);
  assert.equal(chartProgressAfterRefresh.activityAsOfDate, chartUserProgress.activityAsOfDate);
  assert.deepEqual(chartProgressAfterRefresh.activityByDate, chartUserProgress.activityByDate);

  await pool.query('DELETE FROM submissions WHERE user_id = $1', [referenceUserId]);
  await pool.query('DELETE FROM learning_activity WHERE user_id = $1', [referenceUserId]);
  await pool.query(
    `INSERT INTO learning_activity (user_id, activity_type, activity_date)
     VALUES ($1, 'quiz_completed', CURRENT_DATE),
            ($1, 'lesson_completed', CURRENT_DATE)`,
    [referenceUserId]
  );
  const firstReferenceActivity = await getDashboardProgress(baseUrl, referenceToken);
  assert.deepEqual(
    [firstReferenceActivity.streak.currentDays, firstReferenceActivity.streak.longestDays],
    [1, 1],
    'A new user’s first learning activity starts both streaks at one.'
  );
  await pool.query(
    `DELETE FROM learning_activity WHERE user_id = $1`,
    [referenceUserId]
  );
  await pool.query(
    `INSERT INTO learning_activity (user_id, activity_type, activity_date)
     VALUES ($1, 'quiz_completed', CURRENT_DATE - 4),
            ($1, 'quiz_completed', CURRENT_DATE - 3)`,
    [referenceUserId]
  );
  const missedDayProgress = await getDashboardProgress(baseUrl, referenceToken);
  assert.deepEqual(
    [missedDayProgress.streak.currentDays, missedDayProgress.streak.longestDays],
    [0, 2],
    'After missed days, current streak resets while the longest historical streak remains.'
  );
  const refreshedReferenceProgress = await getDashboardProgress(baseUrl, jwt.sign({ userId: referenceUserId }, process.env.JWT_SECRET, { expiresIn: '30m' }));
  assert.deepEqual(refreshedReferenceProgress.streak, missedDayProgress.streak, 'Streak values persist when progress is fetched again after refresh.');

  console.log(`SQL Playground, progress, chart, and streak integration checks passed: activity date deduplication, current/longest streak rules, missed-day resets, user isolation, weekly/monthly date boundaries, submission scoring, and all ${questionAuditRows.length} sample datasets plus public/hidden evaluations. Audit: src/tests/question-audit-report.md`);
} catch (error) {
  console.error('SQL submission integration check failed:', error.stack || error.code || error.message || 'Unexpected integration check error.');
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (userId) await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  if (referenceUserId) await pool.query('DELETE FROM users WHERE id = $1', [referenceUserId]).catch(() => {});
  await pool.end();
  await practicePool.end();
}
