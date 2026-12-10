
import express from 'express';
import { runSQLQuery } from '../controllers/sqlController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/run', verifyToken, runSQLQuery);

export default router;
