import {
  assistantConfigured,
  AssistantServiceError,
  generateAssistantReply,
} from '../services/aiAssistantService.js'
import pool from '../config/db.js'

const MAX_MESSAGES = 10
const MAX_MESSAGE_LENGTH = 2000
const MAX_TOTAL_LENGTH = 8000
const MAX_CONTEXT_MESSAGES = 10

const redactSensitiveText = (value) => value
  .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[redacted credential]')
  .replace(/\bsk-[0-9A-Za-z_-]{16,}\b/g, '[redacted credential]')
  .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{10,}/gi, 'Bearer [redacted credential]')
  .replace(/\b(api[_ -]?key|password|passwd|secret|access[_ -]?token)\s*[:=]\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1=[redacted credential]')

const parseConversationId = (value) => {
  if (value === undefined || value === null || value === '') return null
  const text = String(value)
  return /^\d+$/.test(text) && Number.isSafeInteger(Number(text)) && Number(text) > 0
    ? Number(text)
    : NaN
}

const titleFromMessage = (content) => {
  const oneLine = redactSensitiveText(content).replace(/\s+/g, ' ').trim()
  return oneLine.length > 117 ? `${oneLine.slice(0, 117).trimEnd()}…` : oneLine || 'New conversation'
}

const limitContext = (messages) => {
  const selected = []
  let totalLength = 0
  for (let index = messages.length - 1; index >= 0 && selected.length < MAX_CONTEXT_MESSAGES; index -= 1) {
    const message = messages[index]
    if (totalLength + message.content.length > MAX_TOTAL_LENGTH) break
    selected.unshift(message)
    totalLength += message.content.length
  }
  return selected
}

const getOwnedConversationHistory = async (userId, conversationId) => {
  const conversationResult = await pool.query(
    `SELECT id, user_id, title
     FROM assistant_conversations
     WHERE id = $1 AND user_id = $2`,
    [conversationId, userId]
  )
  if (!conversationResult.rows.length) return null

  const messagesResult = await pool.query(
    `SELECT id, role, content, created_at AS "createdAt"
     FROM assistant_messages
     WHERE conversation_id = $1
     ORDER BY created_at, id`,
    [conversationId]
  )
  return { ...conversationResult.rows[0], messages: messagesResult.rows }
}

const persistConversationTurn = async ({ userId, conversationId, messages, latestUserMessage, reply }) => {
  const client = await pool.connect()
  let transactionOpen = false
  try {
    await client.query('BEGIN')
    transactionOpen = true

    let conversation
    if (conversationId === null) {
      const firstUserMessage = messages.find((message) => message.role === 'user')
      const result = await client.query(
        `INSERT INTO assistant_conversations (user_id, title)
         VALUES ($1, $2)
         RETURNING id, title`,
        [userId, titleFromMessage(firstUserMessage?.content || latestUserMessage)]
      )
      conversation = result.rows[0]
    } else {
      const result = await client.query(
        `SELECT id, title
         FROM assistant_conversations
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [conversationId, userId]
      )
      if (!result.rows.length) {
        await client.query('ROLLBACK')
        transactionOpen = false
        return null
      }
      conversation = result.rows[0]
    }

    const messagesToStore = conversationId === null
      ? messages.map((message, index) => ({
          ...message,
          content: index === messages.length - 1
            ? redactSensitiveText(latestUserMessage)
            : redactSensitiveText(message.content),
        }))
      : [{ role: 'user', content: redactSensitiveText(latestUserMessage) }]

    for (const message of messagesToStore) {
      await client.query(
        `INSERT INTO assistant_messages (conversation_id, role, content)
         VALUES ($1, $2, $3)`,
        [conversation.id, message.role, message.content]
      )
    }
    const safeReply = redactSensitiveText(reply)
    await client.query(
      `INSERT INTO assistant_messages (conversation_id, role, content)
       VALUES ($1, 'assistant', $2)`,
      [conversation.id, safeReply]
    )
    await client.query(
      `UPDATE assistant_conversations
       SET updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2`,
      [conversation.id, userId]
    )

    await client.query('COMMIT')
    transactionOpen = false
    return { id: conversation.id, title: conversation.title, reply: safeReply }
  } catch (error) {
    if (transactionOpen) await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

export async function listAssistantConversations(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, title, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM assistant_conversations
       WHERE user_id = $1
       ORDER BY updated_at DESC, id DESC`,
      [req.userId]
    )
    return res.status(200).json({ success: true, conversations: result.rows })
  } catch (error) {
    console.error('SQL Assistant history list failed:', error.code || 'DatabaseError')
    return res.status(500).json({ success: false, message: 'Unable to load your chat history.' })
  }
}

export async function getAssistantConversation(req, res) {
  const conversationId = parseConversationId(req.params.id)
  if (!conversationId || Number.isNaN(conversationId)) {
    return res.status(400).json({ success: false, message: 'Invalid conversation ID.' })
  }

  try {
    const conversation = await getOwnedConversationHistory(req.userId, conversationId)
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' })
    }
    return res.status(200).json({ success: true, conversation })
  } catch (error) {
    console.error('SQL Assistant history read failed:', error.code || 'DatabaseError')
    return res.status(500).json({ success: false, message: 'Unable to load this conversation.' })
  }
}

export async function deleteAssistantConversation(req, res) {
  const conversationId = parseConversationId(req.params.id)
  if (!conversationId || Number.isNaN(conversationId)) {
    return res.status(400).json({ success: false, message: 'Invalid conversation ID.' })
  }

  try {
    const result = await pool.query(
      `DELETE FROM assistant_conversations
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [conversationId, req.userId]
    )
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' })
    }
    return res.status(200).json({ success: true, message: 'Conversation deleted.' })
  } catch (error) {
    console.error('SQL Assistant history delete failed:', error.code || 'DatabaseError')
    return res.status(500).json({ success: false, message: 'Unable to delete this conversation.' })
  }
}

export function getAssistantStatus(req, res) {
  const configured = assistantConfigured()
  return res.status(200).json({
    success: true,
    configured,
    message: configured
      ? 'AI Assistant is configured.'
      : 'The AI Assistant is not configured on the server yet. Please contact your administrator.',
  })
}

export async function chatWithAssistant(req, res) {
  const { messages } = req.body || {}
  const conversationId = parseConversationId(req.body?.conversationId)
  const requestedUserMessage = req.body?.userMessage

  if (Number.isNaN(conversationId)) {
    return res.status(400).json({ success: false, message: 'Invalid conversation ID.' })
  }

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return res.status(400).json({
      success: false,
      message: `Send between 1 and ${MAX_MESSAGES} chat messages.`,
    })
  }

  let totalLength = 0
  for (const message of messages) {
    if (
      !message
      || !['user', 'assistant'].includes(message.role)
      || typeof message.content !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Each chat message needs a supported role and text content.',
      })
    }

    const content = message.content.trim()
    if (!content || content.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Messages must contain text and be no longer than ${MAX_MESSAGE_LENGTH} characters.`,
      })
    }

    totalLength += content.length
    if (totalLength > MAX_TOTAL_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `The chat request must be no longer than ${MAX_TOTAL_LENGTH} characters in total.`,
      })
    }
  }

  if (messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({
      success: false,
      message: 'The latest chat message must be from you.',
    })
  }

  try {
    const latestInput = messages.at(-1).content.trim()
    const latestUserMessage = typeof requestedUserMessage === 'string'
      ? requestedUserMessage.trim()
      : latestInput
    if (!latestUserMessage || latestUserMessage.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `The latest message must contain text and be no longer than ${MAX_MESSAGE_LENGTH} characters.`,
      })
    }

    let providerMessages
    if (conversationId !== null) {
      const conversation = await getOwnedConversationHistory(req.userId, conversationId)
      if (!conversation) {
        return res.status(404).json({ success: false, message: 'Conversation not found.' })
      }
      providerMessages = limitContext([
        ...conversation.messages.map(({ role, content }) => ({ role, content })),
        { role: 'user', content: latestInput },
      ])
    } else {
      providerMessages = messages.map(({ role, content }) => ({ role, content: content.trim() }))
    }

    providerMessages = providerMessages.map(({ role, content }) => ({
      role,
      content: redactSensitiveText(content),
    }))
    const reply = await generateAssistantReply(providerMessages)
    let stored
    try {
      stored = await persistConversationTurn({
        userId: req.userId,
        conversationId,
        messages: messages.map(({ role, content }) => ({ role, content: content.trim() })),
        latestUserMessage,
        reply,
      })
    } catch (error) {
      console.error('SQL Assistant conversation save failed:', error.code || 'DatabaseError')
      return res.status(500).json({
        success: false,
        code: 'CHAT_HISTORY_SAVE_FAILED',
        message: 'The response could not be saved to your chat history. Please try again.',
      })
    }
    if (!stored) return res.status(404).json({ success: false, message: 'Conversation not found.' })
    return res.status(200).json({
      success: true,
      reply: stored.reply,
      conversationId: stored.id,
      title: stored.title,
    })
  } catch (error) {
    if (error instanceof AssistantServiceError) {
      return res.status(error.status).json({
        success: false,
        code: error.code,
        message: error.message,
      })
    }

    console.error('SQL Assistant request failed:', error.code || 'RequestError')
    return res.status(503).json({
      success: false,
      code: 'AI_PROVIDER_UNAVAILABLE',
      message: 'The SQL Assistant is unavailable right now. Please try again later.',
    })
  }
}
