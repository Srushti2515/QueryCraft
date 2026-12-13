import pool from '../config/db.js';

const validThemes = new Set(['light', 'dark']);

export const getUserPreferences = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT theme_preference FROM users WHERE id = $1',
      [req.userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    return res.status(200).json({
      success: true,
      preferences: { theme: result.rows[0].theme_preference },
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
