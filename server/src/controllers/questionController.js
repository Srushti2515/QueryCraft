import pool from '../config/db.js';

const questionFields = `
  q.id,
  q.title,
  q.description,
  q.difficulty,
  q.topic,
  q.points,
  to_jsonb(q) ->> 'requirements' AS requirements,
  to_jsonb(q) ->> 'sample_input' AS "sampleInput",
  to_jsonb(q) ->> 'sample_output' AS "sampleOutput",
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
    console.error('Practice questions error:', error.message);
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

    return res.status(200).json({ success: true, question: result.rows[0] });
  } catch (error) {
    console.error('Practice question detail error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to load this practice question.',
    });
  }
};
