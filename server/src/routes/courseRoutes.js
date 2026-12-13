import express from 'express';
import {
  enrollInCourse,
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

export default router;
