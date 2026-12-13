import pool from '../config/db.js'
import { awardEligibleAchievements, getAchievementProgress } from '../services/achievementService.js'

export const getDashboardProgress = async (req, res) => {
  try {
    const userId = req.userId
    const achievementClient = await pool.connect()
    try {
      await achievementClient.query('BEGIN')
      await awardEligibleAchievements(achievementClient, userId)
      await achievementClient.query('COMMIT')
    } catch (error) {
      await achievementClient.query('ROLLBACK').catch(() => {})
      throw error
    } finally {
      achievementClient.release()
    }

    const [
      summaryResult,
      courseResult,
      coursesResult,
      activityResult,
      activityDatesResult,
      performanceResult,
      achievementsResult,
      milestonesResult,
      recentActivityResult,
      achievementProgress,
    ] = await Promise.all([
      pool.query(
        `SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS activity_as_of_date,
                COUNT(DISTINCT question_id)::INTEGER AS total_questions_attempted,
                COUNT(DISTINCT question_id) FILTER (WHERE is_correct = TRUE)::INTEGER AS total_questions_solved,
                COUNT(*)::INTEGER AS total_submissions,
                COUNT(*) FILTER (WHERE is_correct = TRUE)::INTEGER AS correct_submissions,
                CASE
                  WHEN COUNT(*) = 0 THEN NULL
                  ELSE ROUND(
                    100.0 * COUNT(*) FILTER (WHERE is_correct = TRUE) / COUNT(*),
                    1
                  )::FLOAT
                END AS accuracy,
                COALESCE(SUM(score), 0)::INTEGER AS total_points
         FROM submissions
         WHERE user_id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE completed_at IS NOT NULL)::INTEGER AS completed,
                COUNT(*)::INTEGER AS enrolled,
                CASE WHEN COUNT(*) = 0 THEN 0
                     ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE completed_at IS NOT NULL) / COUNT(*), 1)::FLOAT
                END AS overall_learning_progress
         FROM course_enrollments
         WHERE user_id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT c.id, c.title, e.enrolled_at, e.completed_at
         FROM course_enrollments e
         JOIN courses c ON c.id = e.course_id
         WHERE e.user_id = $1
         ORDER BY e.enrolled_at DESC`,
        [userId]
      ),
      pool.query(
        `SELECT TO_CHAR(submitted_at::DATE, 'YYYY-MM-DD') AS date,
                COUNT(*)::INTEGER AS submissions,
                COUNT(*) FILTER (WHERE is_correct = TRUE)::INTEGER AS correct
         FROM submissions
         WHERE user_id = $1
           AND submitted_at >= LEAST(
             CURRENT_DATE - 6,
             DATE_TRUNC('month', CURRENT_DATE)::DATE
           )
           AND submitted_at < CURRENT_DATE + INTERVAL '1 day'
         GROUP BY submitted_at::DATE
         ORDER BY submitted_at::DATE`,
        [userId]
      ),
      pool.query(
        `WITH activity_dates AS (
           SELECT activity_date AS active_date
           FROM learning_activity
           WHERE user_id = $1 AND activity_date IS NOT NULL
           UNION
           SELECT submitted_at::DATE AS active_date
           FROM submissions
           WHERE user_id = $1
         ), latest AS (
           SELECT MAX(active_date) AS last_active
           FROM activity_dates
           WHERE active_date <= CURRENT_DATE
         ), ranked AS (
           SELECT d.active_date,
                  latest.last_active,
                  ROW_NUMBER() OVER (ORDER BY d.active_date DESC) AS day_rank
           FROM activity_dates d
           CROSS JOIN latest
           WHERE d.active_date <= CURRENT_DATE
         ), streak AS (
           SELECT CASE
                    WHEN latest.last_active IS NULL OR latest.last_active < CURRENT_DATE - 1 THEN 0
                    ELSE COUNT(*) FILTER (
                      WHERE ranked.active_date = latest.last_active - (ranked.day_rank - 1)::INTEGER
                    )::INTEGER
                  END AS current_streak
           FROM latest
           LEFT JOIN ranked ON TRUE
           GROUP BY latest.last_active
         ), numbered_activity AS (
           SELECT active_date,
                  active_date - ROW_NUMBER() OVER (ORDER BY active_date)::INTEGER AS streak_group
           FROM activity_dates
           WHERE active_date <= CURRENT_DATE
         ), streak_lengths AS (
           SELECT COUNT(*)::INTEGER AS length
           FROM numbered_activity
           GROUP BY streak_group
         ), longest_streak AS (
           SELECT COALESCE(MAX(length), 0)::INTEGER AS longest
           FROM streak_lengths
         )
         SELECT TO_CHAR(d.active_date, 'YYYY-MM-DD') AS date,
                streak.current_streak,
                longest_streak.longest AS longest_streak,
                TO_CHAR(latest.last_active, 'YYYY-MM-DD') AS last_active_date
         FROM activity_dates d
         CROSS JOIN streak
         CROSS JOIN longest_streak
         CROSS JOIN latest
         WHERE d.active_date <= CURRENT_DATE
         ORDER BY d.active_date`,
        [userId]
      ),
      pool.query(
        `SELECT 'topic' AS category,
                COALESCE(NULLIF(q.topic, ''), 'Uncategorized') AS label,
                COUNT(*)::INTEGER AS submissions,
                COUNT(*) FILTER (WHERE s.is_correct = TRUE)::INTEGER AS correct,
                ROUND(
                  100.0 * COUNT(*) FILTER (WHERE s.is_correct = TRUE) / COUNT(*),
                  1
                )::FLOAT AS accuracy,
                COALESCE(SUM(s.score), 0)::INTEGER AS points
         FROM submissions s
         JOIN questions q ON q.id = s.question_id
         WHERE s.user_id = $1
         GROUP BY q.topic
         UNION ALL
         SELECT 'difficulty' AS category,
                COALESCE(q.difficulty, 'Uncategorized') AS label,
                COUNT(*)::INTEGER AS submissions,
                COUNT(*) FILTER (WHERE s.is_correct = TRUE)::INTEGER AS correct,
                ROUND(
                  100.0 * COUNT(*) FILTER (WHERE s.is_correct = TRUE) / COUNT(*),
                  1
                )::FLOAT AS accuracy,
                COALESCE(SUM(s.score), 0)::INTEGER AS points
         FROM submissions s
         JOIN questions q ON q.id = s.question_id
         WHERE s.user_id = $1
         GROUP BY q.difficulty
         ORDER BY category, label`,
        [userId]
      ),
      pool.query(
        `SELECT a.id, a.title, a.description, a.icon,
                a.xp_reward AS "xpReward",
                a.requirement_type AS "requirementType",
                a.requirement_value AS "requirementValue",
                ua.unlocked_at AS "unlockedAt"
         FROM achievements a
         LEFT JOIN user_achievements ua
           ON ua.achievement_id = a.id
          AND ua.user_id = $1
         ORDER BY a.id`,
        [userId]
      ),
      pool.query(
        `SELECT type, title, happened_at AS "happenedAt"
         FROM (
           SELECT 'course' AS type, c.title, e.completed_at AS happened_at
           FROM course_enrollments e
           JOIN courses c ON c.id = e.course_id
           WHERE e.user_id = $1 AND e.completed_at IS NOT NULL
           UNION ALL
           SELECT 'achievement' AS type, a.title, ua.unlocked_at AS happened_at
           FROM user_achievements ua
           JOIN achievements a ON a.id = ua.achievement_id
           WHERE ua.user_id = $1
           UNION ALL
           SELECT 'activity' AS type,
                  CASE la.activity_type
                    WHEN 'lesson_completed' THEN 'Lesson completed'
                    WHEN 'question_solved' THEN 'Question solved'
                    WHEN 'challenge_completed' THEN 'Challenge completed'
                    WHEN 'quiz_completed' THEN 'Quiz completed'
                  END AS title,
                  la.created_at AS happened_at
           FROM learning_activity la
           WHERE la.user_id = $1
         ) milestones
         ORDER BY happened_at DESC
         LIMIT 20`,
        [userId]
      ),
      pool.query(
        `SELECT type, title, description, status, points,
                happened_at AS "happenedAt"
         FROM (
           SELECT 'submission'::TEXT AS type,
                  q.title,
                  CASE WHEN s.is_correct = TRUE
                       THEN 'Passed all required test cases'
                       ELSE 'Submission did not pass all test cases'
                  END AS description,
                  CASE WHEN s.is_correct = TRUE THEN 'Solved' ELSE 'Attempted' END AS status,
                  s.score::INTEGER AS points,
                  s.submitted_at AS happened_at,
                  s.id AS event_id
           FROM submissions s
           JOIN questions q ON q.id = s.question_id
           WHERE s.user_id = $1
           UNION ALL
           SELECT 'course'::TEXT AS type,
                  c.title,
                  'Joined course'::TEXT AS description,
                  'In progress'::TEXT AS status,
                  0::INTEGER AS points,
                  e.enrolled_at AS happened_at,
                  e.id AS event_id
           FROM course_enrollments e
           JOIN courses c ON c.id = e.course_id
           WHERE e.user_id = $1
           UNION ALL
           SELECT 'course'::TEXT AS type,
                  c.title,
                  'Completed course'::TEXT AS description,
                  'Completed'::TEXT AS status,
                  0::INTEGER AS points,
                  e.completed_at AS happened_at,
                  e.id AS event_id
           FROM course_enrollments e
           JOIN courses c ON c.id = e.course_id
           WHERE e.user_id = $1 AND e.completed_at IS NOT NULL
           UNION ALL
           SELECT 'achievement'::TEXT AS type,
                  a.title,
                  'Achievement unlocked'::TEXT AS description,
                  'Earned'::TEXT AS status,
                  0::INTEGER AS points,
                  ua.unlocked_at AS happened_at,
                  ua.id AS event_id
           FROM user_achievements ua
           JOIN achievements a ON a.id = ua.achievement_id
           WHERE ua.user_id = $1
           UNION ALL
           SELECT 'learning'::TEXT AS type,
                  CASE la.activity_type
                    WHEN 'lesson_completed' THEN 'Lesson completed'
                    WHEN 'challenge_completed' THEN 'Challenge completed'
                    WHEN 'quiz_completed' THEN 'Quiz completed'
                  END AS title,
                  'Learning activity recorded'::TEXT AS description,
                  'Completed'::TEXT AS status,
                  0::INTEGER AS points,
                  la.created_at AS happened_at,
                  la.id AS event_id
           FROM learning_activity la
           WHERE la.user_id = $1
             AND la.activity_type IN ('lesson_completed', 'challenge_completed', 'quiz_completed')
         ) recent_activity
         ORDER BY happened_at DESC, event_id DESC
         LIMIT 10`,
        [userId]
      ),
      getAchievementProgress(pool, userId),
    ])

    const progressByRequirement = {
      questions_solved: Number(achievementProgress.questions_solved) || 0,
      courses_joined: Number(achievementProgress.courses_joined) || 0,
      courses_completed: Number(achievementProgress.courses_completed) || 0,
      learning_streak: Number(achievementProgress.learning_streak) || 0,
    }
    const achievements = achievementsResult.rows.map((achievement) => {
      const requirement = Number(achievement.requirementValue) || 0
      const current = Number(progressByRequirement[achievement.requirementType]) || 0
      return {
        ...achievement,
        currentProgress: current,
        progressPercent: requirement > 0
          ? Math.min(100, Math.round((current / requirement) * 100))
          : 0,
      }
    })
    const streak = {
      currentDays: activityDatesResult.rows[0]?.current_streak ?? 0,
      longestDays: activityDatesResult.rows[0]?.longest_streak ?? 0,
      lastActiveDate: activityDatesResult.rows[0]?.last_active_date ?? null,
      asOfDate: summaryResult.rows[0].activity_as_of_date,
    }

    return res.status(200).json({
      success: true,
      progress: {
        activityAsOfDate: summaryResult.rows[0].activity_as_of_date,
        streak,
        summary: {
          totalQuestionsAttempted:
            summaryResult.rows[0].total_questions_attempted,
          totalQuestionsSolved:
            summaryResult.rows[0].total_questions_solved,
          totalSubmissions: summaryResult.rows[0].total_submissions,
          correctSubmissions: summaryResult.rows[0].correct_submissions,
          accuracy: summaryResult.rows[0].accuracy,
          totalPoints: summaryResult.rows[0].total_points,
          coursesCompleted: courseResult.rows[0].completed,
          coursesEnrolled: courseResult.rows[0].enrolled,
          overallLearningProgress:
            courseResult.rows[0].overall_learning_progress,
          currentStreak: streak.currentDays,
        },
        courses: coursesResult.rows,
        activityByDate: activityResult.rows,
        activityDates: activityDatesResult.rows.map((row) => row.date),
        topicPerformance: performanceResult.rows.filter(
          (row) => row.category === 'topic'
        ),
        difficultyPerformance: performanceResult.rows.filter(
          (row) => row.category === 'difficulty'
        ),
        achievements,
        milestones: milestonesResult.rows,
        recentActivity: recentActivityResult.rows,
      },
    })
  } catch (error) {
    console.error('Dashboard progress error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch learning progress.',
    })
  }
}
