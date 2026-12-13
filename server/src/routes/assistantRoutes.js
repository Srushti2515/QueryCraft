import express from 'express'
import rateLimit from 'express-rate-limit'
import {
  chatWithAssistant,
  deleteAssistantConversation,
  getAssistantConversation,
  getAssistantStatus,
  listAssistantConversations,
} from '../controllers/aiAssistantController.js'
import { verifyToken } from '../middleware/authMiddleware.js'

const router = express.Router()

const assistantChatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.userId}`,
  handler: (_req, res) => res.status(429).json({
    success: false,
    code: 'AI_RATE_LIMITED',
    message: 'You have sent several requests. Please wait a minute and try again.',
  }),
})

router.get('/status', verifyToken, getAssistantStatus)
router.get('/conversations', verifyToken, listAssistantConversations)
router.get('/conversations/:id', verifyToken, getAssistantConversation)
router.delete('/conversations/:id', verifyToken, deleteAssistantConversation)
router.post('/chat', verifyToken, assistantChatLimiter, chatWithAssistant)

export default router
