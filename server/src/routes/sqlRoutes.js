
import express from 'express';
import { runSQLQuery, submitSQLAnswer } from '../controllers/sqlController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/run', verifyToken, runSQLQuery);
router.post('/submit', verifyToken, submitSQLAnswer);

export default router;
