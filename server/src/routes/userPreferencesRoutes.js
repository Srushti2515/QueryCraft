import express from 'express';
import {
  checkLearningReminder,
  dismissLearningReminder,
  getUserPreferences,
  updateReminderPreferences,
  updateUserTheme,
} from '../controllers/userPreferencesController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);
router.get('/', getUserPreferences);
router.patch('/theme', updateUserTheme);
router.patch('/reminders', updateReminderPreferences);
router.post('/reminders/check', checkLearningReminder);
router.post('/reminders/dismiss', dismissLearningReminder);

export default router;
