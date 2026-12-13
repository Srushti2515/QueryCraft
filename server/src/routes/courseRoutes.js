import express from 'express';
import {
  enrollInCourse,
  completeCourseLesson,
  getCourseDetails,
  listCourses,
  listEnrolledCourses,
} from '../controllers/courseController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);
router.get('/enrolled', listEnrolledCourses);
router.get('/', listCourses);
router.get('/:id', getCourseDetails);
router.post('/:id/enroll', enrollInCourse);
router.post('/:id/lessons/:lessonId/complete', completeCourseLesson);

export default router;
