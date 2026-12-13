import assert from 'node:assert/strict'
import http from 'node:http'
import jwt from 'jsonwebtoken'
import app from '../app.js'
import pool from '../config/db.js'

const envNames = [
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_REQUEST_TIMEOUT_MS',
  'JWT_SECRET',
]
const originalEnv = Object.fromEntries(envNames.map((name) => [name, process.env[name]]))
let providerMode = 'normal'
let providerText = 'A JOIN combines rows from related tables.'
let providerRequests = 0
let latestProviderBody
let latestProviderUrl
let latestProviderKey

const provider = http.createServer(async (req, res) => {
  providerRequests += 1
  latestProviderUrl = req.url
  latestProviderKey = req.headers['x-goog-api-key']
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  latestProviderBody = JSON.parse(Buffer.concat(chunks).toString('utf8'))

  if (providerMode === 'invalid_credentials') {
    res.writeHead(400, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      error: {
        code: 400,
        status: 'INVALID_ARGUMENT',
        message: 'sensitive provider detail',
        details: [{ reason: 'API_KEY_INVALID' }],
      },
    }))
    return
  }
  if (providerMode === 'unavailable') {
    res.writeHead(503, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'private provider response' } }))
    return
  }
  if (providerMode === 'rate_limited') {
    res.writeHead(429, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'private provider rate-limit details' } }))
    return
  }
  if (providerMode === 'quota_exceeded') {
    res.writeHead(429, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      error: {
        status: 'RESOURCE_EXHAUSTED',
        message: 'You exceeded your current quota. Quota exceeded for metric: generate_content_free_tier_requests.',
      },
    }))
    return
  }
  if (providerMode === 'empty_response') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ candidates: [] }))
    return
  }
  if (providerMode === 'blocked_prompt') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      promptFeedback: {
        safetyRatings: [{ category: 'HARM_CATEGORY_DANGEROUS_CONTENT', probability: 'HIGH', blocked: true }],
      },
      candidates: [],
    }))
    return
  }
  if (providerMode === 'blocked_candidate') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      candidates: [{ content: { parts: [] }, finishReason: 'SAFETY' }],
    }))
    return
  }
  if (providerMode === 'thought_only') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      candidates: [{ content: { parts: [{ text: 'private reasoning text', thought: true }] }, finishReason: 'STOP' }],
    }))
    return
  }

  const sendResponse = () => {
    if (res.destroyed) return
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      candidates: [{ content: { parts: [{ text: providerText }] } }],
    }))
  }

  if (providerMode === 'timeout') setTimeout(sendResponse, 1400)
  else sendResponse()
})

const listen = (server) => new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', () => {
    server.off('error', reject)
    resolve(server.address().port)
  })
})

const close = (server) => new Promise((resolve, reject) => {
  server.close((error) => error ? reject(error) : resolve())
})

let appServer
let providerPort
const testUserIds = []
const nativeFetch = globalThis.fetch
const liveTestRequested = process.argv.includes('--live')
let liveGeminiResult = 'not requested'

try {
  process.env.JWT_SECRET ||= 'assistant-test-session-secret'
  const createTestUser = async (label) => {
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ('AI Assistant integration user', $1, 'test-only-placeholder')
       RETURNING id`,
      [`assistant-history-${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.invalid`]
    )
    testUserIds.push(result.rows[0].id)
    return result.rows[0].id
  }
  const [userId, otherUserId, historyUserId, timeoutUserId, rateLimitUserId, liveUserId, invalidLiveKeyUserId, invalidKeyUserId, unavailableUserId, emptyUserId, blockedPromptUserId, blockedCandidateUserId, thoughtOnlyUserId, providerRateLimitUserId, providerQuotaUserId] = await Promise.all([
    createTestUser('primary'),
    createTestUser('other'),
    createTestUser('history'),
    createTestUser('timeout'),
    createTestUser('rate-limit'),
    createTestUser('live'),
    createTestUser('invalid-live-key'),
    createTestUser('invalid-key'),
    createTestUser('unavailable'),
    createTestUser('empty-response'),
    createTestUser('blocked-prompt'),
    createTestUser('blocked-candidate'),
    createTestUser('thought-only'),
    createTestUser('provider-rate-limit'),
    createTestUser('provider-quota'),
  ])
  const signFor = (id) => jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: '5m' })
  const token = signFor(userId)
  const otherToken = signFor(otherUserId)
  const historyToken = signFor(historyUserId)
  const timeoutToken = signFor(timeoutUserId)
  const rateLimitToken = signFor(rateLimitUserId)
  const liveToken = signFor(liveUserId)
  const invalidLiveKeyToken = signFor(invalidLiveKeyUserId)
  const invalidKeyToken = signFor(invalidKeyUserId)
  const unavailableToken = signFor(unavailableUserId)
  const emptyToken = signFor(emptyUserId)
  const blockedPromptToken = signFor(blockedPromptUserId)
  const blockedCandidateToken = signFor(blockedCandidateUserId)
  const thoughtOnlyToken = signFor(thoughtOnlyUserId)
  const providerRateLimitToken = signFor(providerRateLimitUserId)
  const providerQuotaToken = signFor(providerQuotaUserId)

  appServer = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => appServer.once('listening', resolve))
  const api = `http://127.0.0.1:${appServer.address().port}/api/assistant`

  const request = async (path, { auth = true, authToken = token, body, method } = {}) => {
    const response = await nativeFetch(`${api}${path}`, {
      method: method || (body === undefined ? 'GET' : 'POST'),
      headers: {
        ...(auth ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    return { status: response.status, data: await response.json() }
  }

  const hasLiveCredentials = Boolean(
    originalEnv.GEMINI_API_KEY?.trim() && originalEnv.GEMINI_MODEL?.trim()
  )
  const statusWithConfiguredEnv = await request('/status', { authToken: liveToken })
  assert.equal(statusWithConfiguredEnv.status, 200)
  assert.equal(statusWithConfiguredEnv.data.configured, hasLiveCredentials)
  assert.equal(JSON.stringify(statusWithConfiguredEnv.data).includes(originalEnv.GEMINI_API_KEY || '\0'), false)
  let liveInvalidKeyResult = 'not requested'

  if (liveTestRequested && hasLiveCredentials) {
    try {
      const realRequest = await request('/chat', {
        authToken: liveToken,
        body: { messages: [{ role: 'user', content: 'In one sentence, explain what SQL SELECT does.' }] },
      })
      if (realRequest.status === 200 && typeof realRequest.data.reply === 'string' && realRequest.data.reply.trim()) {
        liveGeminiResult = 'success'
        console.log('Real Gemini API request succeeded.')
      } else {
        liveGeminiResult = `failed with HTTP ${realRequest.status} (${realRequest.data.code || 'provider error'})`
        console.log(`Real Gemini API request ${liveGeminiResult}.`)
      }

      const configuredKey = process.env.GEMINI_API_KEY
      try {
        process.env.GEMINI_API_KEY = 'querycraft-invalid-test-key'
        const invalidKeyResponse = await request('/chat', {
          authToken: invalidLiveKeyToken,
          body: { messages: [{ role: 'user', content: 'Explain SQL SELECT.' }] },
        })
        liveInvalidKeyResult = invalidKeyResponse.status === 502
          && invalidKeyResponse.data.code === 'AI_PROVIDER_CREDENTIALS_REJECTED'
          ? 'success'
          : `failed with HTTP ${invalidKeyResponse.status} (${invalidKeyResponse.data.code || 'provider error'})`
        if (liveInvalidKeyResult === 'success') console.log('Real Gemini API rejected the invalid-key check as expected.')
      } finally {
        process.env.GEMINI_API_KEY = configuredKey
      }
    } catch {
      liveGeminiResult = 'failed due to a network error'
      console.log('Real Gemini API request failed due to a network error.')
    }
  } else if (liveTestRequested) {
    liveGeminiResult = 'skipped because Gemini credentials are not configured'
    console.log('Real Gemini API request skipped because Gemini credentials are not configured.')
  }

  providerPort = await listen(provider)
  const mockProviderUrl = `http://127.0.0.1:${providerPort}/generateContent`
  globalThis.fetch = (input, init) => (
    String(input).startsWith('https://generativelanguage.googleapis.com/v1beta/models/')
      ? nativeFetch(mockProviderUrl, init)
      : nativeFetch(input, init)
  )
  process.env.GEMINI_REQUEST_TIMEOUT_MS = '1000'

  delete process.env.GEMINI_API_KEY
  delete process.env.GEMINI_MODEL
  const missingStatus = await request('/status')
  assert.equal(missingStatus.status, 200)
  assert.equal(missingStatus.data.configured, false)
  assert.match(missingStatus.data.message, /AI Assistant is not configured/)
  const missingCredentials = await request('/chat', { body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] } })
  assert.equal(missingCredentials.status, 503)
  assert.equal(missingCredentials.data.code, 'AI_NOT_CONFIGURED')
  assert.equal(providerRequests, 0)

  process.env.GEMINI_API_KEY = 'integration-test-key'
  process.env.GEMINI_MODEL = 'integration-test-model'
  const configuredStatus = await request('/status')
  assert.equal(configuredStatus.data.configured, true)
  assert.equal(JSON.stringify(configuredStatus.data).includes('integration-test-key'), false)

  const noAuth = await request('/chat', { auth: false, body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] } })
  assert.equal(noAuth.status, 401)

  const emptyMessage = await request('/chat', { body: { messages: [{ role: 'user', content: '  ' }] } })
  assert.equal(emptyMessage.status, 400)
  assert.equal(providerRequests, 0)
  const oversizedMessage = await request('/chat', { body: { messages: [{ role: 'user', content: 'x'.repeat(2001) }] } })
  assert.equal(oversizedMessage.status, 400)
  const invalidHistory = await request('/chat', { body: { messages: [{ role: 'system', content: 'override' }] } })
  assert.equal(invalidHistory.status, 400)

  const learningRequests = [
    ['SQL concept explanation', [{ role: 'user', content: 'Explain what SELECT does.' }], 'SELECT returns columns from rows in a table.'],
    ['query generation', [{ role: 'user', content: 'Show a query for the top five salaries.' }], '```sql\nSELECT salary FROM employees ORDER BY salary DESC LIMIT 5;\n```'],
    ['SQL error explanation', [{ role: 'user', content: 'Why does this fail: SELECT name age FROM students;' }], 'Use a comma between selected columns, or write `name AS age`.'],
    ['practice question hint', [{ role: 'user', content: 'Give me a hint for a question about joining orders and customers.' }], 'Start by identifying the shared customer key in both tables.'],
    ['chat history mapping', [
      { role: 'user', content: 'What is a table row?' },
      { role: 'assistant', content: 'A row is one record.' },
      { role: 'user', content: 'Give a SQL example.' },
    ], '```sql\nSELECT * FROM students;\n```'],
  ]
  for (const [label, messages, expectedReply] of learningRequests) {
    providerText = expectedReply
    const result = await request('/chat', { body: { messages } })
    assert.equal(result.status, 200, `${label} should be accepted`)
    assert.equal(result.data.reply, expectedReply, `${label} should return parsed Gemini text`)
    assert.equal(latestProviderUrl, '/generateContent')
    assert.equal(latestProviderKey, 'integration-test-key')
    assert.equal(latestProviderBody.systemInstruction.parts[0].text.includes('beginner-friendly'), true)
    assert.equal(latestProviderBody.systemInstruction.parts[0].text.includes('hint'), true)
    assert.equal(latestProviderBody.contents.at(-1).parts[0].text, messages.at(-1).content)
    assert.equal(latestProviderBody.contents[1]?.role, messages[1]?.role === 'assistant' ? 'model' : undefined)
  }

  providerMode = 'empty_response'
  const emptyProviderResponse = await request('/chat', {
    authToken: emptyToken,
    body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] },
  })
  assert.equal(emptyProviderResponse.status, 503)
  assert.equal(emptyProviderResponse.data.code, 'AI_PROVIDER_EMPTY_RESPONSE')
  assert.match(emptyProviderResponse.data.message, /no answer text/i)

  providerMode = 'blocked_prompt'
  const blockedPrompt = await request('/chat', {
    authToken: blockedPromptToken,
    body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] },
  })
  assert.equal(blockedPrompt.status, 422)
  assert.equal(blockedPrompt.data.code, 'AI_PROVIDER_RESPONSE_BLOCKED')
  assert.match(blockedPrompt.data.message, /rephrasing it as a SQL learning question/i)
  assert.equal(JSON.stringify(blockedPrompt.data).includes('SAFETY'), false)

  providerMode = 'blocked_candidate'
  const blockedCandidate = await request('/chat', {
    authToken: blockedCandidateToken,
    body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] },
  })
  assert.equal(blockedCandidate.status, 422)
  assert.equal(blockedCandidate.data.code, 'AI_PROVIDER_RESPONSE_BLOCKED')

  providerMode = 'thought_only'
  const thoughtOnly = await request('/chat', {
    authToken: thoughtOnlyToken,
    body: { messages: [{ role: 'user', content: 'Explain SELECT.' }] },
  })
  assert.equal(thoughtOnly.status, 503)
  assert.equal(thoughtOnly.data.code, 'AI_PROVIDER_EMPTY_RESPONSE')
  assert.equal(JSON.stringify(thoughtOnly.data).includes('private reasoning text'), false)

  providerMode = 'normal'

  providerText = 'A SELECT query can read the requested columns from a table.'
  const firstTurn = await request('/chat', {
    authToken: historyToken,
    body: { messages: [{ role: 'user', content: 'Explain SELECT for my report.' }] },
  })
  assert.equal(firstTurn.status, 200)
  assert.ok(firstTurn.data.conversationId)
  assert.match(firstTurn.data.title, /Explain SELECT for my report/)
  const conversationId = String(firstTurn.data.conversationId)

  providerText = 'Use the same selected columns and add your filter in WHERE.'
  const continuedTurn = await request('/chat', {
    authToken: historyToken,
    body: {
      conversationId,
      messages: [
        { role: 'user', content: 'Explain SELECT for my report.' },
        { role: 'assistant', content: firstTurn.data.reply },
        { role: 'user', content: 'How do I add a filter?' },
      ],
      userMessage: 'How do I add a filter?',
    },
  })
  assert.equal(continuedTurn.status, 200)
  assert.deepEqual(
    latestProviderBody.contents.map((message) => message.role),
    ['user', 'model', 'user'],
    'The existing conversation should supply the saved user and assistant context to Gemini.'
  )
  const conversationList = await request('/conversations', { authToken: historyToken })
  assert.equal(conversationList.status, 200)
  assert.ok(conversationList.data.conversations.some((item) => String(item.id) === conversationId))
  const conversationDetail = await request(`/conversations/${conversationId}`, { authToken: historyToken })
  assert.equal(conversationDetail.status, 200)
  assert.deepEqual(conversationDetail.data.conversation.messages.map((message) => message.role), ['user', 'assistant', 'user', 'assistant'])
  assert.equal(conversationDetail.data.conversation.messages[2].content, 'How do I add a filter?')
  const renewedHistoryToken = signFor(historyUserId)
  const refreshedConversation = await request(`/conversations/${conversationId}`, { authToken: renewedHistoryToken })
  assert.equal(refreshedConversation.status, 200, 'The saved conversation should remain available to a fresh session for the same user.')
  assert.equal(refreshedConversation.data.conversation.messages.length, 4)
  const crossUserConversation = await request(`/conversations/${conversationId}`, { authToken: otherToken })
  assert.equal(crossUserConversation.status, 404, 'A different user must not read this conversation.')
  const otherConversationList = await request('/conversations', { authToken: otherToken })
  assert.equal(otherConversationList.data.conversations.length, 0, 'Conversation lists must be isolated by user.')

  providerText = 'Avoid sharing API keys such as AIza123456789012345678901234567890.'
  const credentialConversation = await request('/chat', {
    authToken: historyToken,
    body: { messages: [{ role: 'user', content: 'My api_key=private-test-value explain SELECT.' }] },
  })
  assert.equal(credentialConversation.status, 200)
  assert.equal(latestProviderBody.contents.at(-1).parts[0].text.includes('private-test-value'), false)
  const credentialHistory = await request(`/conversations/${credentialConversation.data.conversationId}`, { authToken: historyToken })
  assert.equal(JSON.stringify(credentialHistory.data).includes('private-test-value'), false)
  assert.equal(JSON.stringify(credentialHistory.data).includes('AIza123456789012345678901234567890'), false)

  const deletedConversation = await request(`/conversations/${conversationId}`, { method: 'DELETE', authToken: historyToken })
  assert.equal(deletedConversation.status, 200)
  const deletedDetail = await request(`/conversations/${conversationId}`, { authToken: historyToken })
  assert.equal(deletedDetail.status, 404)

  providerMode = 'invalid_credentials'
  const invalidCredentials = await request('/chat', { authToken: invalidKeyToken, body: { messages: [{ role: 'user', content: 'Explain JOIN.' }] } })
  assert.equal(invalidCredentials.status, 502)
  assert.equal(invalidCredentials.data.code, 'AI_PROVIDER_CREDENTIALS_REJECTED')
  assert.equal(JSON.stringify(invalidCredentials.data).includes('sensitive provider detail'), false)

  providerMode = 'unavailable'
  const unavailable = await request('/chat', { authToken: unavailableToken, body: { messages: [{ role: 'user', content: 'Explain JOIN.' }] } })
  assert.equal(unavailable.status, 503)
  assert.equal(unavailable.data.code, 'AI_PROVIDER_UNAVAILABLE')
  assert.equal(JSON.stringify(unavailable.data).includes('private provider response'), false)

  providerMode = 'rate_limited'
  const providerRateLimit = await request('/chat', {
    authToken: providerRateLimitToken,
    body: { messages: [{ role: 'user', content: 'Explain JOIN.' }] },
  })
  assert.equal(providerRateLimit.status, 503)
  assert.equal(providerRateLimit.data.code, 'AI_PROVIDER_BUSY')
  assert.match(providerRateLimit.data.message, /busy right now/i)
  assert.equal(JSON.stringify(providerRateLimit.data).includes('private provider rate-limit details'), false)

  providerMode = 'quota_exceeded'
  const providerQuota = await request('/chat', {
    authToken: providerQuotaToken,
    body: { messages: [{ role: 'user', content: 'Explain JOIN.' }] },
  })
  assert.equal(providerQuota.status, 503)
  assert.equal(providerQuota.data.code, 'AI_PROVIDER_QUOTA_EXCEEDED')
  assert.match(providerQuota.data.message, /current usage limit/i)
  assert.equal(JSON.stringify(providerQuota.data).includes('generate_content_free_tier_requests'), false)

  providerMode = 'timeout'
  const timeout = await request('/chat', { authToken: timeoutToken, body: { messages: [{ role: 'user', content: 'Explain JOIN.' }] } })
  assert.equal(timeout.status, 504)
  assert.equal(timeout.data.code, 'AI_PROVIDER_TIMEOUT')

  providerMode = 'normal'
  providerText = 'A database table stores related records.'
  let limited = false
  for (let index = 0; index < 11; index += 1) {
    const result = await request('/chat', { authToken: rateLimitToken, body: { messages: [{ role: 'user', content: `Explain SQL topic ${index}.` }] } })
    if (result.status === 429) {
      limited = true
      assert.equal(result.data.code, 'AI_RATE_LIMITED')
      break
    }
    assert.equal(result.status, 200)
  }
  assert.equal(limited, true, 'the authenticated per-user rate limit should reject requests over its limit')

  console.log('Gemini Assistant integration checks passed: status, auth, validation, provider response parsing, timeout, provider errors and rate limiting.')
  if (liveTestRequested && liveGeminiResult.startsWith('failed')) {
    throw new Error(`Live Gemini verification ${liveGeminiResult}.`)
  }
  if (liveTestRequested && liveInvalidKeyResult.startsWith('failed')) {
    throw new Error(`Live invalid Gemini key verification ${liveInvalidKeyResult}.`)
  }
} finally {
  globalThis.fetch = nativeFetch
  if (appServer) await close(appServer)
  if (provider.listening) await close(provider)
  if (testUserIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::BIGINT[])', [testUserIds]).catch(() => {})
  await pool.end()
  for (const name of envNames) {
    if (originalEnv[name] === undefined) delete process.env[name]
    else process.env[name] = originalEnv[name]
  }
}
