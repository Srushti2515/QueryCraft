import pool from '../config/db.js';

const validThemes = new Set(['light', 'dark']);

export const getUserPreferences = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT theme_preference,
              learning_reminders_enabled AS reminder_enabled,
              TO_CHAR(learning_reminder_time, 'HH24:MI') AS reminder_time,
              learning_reminder_timezone AS reminder_timezone
       FROM users WHERE id = $1`,
      [req.userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    return res.status(200).json({
      success: true,
      preferences: {
        theme: result.rows[0].theme_preference,
        reminders: {
          enabled: result.rows[0].reminder_enabled,
          time: result.rows[0].reminder_time,
          timeZone: result.rows[0].reminder_timezone,
        },
      },
    });
  } catch (error) {
    console.error('User preferences read failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to load your preferences.' });
  }
};

export const updateUserTheme = async (req, res) => {
  const { theme } = req.body || {};
  if (!validThemes.has(theme)) {
    return res.status(400).json({ success: false, message: 'Choose either light or dark theme.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET theme_preference = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING theme_preference`,
      [req.userId, theme]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    return res.status(200).json({
      success: true,
      preferences: { theme: result.rows[0].theme_preference },
    });
  } catch (error) {
    console.error('User preferences update failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to save your theme preference.' });
  }
};

const validReminderTime = (value) =>
  typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

const validTimeZone = (value) => {
  if (typeof value !== 'string' || value.length > 100) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const updateReminderPreferences = async (req, res) => {
  const { enabled, time, timeZone } = req.body || {};
  if (typeof enabled !== 'boolean' || !validReminderTime(time) || !validTimeZone(timeZone)) {
    return res.status(400).json({
      success: false,
      message: 'Choose whether reminders are enabled, a valid time, and a valid time zone.',
    });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET learning_reminders_enabled = $2,
           learning_reminder_time = $3::TIME,
           learning_reminder_timezone = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING learning_reminders_enabled AS enabled,
                 TO_CHAR(learning_reminder_time, 'HH24:MI') AS time,
                 learning_reminder_timezone AS "timeZone"`,
      [req.userId, enabled, time, timeZone]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }
    return res.status(200).json({ success: true, preferences: result.rows[0] });
  } catch (error) {
    console.error('Reminder preferences update failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to save your reminder preference.' });
  }
};

export const checkLearningReminder = async (req, res) => {
  try {
    const result = await pool.query(
      `WITH user_local AS (
         SELECT id,
                learning_reminders_enabled AS enabled,
                learning_reminder_time AS reminder_time,
                COALESCE(learning_reminder_timezone, 'UTC') AS time_zone,
                CURRENT_TIMESTAMP AT TIME ZONE COALESCE(learning_reminder_timezone, 'UTC') AS local_now
         FROM users
         WHERE id = $1
       ), activity_today AS (
         SELECT EXISTS (
           SELECT 1
           FROM submissions s
           CROSS JOIN user_local l
           WHERE s.user_id = l.id
             AND (s.submitted_at AT TIME ZONE l.time_zone)::DATE = l.local_now::DATE
           UNION ALL
           SELECT 1
           FROM learning_activity a
           CROSS JOIN user_local l
           WHERE a.user_id = l.id
             AND a.activity_type IN ('lesson_completed', 'question_solved', 'challenge_completed', 'quiz_completed')
             AND (a.created_at AT TIME ZONE l.time_zone)::DATE = l.local_now::DATE
         ) AS has_activity
       ), updated AS (
         UPDATE users u
         SET last_learning_reminder_date = CASE
               WHEN l.enabled
                AND l.local_now::TIME >= l.reminder_time
                AND NOT a.has_activity
               THEN l.local_now::DATE
               ELSE u.last_learning_reminder_date
             END,
             last_learning_reminder_dismissed_date = CASE
               WHEN a.has_activity THEN l.local_now::DATE
               ELSE u.last_learning_reminder_dismissed_date
             END
         FROM user_local l CROSS JOIN activity_today a
         WHERE u.id = l.id
         RETURNING u.learning_reminders_enabled AS enabled,
                   TO_CHAR(u.learning_reminder_time, 'HH24:MI') AS reminder_time,
                   COALESCE(u.learning_reminder_timezone, 'UTC') AS time_zone,
                   u.last_learning_reminder_date,
                   u.last_learning_reminder_dismissed_date,
                   l.local_now::DATE AS local_date,
                   l.local_now::TIME >= l.reminder_time AS reminder_time_passed,
                   a.has_activity
       )
       SELECT enabled,
              reminder_time AS time,
              time_zone AS "timeZone",
              has_activity AS "activityToday",
              TO_CHAR(local_date, 'YYYY-MM-DD') AS date,
              (enabled AND reminder_time_passed AND NOT has_activity
                AND last_learning_reminder_date = local_date
                AND last_learning_reminder_dismissed_date IS DISTINCT FROM local_date) AS "reminderDue"
       FROM updated`,
      [req.userId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }
    return res.status(200).json({ success: true, reminder: result.rows[0] });
  } catch (error) {
    console.error('Learning reminder check failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to check your learning reminder.' });
  }
};

export const dismissLearningReminder = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE users
       SET last_learning_reminder_dismissed_date =
             (CURRENT_TIMESTAMP AT TIME ZONE COALESCE(learning_reminder_timezone, 'UTC'))::DATE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND learning_reminders_enabled = TRUE
       RETURNING id`,
      [req.userId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'No active reminder preference was found.' });
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Learning reminder dismissal failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to dismiss your learning reminder.' });
  }
};
