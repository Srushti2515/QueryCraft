const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_TIMEOUT_MS = 20_000
const BLOCKED_FINISH_REASONS = new Set([
  'SAFETY',
  'RECITATION',
  'BLOCKLIST',
  'PROHIBITED_CONTENT',
  'SPII',
  'IMAGE_SAFETY',
  'IMAGE_PROHIBITED_CONTENT',
  'IMAGE_RECITATION',
  'IMAGE_OTHER',
])

export class AssistantServiceError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'AssistantServiceError'
    this.status = status
    this.code = code
  }
}

export const assistantConfigured = () => Boolean(
  process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_MODEL?.trim()
)

const instructions = `You are QueryCraft's SQL learning assistant. Help students learn SQL and database concepts with clear, beginner-friendly explanations. Stay focused on SQL, relational databases, query reasoning, and database learning; politely redirect unrelated requests to those topics.

Explain SQL concepts, syntax, database errors, joins, aggregate functions, and query results. Give practical examples when useful, and format SQL in fenced code blocks labelled sql. When helping with a practice question, start with a useful hint and explain the reasoning before giving a complete solution. Give a complete query only when it is explicitly requested or needed to explain the concept.

Never claim that a query was executed or verified. Never execute SQL or suggest that the application will run generated SQL automatically. Remind students to review any generated query before they choose to run it in SQL Playground. Do not invent hidden test cases, expected answers, or unavailable question details.`

export async function generateAssistantReply(messages) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  const model = process.env.GEMINI_MODEL?.trim()

  if (!apiKey || !model) {
    throw new AssistantServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'The AI Assistant is not configured on the server yet. Please contact your administrator.'
    )
  }

  const timeoutValue = Number(process.env.GEMINI_REQUEST_TIMEOUT_MS)
  const timeoutMs = Number.isFinite(timeoutValue) && timeoutValue >= 1000
    ? Math.min(timeoutValue, 60_000)
    : DEFAULT_TIMEOUT_MS
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const modelName = model.replace(/^models\//, '')
  const modelPath = encodeURIComponent(modelName)

  try {
    const response = await fetch(
      `${GEMINI_API_BASE}/${modelPath}:generateContent`,
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: instructions }],
          },
          contents: messages.map(({ role, content }) => ({
            role: role === 'assistant' ? 'model' : 'user',
            parts: [{ text: content }],
          })),
          generationConfig: { maxOutputTokens: 1200 },
        }),
        signal: controller.signal,
      }
    )

    let payload
    try {
      payload = await response.json()
    } catch (error) {
      if (error.name === 'AbortError') throw error
      if (!response.ok) payload = null
      else {
        throw new AssistantServiceError(
          503,
          'AI_PROVIDER_INVALID_RESPONSE',
          'The AI Assistant received an unreadable response. Please try again.'
        )
      }
    }

    if (!response.ok) {
      const errorDetails = Array.isArray(payload?.error?.details)
        ? payload.error.details
        : []
      const invalidKey = errorDetails.some((detail) => (
        detail?.reason === 'API_KEY_INVALID'
        || detail?.reason === 'API_KEY_SERVICE_BLOCKED'
      ))

      if ([401, 403].includes(response.status) || invalidKey) {
        throw new AssistantServiceError(
          502,
          'AI_PROVIDER_CREDENTIALS_REJECTED',
          'Gemini rejected the server credentials or their permissions. Check the Gemini server configuration.'
        )
      }
      if (response.status === 429) {
        const providerErrorMessage = typeof payload?.error?.message === 'string'
          ? payload.error.message
          : ''
        const quotaExceeded = /(?:exceeded\s+(?:your\s+)?(?:current\s+)?quota|quota\s+(?:has\s+been\s+)?exceeded|quota.{0,40}limit|limit.{0,40}quota|spend\s+cap|prepay)/i
          .test(providerErrorMessage)
          || errorDetails.some((detail) => (
            /quota/i.test(detail?.reason || '')
            || /QuotaFailure/i.test(detail?.['@type'] || '')
          ))
        if (quotaExceeded) {
          throw new AssistantServiceError(
            503,
            'AI_PROVIDER_QUOTA_EXCEEDED',
            'The AI Assistant has reached its current usage limit. Please try again later or contact your administrator.'
          )
        }
        throw new AssistantServiceError(
          503,
          'AI_PROVIDER_BUSY',
          'The AI Assistant is busy right now. Please try again shortly.'
        )
      }
      if (response.status === 400) {
        throw new AssistantServiceError(
          502,
          'AI_PROVIDER_REQUEST_REJECTED',
          'Gemini rejected the request. Check that the configured model is available.'
        )
      }
      throw new AssistantServiceError(
        503,
        'AI_PROVIDER_UNAVAILABLE',
        'The AI Assistant provider is unavailable right now. Please try again later.'
      )
    }

    const candidates = Array.isArray(payload?.candidates) ? payload.candidates : []
    const promptSafetyRatings = payload?.promptFeedback?.safetyRatings
    const hasBlockedPrompt = Boolean(
      (payload?.promptFeedback?.blockReason
        && payload.promptFeedback.blockReason !== 'BLOCK_REASON_UNSPECIFIED')
      || (Array.isArray(promptSafetyRatings)
        && promptSafetyRatings.some((rating) => rating?.blocked === true))
    )
    const candidateIsBlocked = (candidate) => (
      BLOCKED_FINISH_REASONS.has(candidate?.finishReason)
      || (Array.isArray(candidate?.safetyRatings)
        && candidate.safetyRatings.some((rating) => rating?.blocked === true))
    )
    const outputText = candidates
      .filter((candidate) => !candidateIsBlocked(candidate))
      .flatMap((candidate) => Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [])
      .map((part) => (typeof part?.text === 'string' && part.thought !== true ? part.text : ''))
      .join('')

    if (typeof outputText !== 'string' || !outputText.trim()) {
      const responseWasBlocked = hasBlockedPrompt || candidates.some(candidateIsBlocked)
      throw new AssistantServiceError(
        responseWasBlocked ? 422 : 503,
        responseWasBlocked ? 'AI_PROVIDER_RESPONSE_BLOCKED' : 'AI_PROVIDER_EMPTY_RESPONSE',
        responseWasBlocked
          ? 'Gemini could not provide an answer to that message. Try rephrasing it as a SQL learning question.'
          : 'Gemini returned no answer text. Please try a shorter or rephrased SQL question.'
      )
    }

    return outputText.trim()
  } catch (error) {
    if (error instanceof AssistantServiceError) throw error
    if (error.name === 'AbortError') {
      throw new AssistantServiceError(
        504,
        'AI_PROVIDER_TIMEOUT',
        'The AI Assistant took too long to respond. Please try again.'
      )
    }

    throw new AssistantServiceError(
      503,
      'AI_PROVIDER_UNAVAILABLE',
      'The AI Assistant provider could not be reached. Please try again later.'
    )
  } finally {
    clearTimeout(timeout)
  }
}
