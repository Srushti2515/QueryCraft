import express from 'express';
import { listTutorials } from '../controllers/courseController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, listTutorials);

export default router;
