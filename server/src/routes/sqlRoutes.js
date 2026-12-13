
import express from 'express';
import { getPracticeSchema, runSQLQuery, submitSQLAnswer } from '../controllers/sqlController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/run', verifyToken, runSQLQuery);
router.get('/schema', verifyToken, getPracticeSchema);
router.post('/submit', verifyToken, submitSQLAnswer);

export default router;
