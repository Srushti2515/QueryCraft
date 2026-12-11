
import pool from '../config/db.js'

// GET /api/dashboard/stats
export const getDashboardStats = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT COUNT(DISTINCT question_id)::INTEGER AS total_questions_solved
       FROM submissions
       WHERE user_id = $1
       AND is_correct = TRUE`,
      [req.userId]
    )

    return res.status(200).json({
      success: true,
      stats: {
        totalQuestionsSolved: result.rows[0].total_questions_solved,
      },
    })
  } catch (error) {
    console.error('Dashboard stats error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch dashboard statistics.',
    })
  }
}
