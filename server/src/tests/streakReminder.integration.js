import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import pool from '../config/db.js';

const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const userIds = [];
let server;

const api = async (baseUrl, path, token, options = {}) => {
  const response = await fetch(`${baseUrl}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  return { status: response.status, body: await response.json() };
};

const getProgress = async (baseUrl, token) => {
  const result = await api(baseUrl, '/dashboard/progress', token);
  assert.equal(result.status, 200, result.body.message);
  return result.body.progress;
};

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required for this integration check.');

  const createdUsers = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ('Streak integration user', $1, 'test-only-placeholder'),
            ('Streak isolation user', $2, 'test-only-placeholder')
     RETURNING id`,
    [`streak-${suffix}@example.invalid`, `streak-other-${suffix}@example.invalid`]
  );
  userIds.push(...createdUsers.rows.map((row) => row.id));
  const [userId, otherUserId] = userIds;
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  const refreshedToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  const otherToken = jwt.sign({ userId: otherUserId }, process.env.JWT_SECRET, { expiresIn: '30m' });

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const unauthenticatedCheck = await api(baseUrl, '/preferences/reminders/check', null, { method: 'POST' });
  assert.equal(unauthenticatedCheck.status, 401);

  let progress = await getProgress(baseUrl, token);
  assert.deepEqual([progress.streak.currentDays, progress.streak.longestDays], [0, 0], 'A new account starts with zero streaks.');

  const question = await pool.query('SELECT id FROM questions ORDER BY id LIMIT 1');
  if (!question.rows.length) throw new Error('A seeded SQL question is required to verify submission-based activity.');
  const firstSubmission = await api(baseUrl, '/sql/submit', token, {
    method: 'POST',
    body: JSON.stringify({ questionId: question.rows[0].id, query: 'SELECT 1 AS deliberately_wrong_result;' }),
  });
  assert.equal(firstSubmission.status, 200, firstSubmission.body.message);
  assert.equal(firstSubmission.body.attempted, true);
  assert.equal(firstSubmission.body.solved, false, 'An unsuccessful submission is recorded as practice without marking the question solved.');
  const secondSubmission = await api(baseUrl, '/sql/submit', token, {
    method: 'POST',
    body: JSON.stringify({ questionId: question.rows[0].id, query: 'SELECT 2 AS deliberately_wrong_result;' }),
  });
  assert.equal(secondSubmission.status, 200, secondSubmission.body.message);
  assert.equal(secondSubmission.body.solved, false);
  progress = await getProgress(baseUrl, token);
  assert.deepEqual([progress.streak.currentDays, progress.streak.longestDays], [1, 1], 'The first SQL submission starts a one-day streak.');
  assert.equal(new Set(progress.activityDates).size, progress.activityDates.length, 'Multiple submissions on the same day create one streak day.');
  assert.equal(progress.summary.totalQuestionsSolved, 0, 'Failed submissions must not count as solved questions.');
  assert.equal(progress.summary.totalPoints, 0, 'Failed submissions must not award points.');

  await pool.query(
    `INSERT INTO learning_activity (user_id, activity_type, activity_date, created_at)
     SELECT $1, 'quiz_completed', CURRENT_DATE - day_offset,
            (CURRENT_DATE - day_offset)::TIMESTAMP AT TIME ZONE CURRENT_SETTING('TimeZone')
     FROM GENERATE_SERIES(1, 6) AS offsets(day_offset)`,
    [userId]
  );
  progress = await getProgress(baseUrl, refreshedToken);
  assert.deepEqual([progress.streak.currentDays, progress.streak.longestDays], [7, 7], 'Six preceding active dates extend the current and longest streak to seven days.');

  await pool.query('DELETE FROM submissions WHERE user_id = $1', [userId]);
  await pool.query('DELETE FROM learning_activity WHERE user_id = $1', [userId]);
  await pool.query(
    `INSERT INTO learning_activity (user_id, activity_type, activity_date, created_at)
     SELECT $1, 'lesson_completed', CURRENT_DATE - day_offset,
            (CURRENT_DATE - day_offset)::TIMESTAMP AT TIME ZONE CURRENT_SETTING('TimeZone')
     FROM GENERATE_SERIES(3, 7) AS offsets(day_offset)`,
    [userId]
  );
  progress = await getProgress(baseUrl, token);
  assert.deepEqual([progress.streak.currentDays, progress.streak.longestDays], [0, 5], 'A missed day resets the current streak and preserves the five-day longest streak.');
  const refreshedProgress = await getProgress(baseUrl, refreshedToken);
  assert.deepEqual(refreshedProgress.streak, progress.streak, 'Current and longest streaks persist after fetching again.');

  const savedPreferences = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: true, time: '00:00', timeZone: 'UTC' }),
  });
  assert.equal(savedPreferences.status, 200, savedPreferences.body.message);
  const reloadedPreferences = await api(baseUrl, '/preferences', refreshedToken);
  assert.deepEqual(reloadedPreferences.body.preferences.reminders, savedPreferences.body.preferences);
  const firstReminderCheck = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST' });
  assert.equal(firstReminderCheck.status, 200, firstReminderCheck.body.message);
  assert.equal(firstReminderCheck.body.reminder.activityToday, false);
  assert.equal(firstReminderCheck.body.reminder.reminderDue, true, 'An enabled reminder is due after its configured time when there is no activity today.');
  const repeatedReminderCheck = await api(baseUrl, '/preferences/reminders/check', refreshedToken, { method: 'POST' });
  assert.equal(repeatedReminderCheck.body.reminder.reminderDue, true);
  assert.equal(repeatedReminderCheck.body.reminder.date, firstReminderCheck.body.reminder.date, 'Repeated checks refer to one persisted reminder for the local day.');
  const dismissed = await api(baseUrl, '/preferences/reminders/dismiss', token, { method: 'POST' });
  assert.equal(dismissed.status, 200);
  const dismissedCheck = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST' });
  assert.equal(dismissedCheck.body.reminder.reminderDue, false, 'Dismissal prevents a duplicate reminder that day.');

  const otherProgress = await getProgress(baseUrl, otherToken);
  const otherPreferences = await api(baseUrl, '/preferences', otherToken);
  const otherReminder = await api(baseUrl, '/preferences/reminders/check', otherToken, { method: 'POST' });
  assert.deepEqual([otherProgress.streak.currentDays, otherProgress.streak.longestDays], [0, 0], 'A second account cannot see another user’s streak.');
  assert.equal(otherPreferences.body.preferences.reminders.enabled, false, 'A second account keeps its own disabled preference.');
  assert.equal(otherReminder.body.reminder.reminderDue, false, 'A second account cannot see another user’s reminder.');

  const disabledPreferences = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: false, time: '00:00', timeZone: 'UTC' }),
  });
  assert.equal(disabledPreferences.status, 200);
  const disabledReminder = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST' });
  assert.equal(disabledReminder.body.reminder.reminderDue, false, 'Disabled preferences suppress reminders.');
  const invalidPreferences = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: true, time: '24:60', timeZone: 'Unknown/Zone' }),
  });
  assert.equal(invalidPreferences.status, 400, 'Invalid time and time zone values are rejected.');

  console.log('Streak and reminder integration checks passed: first and repeated same-day submissions, consecutive and missed-day streaks, longest streak retention, reminder persistence/deduplication/dismissal, disabled state, authentication, and user isolation.');
} catch (error) {
  console.error('Streak and reminder integration check failed:', error.stack || error.code || error.message);
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  for (const userId of userIds) await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  await pool.end();
}
