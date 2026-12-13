const activityDateCte = `
  WITH activity_dates AS (
    SELECT activity_date AS active_date
    FROM learning_activity
    WHERE user_id = $1 AND activity_date IS NOT NULL
    UNION
    SELECT submitted_at::DATE AS active_date
    FROM submissions
    WHERE user_id = $1
    UNION
    SELECT enrolled_at::DATE AS active_date
    FROM course_enrollments
    WHERE user_id = $1
    UNION
    SELECT completed_at::DATE AS active_date
    FROM course_enrollments
    WHERE user_id = $1 AND completed_at IS NOT NULL
  ), numbered_activity AS (
    SELECT active_date,
           active_date - ROW_NUMBER() OVER (ORDER BY active_date)::INTEGER AS streak_group
    FROM activity_dates
    WHERE active_date <= CURRENT_DATE
  ), streak_lengths AS (
    SELECT COUNT(*)::INTEGER AS length
    FROM numbered_activity
    GROUP BY streak_group
  )
`;

export const getAchievementProgress = async (client, userId) => {
  const result = await client.query(
    `${activityDateCte}
     SELECT
       (SELECT COUNT(DISTINCT question_id)::INTEGER
        FROM submissions
        WHERE user_id = $1 AND is_correct = TRUE) AS questions_solved,
       (SELECT COUNT(*)::INTEGER
        FROM course_enrollments
        WHERE user_id = $1) AS courses_joined,
       (SELECT COUNT(*)::INTEGER
        FROM course_enrollments
        WHERE user_id = $1 AND completed_at IS NOT NULL) AS courses_completed,
       COALESCE((SELECT MAX(length) FROM streak_lengths), 0)::INTEGER AS learning_streak`,
    [userId]
  );
  return result.rows[0];
};

// Call inside the transaction that records the activity so the achievement
// is committed with that event. The unique user_achievements key remains the
// final duplicate guard if two qualifying events are processed concurrently.
export const awardEligibleAchievements = async (client, userId) => {
  await client.query(
    `SELECT pg_advisory_xact_lock(hashtextextended('achievement-user:' || $1::TEXT, 0))`,
    [userId]
  );

  const [achievementsResult, progress] = await Promise.all([
    client.query(
      `SELECT id, requirement_type, requirement_value
       FROM achievements
       ORDER BY id`
    ),
    getAchievementProgress(client, userId),
  ]);

  const eligibleIds = achievementsResult.rows
    .filter((achievement) => {
      const current = Number(progress[achievement.requirement_type]);
      return Number.isFinite(current) && current >= Number(achievement.requirement_value);
    })
    .map((achievement) => achievement.id);

  if (!eligibleIds.length) return [];

  const awarded = await client.query(
    `INSERT INTO user_achievements (user_id, achievement_id)
     SELECT $1, achievement_id
     FROM UNNEST($2::BIGINT[]) AS eligible(achievement_id)
     ON CONFLICT (user_id, achievement_id) DO NOTHING
     RETURNING achievement_id`,
    [userId, eligibleIds]
  );

  return awarded.rows.map((row) => row.achievement_id);
};
