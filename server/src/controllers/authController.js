
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const serializeCurrentUser = (user) => ({
  id: user.id,
  fullName: user.full_name,
  email: user.email,
  profileImage: user.profile_image,
  bio: user.bio,
  theme: user.theme_preference,
  createdAt: user.created_at,
});

// POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    // 1. Validate required fields
    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email and password are required.',
      });
    }

    // 2. Normalize input
    const normalizedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Validate full name
    if (normalizedName.length < 2 || normalizedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be between 2 and 100 characters.',
      });
    }

    // 4. Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail) || normalizedEmail.length > 255) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    // 5. Validate password
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 8 and 72 characters.',
      });
    }

    // 6. Check whether email already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // 7. Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // 8. Save user in PostgreSQL
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email, theme_preference, created_at`,
      [normalizedName, normalizedEmail, passwordHash]
    );

    const user = result.rows[0];

    // 9. Send successful response
    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        theme: user.theme_preference,
        createdAt: user.created_at,
      },
    });

  } catch (error) {
    // Handle duplicate email if simultaneous requests occur
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong during registration.',
    });
  }
};


export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // 1. Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    // 2. Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Find user in PostgreSQL
    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, theme_preference
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = result.rows[0];

    // 4. Compare entered password with stored hash
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // 5. Check JWT configuration
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    // 6. Generate JWT token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    // 7. Return successful response
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        theme: user.theme_preference,
      },
    });

  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong during login.',
    });
  }
};


export const getCurrentUser = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, profile_image, bio, theme_preference, created_at
       FROM users
       WHERE id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User profile fetched successfully.',
      user: serializeCurrentUser(result.rows[0]),
    });

  } catch (error) {
    console.error('Get profile error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch user profile.',
    });
  }
};

export const updateCurrentUser = async (req, res) => {
  const body = req.body || {};
  const updates = [];
  const values = [req.userId];

  if (Object.hasOwn(body, 'fullName')) {
    if (typeof body.fullName !== 'string') {
      return res.status(400).json({ success: false, message: 'Full name must be text.' });
    }
    const fullName = body.fullName.trim();
    if (!fullName || fullName.length > 100) {
      return res.status(400).json({ success: false, message: 'Full name must contain 1 to 100 characters.' });
    }
    values.push(fullName);
    updates.push(`full_name = $${values.length}`);
  }

  if (Object.hasOwn(body, 'email')) {
    if (typeof body.email !== 'string') {
      return res.status(400).json({ success: false, message: 'Email address must be text.' });
    }
    const email = body.email.trim().toLowerCase();
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    values.push(email);
    updates.push(`email = $${values.length}`);
  }

  if (Object.hasOwn(body, 'bio')) {
    if (body.bio !== null && typeof body.bio !== 'string') {
      return res.status(400).json({ success: false, message: 'Bio must be text.' });
    }
    const bio = typeof body.bio === 'string' ? body.bio.trim() : '';
    if (bio.length > 2000) {
      return res.status(400).json({ success: false, message: 'Bio must be 2,000 characters or fewer.' });
    }
    values.push(bio || null);
    updates.push(`bio = $${values.length}`);
  }

  if (!updates.length) {
    return res.status(400).json({ success: false, message: 'Provide a full name, email address, or bio to update.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, full_name, email, profile_image, bio, theme_preference, created_at`,
      values
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: serializeCurrentUser(result.rows[0]),
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'That email address is already in use.' });
    }
    console.error('Profile update failed:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to update your profile.' });
  }
};
