import express from 'express';
import { getPracticeQuestion, getPracticeQuestions } from '../controllers/questionController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getPracticeQuestions);
router.get('/:id', verifyToken, getPracticeQuestion);

export default router;
