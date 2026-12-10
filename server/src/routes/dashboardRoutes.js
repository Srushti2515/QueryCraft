import express from 'express'
import { getDashboardStats } from '../controllers/dashboardController.js'
import { getDashboardProgress } from '../controllers/progressController.js'
import { verifyToken } from '../middleware/authMiddleware.js'

const router = express.Router()

// Get dashboard statistics (protected route)
router.get('/stats', verifyToken, getDashboardStats)
router.get('/progress', verifyToken, getDashboardProgress)

export default router