import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import pool from '../config/db.js';

const emailSuffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
let userIds = [];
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

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required for this integration check.');

  const testPassword = 'QueryCraftThemeTest123!';
  const testPasswordHash = await bcrypt.hash(testPassword, 4);
  const testUserEmail = `course-enrollment-${emailSuffix}@example.invalid`;
  const otherUserEmail = `course-enrollment-other-${emailSuffix}@example.invalid`;
  const userResult = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ('Course enrollment integration user', $1, $2)
     RETURNING id`,
    [testUserEmail, testPasswordHash]
  );
  userIds.push(userResult.rows[0].id);
  const secondUserResult = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ('Course enrollment isolation user', $1, $2)
     RETURNING id`,
    [otherUserEmail, testPasswordHash]
  );
  userIds.push(secondUserResult.rows[0].id);

  const [userId, otherUserId] = userIds;
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const refreshedToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const otherToken = jwt.sign({ userId: otherUserId }, process.env.JWT_SECRET, { expiresIn: '5m' });

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const defaultPreferences = await api(baseUrl, '/preferences', token);
  assert.equal(defaultPreferences.status, 200, defaultPreferences.body.message);
  assert.equal(defaultPreferences.body.preferences.theme, 'light');
  assert.deepEqual(defaultPreferences.body.preferences.reminders, {
    enabled: false,
    time: '18:00',
    timeZone: null,
  });
  const reminderPreference = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: true, time: '00:00', timeZone: 'UTC' }),
  });
  assert.equal(reminderPreference.status, 200, reminderPreference.body.message);
  assert.deepEqual(reminderPreference.body.preferences, { enabled: true, time: '00:00', timeZone: 'UTC' });
  const persistedReminderPreference = await api(baseUrl, '/preferences', refreshedToken);
  assert.deepEqual(persistedReminderPreference.body.preferences.reminders, reminderPreference.body.preferences);
  const dueReminder = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST', body: '{}' });
  assert.equal(dueReminder.status, 200, dueReminder.body.message);
  assert.equal(dueReminder.body.reminder.activityToday, false, 'Course joins do not count as practice activity for reminders.');
  assert.equal(dueReminder.body.reminder.reminderDue, true, 'An enabled reminder becomes due after its preferred time when there is no practice today.');
  const repeatedReminderCheck = await api(baseUrl, '/preferences/reminders/check', refreshedToken, { method: 'POST', body: '{}' });
  assert.equal(repeatedReminderCheck.body.reminder.reminderDue, true, 'Repeated checks return the same pending reminder rather than creating duplicates.');
  assert.equal(repeatedReminderCheck.body.reminder.date, dueReminder.body.reminder.date);
  const dismissedReminder = await api(baseUrl, '/preferences/reminders/dismiss', token, { method: 'POST', body: '{}' });
  assert.equal(dismissedReminder.status, 200, dismissedReminder.body.message);
  const dismissedCheck = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST', body: '{}' });
  assert.equal(dismissedCheck.body.reminder.reminderDue, false, 'A dismissed in-app reminder stays dismissed for that local day.');
  const disabledPreference = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: false, time: '00:00', timeZone: 'UTC' }),
  });
  assert.equal(disabledPreference.status, 200);
  const disabledCheck = await api(baseUrl, '/preferences/reminders/check', token, { method: 'POST', body: '{}' });
  assert.equal(disabledCheck.body.reminder.reminderDue, false, 'Disabled reminders must not appear.');
  const otherReminderPreference = await api(baseUrl, '/preferences', otherToken);
  assert.deepEqual(otherReminderPreference.body.preferences.reminders, { enabled: false, time: '18:00', timeZone: null });
  const invalidReminderPreference = await api(baseUrl, '/preferences/reminders', token, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: true, time: '25:75', timeZone: 'Not/A_Timezone' }),
  });
  assert.equal(invalidReminderPreference.status, 400, 'Malformed reminder times and time zones should be rejected.');
  const darkPreference = await api(baseUrl, '/preferences/theme', token, {
    method: 'PATCH',
    body: JSON.stringify({ theme: 'dark' }),
  });
  assert.equal(darkPreference.status, 200, darkPreference.body.message);
  assert.equal(darkPreference.body.preferences.theme, 'dark');
  const loggedInAgain = await api(baseUrl, '/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ email: testUserEmail, password: testPassword }),
  });
  assert.equal(loggedInAgain.status, 200, loggedInAgain.body.message);
  assert.equal(loggedInAgain.body.user.theme, 'dark', 'Login should return the saved theme from PostgreSQL.');
  const refreshedPreferences = await api(baseUrl, '/preferences', loggedInAgain.body.token);
  assert.equal(refreshedPreferences.body.preferences.theme, 'dark', 'Theme should persist for the same user session.');
  const refreshedCurrentUser = await api(baseUrl, '/auth/me', loggedInAgain.body.token);
  assert.equal(refreshedCurrentUser.body.user.theme, 'dark', 'Authentication restore should return the saved theme before the dashboard renders.');
  const otherUserPreferences = await api(baseUrl, '/preferences', otherToken);
  assert.equal(otherUserPreferences.body.preferences.theme, 'light', 'Theme preferences must be isolated by user.');
  const invalidTheme = await api(baseUrl, '/preferences/theme', token, {
    method: 'PATCH',
    body: JSON.stringify({ theme: 'solarized' }),
  });
  assert.equal(invalidTheme.status, 400, 'Unsupported themes should be rejected.');

  const unauthenticated = await api(baseUrl, '/courses');
  assert.equal(unauthenticated.status, 401, 'Course catalog must require authentication.');
  const unauthenticatedReminder = await api(baseUrl, '/preferences/reminders/check', null, { method: 'POST', body: '{}' });
  assert.equal(unauthenticatedReminder.status, 401, 'Reminder checks must require authentication.');

  const catalog = await api(baseUrl, '/courses', token);
  assert.equal(catalog.status, 200, catalog.body.message);
  const expectedTitles = [
    'SQL Fundamentals and Database Concepts',
    'Relational Database Design and Normalization',
    'SQL Queries: Filtering, Sorting and Data Retrieval',
    'SQL Joins and Multi-Table Queries',
    'SQL Aggregate Functions and Data Analysis',
    'Advanced SQL: Subqueries, CTEs and Window Functions',
    'Real-World SQL Projects: Student, Employee and E-commerce Databases',
  ];
  const expectedLessonCounts = new Map([
    ['SQL Fundamentals and Database Concepts', 3],
    ['Relational Database Design and Normalization', 3],
    ['SQL Queries: Filtering, Sorting and Data Retrieval', 4],
    ['SQL Joins and Multi-Table Queries', 4],
    ['SQL Aggregate Functions and Data Analysis', 4],
    ['Advanced SQL: Subqueries, CTEs and Window Functions', 4],
    ['Real-World SQL Projects: Student, Employee and E-commerce Databases', 4],
  ]);
  assert.equal(catalog.body.courses.length, 7, 'The published catalog must contain exactly seven courses.');
  assert.deepEqual(catalog.body.courses.map((item) => item.title).sort(), [...expectedTitles].sort());
  const course = catalog.body.courses[0];
  assert.ok(course.lessonCount > 0, 'Seeded course should include lesson content.');
  assert.equal(course.isEnrolled, false);
  assert.equal(Object.hasOwn(course.metadata, 'sampleTables'), false, 'The catalog must not expose complete course sample material.');
  assert.ok(course.metadata?.topicsCovered?.length > 0);

  const tutorials = await api(baseUrl, '/tutorials', token);
  assert.equal(tutorials.status, 200, tutorials.body.message);
  assert.ok(tutorials.body.tutorials.length >= 12);
  assert.equal(new Set(tutorials.body.tutorials.map((tutorial) => tutorial.slug)).size, tutorials.body.tutorials.length, 'Tutorial navigation should not repeat the same topic.');
  const tutorialBySlug = new Map(tutorials.body.tutorials.map((tutorial) => [tutorial.slug, tutorial]));
  assert.equal(tutorialBySlug.get('introduction-to-sql')?.courseTitle, 'SQL Foundations');
  assert.equal(tutorialBySlug.get('aggregate-functions')?.courseTitle, 'Querying and Analysis');
  assert.equal(tutorialBySlug.get('sql-joins')?.courseTitle, 'Relational SQL');
  for (const tutorial of tutorials.body.tutorials) {
    assert.ok(tutorial.examples.length >= 2, `${tutorial.title} should include practical examples.`);
    assert.ok(tutorial.commonMistakes.length > 0, `${tutorial.title} should include common mistakes.`);
    assert.ok(tutorial.practiceExercises.length > 0, `${tutorial.title} should include exercises.`);
  }

  const detailBeforeJoin = await api(baseUrl, `/courses/${course.id}`, token);
  assert.equal(detailBeforeJoin.status, 200, detailBeforeJoin.body.message);
  assert.equal(detailBeforeJoin.body.course.isEnrolled, false);
  assert.ok(detailBeforeJoin.body.course.lessons.length > 0);
  assert.ok(detailBeforeJoin.body.course.metadata.shortIntroduction);
  assert.equal(Object.hasOwn(detailBeforeJoin.body.course.metadata, 'sampleTables'), false);
  for (const lesson of detailBeforeJoin.body.course.lessons) {
    assert.equal(Object.hasOwn(lesson, 'examples'), false, 'Overview lessons must not return SQL examples.');
    assert.equal(Object.hasOwn(lesson, 'explanation'), false, 'Overview lessons must not return full explanations.');
    assert.equal(Object.hasOwn(lesson, 'syntax'), false, 'Overview lessons must not return full learning materials.');
  }
  const blockedLearningPage = await api(baseUrl, `/courses/${course.id}?mode=learn`, token);
  assert.equal(blockedLearningPage.status, 403, 'Unenrolled users must not retrieve the complete lesson content.');

  for (const listedCourse of catalog.body.courses) {
    const overview = await api(baseUrl, `/courses/${listedCourse.id}`, token);
    assert.equal(overview.status, 200, overview.body.message);
    assert.equal(String(overview.body.course.id), String(listedCourse.id));
    assert.equal(overview.body.course.lessons.length, expectedLessonCounts.get(listedCourse.title));
  }

  const invalidId = await api(baseUrl, '/courses/not-an-id/enroll', token, { method: 'POST', body: '{}' });
  assert.equal(invalidId.status, 400);

  for (const listedCourse of catalog.body.courses) {
    const joined = await api(baseUrl, `/courses/${listedCourse.id}/enroll`, token, { method: 'POST', body: '{}' });
    assert.ok(joined.status === 201 || joined.status === 200, joined.body.message);
    assert.equal(joined.body.enrolled, true);
    const learningPage = await api(baseUrl, `/courses/${listedCourse.id}?mode=learn`, token);
    assert.equal(learningPage.status, 200, learningPage.body.message);
    assert.equal(learningPage.body.course.isEnrolled, true);
    assert.ok(learningPage.body.course.metadata.sampleTables.length > 0);
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.examples.length >= 2));
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.syntax));
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.commonMistakes.length > 0));
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.practiceExercises.length > 0));
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.realWorldUseCase));
    assert.ok(learningPage.body.course.lessons.every((lesson) => lesson.examples.every((example) => example.output?.columns?.length && Array.isArray(example.output.rows))));
  }

  const duplicateJoin = await api(baseUrl, `/courses/${course.id}/enroll`, token, { method: 'POST', body: '{}' });
  assert.equal(duplicateJoin.status, 200, duplicateJoin.body.message);
  assert.equal(duplicateJoin.body.alreadyEnrolled, true);

  const joinedCourseProgress = await api(baseUrl, '/dashboard/progress', refreshedToken);
  assert.ok(
    joinedCourseProgress.body.progress.achievements.find((item) => item.title === 'First Course Joined')?.unlockedAt,
    'The first authenticated course enrollment should award the course-joined milestone.'
  );

  const ownAfterRefresh = await api(baseUrl, '/courses/enrolled', refreshedToken);
  assert.equal(ownAfterRefresh.status, 200, ownAfterRefresh.body.message);
  assert.equal(ownAfterRefresh.body.courses.length, 7);
  assert.equal(ownAfterRefresh.body.courses.filter((item) => String(item.id) === String(course.id)).length, 1);

  const learningCourse = await api(baseUrl, `/courses/${course.id}?mode=learn`, refreshedToken);
  assert.equal(learningCourse.status, 200, learningCourse.body.message);
  assert.deepEqual(learningCourse.body.course.completedLessonIds, []);
  let latestLessonCompletion;
  for (const lesson of learningCourse.body.course.lessons) {
    latestLessonCompletion = await api(
      baseUrl,
      `/courses/${course.id}/lessons/${lesson.id}/complete`,
      refreshedToken,
      { method: 'POST', body: '{}' }
    );
    assert.equal(latestLessonCompletion.status, 200, latestLessonCompletion.body.message);
  }
  assert.equal(latestLessonCompletion.body.courseCompleted, true, 'A course completes only after all of its lessons are recorded complete.');
  const duplicateLessonCompletion = await api(
    baseUrl,
    `/courses/${course.id}/lessons/${learningCourse.body.course.lessons[0].id}/complete`,
    refreshedToken,
    { method: 'POST', body: '{}' }
  );
  assert.equal(duplicateLessonCompletion.status, 200);
  assert.equal(duplicateLessonCompletion.body.alreadyCompleted, true, 'Repeating lesson completion should be idempotent.');
  const storedLessonCompletions = await pool.query(
    `SELECT COUNT(*)::INTEGER AS count
     FROM learning_activity
     WHERE user_id = $1 AND activity_type = 'lesson_completed' AND reference_id = $2`,
    [userId, learningCourse.body.course.lessons[0].id]
  );
  assert.equal(storedLessonCompletions.rows[0].count, 1, 'Repeated lesson completion must not duplicate persisted activity.');
  const completedLearningCourse = await api(baseUrl, `/courses/${course.id}?mode=learn`, refreshedToken);
  assert.equal(completedLearningCourse.body.course.isCompleted, true);
  assert.equal(completedLearningCourse.body.course.completedLessonIds.length, learningCourse.body.course.lessons.length);

  const ownDashboardProgress = await api(baseUrl, '/dashboard/progress', refreshedToken);
  assert.equal(ownDashboardProgress.status, 200, ownDashboardProgress.body.message);
  assert.deepEqual(
    [
      ownDashboardProgress.body.progress.summary.coursesEnrolled,
      ownDashboardProgress.body.progress.summary.coursesCompleted,
      ownDashboardProgress.body.progress.summary.overallLearningProgress,
      ownDashboardProgress.body.progress.summary.currentStreak,
    ],
    [7, 1, 14.3, 1],
    'Dashboard course progress should match this user’s persisted enrollments and completion records.'
  );
  assert.ok(
    ownDashboardProgress.body.progress.achievements.find((item) => item.title === 'First Course Completed')?.unlockedAt,
    'Completing all enrolled course lessons should persist the course-completed milestone.'
  );

  const otherEnrollments = await api(baseUrl, '/courses/enrolled', otherToken);
  assert.equal(otherEnrollments.status, 200, otherEnrollments.body.message);
  assert.equal(otherEnrollments.body.courses.length, 0, 'A different user must not see the enrollment.');
  const otherDashboardProgress = await api(baseUrl, '/dashboard/progress', otherToken);
  assert.equal(otherDashboardProgress.status, 200, otherDashboardProgress.body.message);
  assert.deepEqual(
    [
      otherDashboardProgress.body.progress.summary.coursesEnrolled,
      otherDashboardProgress.body.progress.summary.coursesCompleted,
      otherDashboardProgress.body.progress.summary.overallLearningProgress,
      otherDashboardProgress.body.progress.summary.currentStreak,
    ],
    [0, 0, 0, 0],
    'Dashboard course statistics must remain private to the enrolled user.'
  );
  assert.equal(
    otherDashboardProgress.body.progress.achievements.some((item) => item.unlockedAt),
    false,
    'Course achievements must not be visible to a different authenticated account.'
  );
  const otherUserLessonCompletion = await api(
    baseUrl,
    `/courses/${course.id}/lessons/${learningCourse.body.course.lessons[0].id}/complete`,
    otherToken,
    { method: 'POST', body: '{}' }
  );
  assert.equal(otherUserLessonCompletion.status, 403, 'A user must not mark lessons complete in another user’s course enrollment.');
  const otherCatalog = await api(baseUrl, '/courses', otherToken);
  assert.equal(otherCatalog.body.courses.find((item) => String(item.id) === String(course.id)).isEnrolled, false);
  const otherCourseDetail = await api(baseUrl, `/courses/${course.id}`, otherToken);
  assert.equal(otherCourseDetail.body.course.isEnrolled, false);
  const otherLearningPage = await api(baseUrl, `/courses/${course.id}?mode=learn`, otherToken);
  assert.equal(otherLearningPage.status, 403, 'A different user must not retrieve another user’s enrolled lessons.');

  const persistedRows = await pool.query(
    `SELECT COUNT(*)::INTEGER AS count
     FROM course_enrollments
     WHERE user_id = $1 AND course_id = $2`,
    [userId, course.id]
  );
  assert.equal(persistedRows.rows[0].count, 1, 'Unique enrollment must persist once in PostgreSQL.');

  console.log('Course and preferences integration checks passed: authenticated theme, course enrollment and lesson completion achievements, duplicate prevention, exact seven-course catalog, tutorial compatibility, and user isolation.');
} catch (error) {
  console.error('Course enrollment integration check failed:', error.code || error.message || 'Unexpected integration check error.');
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  for (const userId of userIds) await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  await pool.end();
}
