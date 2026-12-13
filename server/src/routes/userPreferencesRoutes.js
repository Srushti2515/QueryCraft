import express from 'express';
import { getUserPreferences, updateUserTheme } from '../controllers/userPreferencesController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);
router.get('/', getUserPreferences);
router.patch('/theme', updateUserTheme);

export default router;
