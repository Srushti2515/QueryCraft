
import express from 'express';

import {
  registerUser,
  loginUser,
  getCurrentUser,
  updateCurrentUser,
} from '../controllers/authController.js';

import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected route
router.get('/me', verifyToken, getCurrentUser);
router.patch('/me', verifyToken, updateCurrentUser);

export default router;
