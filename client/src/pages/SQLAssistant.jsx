import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Bot, LoaderCircle, MessageSquarePlus, RotateCcw, Send, Sparkles, Trash2, UserRound } from 'lucide-react'
import './SQLAssistant.css'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const MESSAGE_LIMIT = 2000
const AssistantMarkdown = lazy(() => import('./SQLAssistantMarkdown'))

async function readResponse(response) {
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The server returned an unreadable response. Please try again.')
  }
  if (!response.ok) throw new Error(data.message || 'The SQL Assistant request failed.')
  return data
}

function getRecentConversation(messages) {
  const selected = []
  let characters = 0
  for (let index = messages.length - 1; index >= 0 && selected.length < 10; index -= 1) {
    const message = messages[index]
    if (characters + message.content.length > 7800) break
    selected.unshift({ role: message.role, content: message.content })
    characters += message.content.length
  }
  return selected
}

function hasSuppliedSchema(messages, messageIndex) {
  const schemaPattern = /\bCREATE\s+(?:TEMP(?:ORARY)?\s+)?TABLE\b|\b(?:table|schema)\s*[:=]\s*[\w."`]+|\b[\w."`]+\s*\(\s*[\w."`]+\s*,\s*[\w."`,\s]+\)|\bcolumns?\s+(?:are|include)\s+[\w."`,\s]+/i
  return messages.slice(0, messageIndex).some((message) => (
    message.role === 'user' && schemaPattern.test(message.content)
  ))
}

export default function SQLAssistant({ isDark = false, theme }) {
  const [availability, setAvailability] = useState('loading')
  const [availabilityMessage, setAvailabilityMessage] = useState('Checking SQL Assistant availability…')
  const [messages, setMessages] = useState([])
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [conversationLoading, setConversationLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [requestError, setRequestError] = useState('')
  const sendingRef = useRef(false)
  const bottomRef = useRef(null)
  const conversationRequestRef = useRef(null)
  const autoLoadLatestRef = useRef(true)
  const token = localStorage.getItem('querycraft_token')

  const palette = theme || (isDark
    ? {
        surface: 'bg-[#182936] border-[#2B3D4B]', surfaceAlt: 'bg-[#1E303E]',
        text: 'text-[#E8EEF3]', muted: 'text-[#A0B0BD]', border: 'border-[#2B3D4B]',
        input: 'bg-[#182936] border-[#344957] text-[#E8EEF3]', hover: 'hover:bg-[#263B49]',
      }
    : {
        surface: 'bg-white border-[#E5EBEF]', surfaceAlt: 'bg-[#F1F6F5]',
        text: 'text-[#19324D]', muted: 'text-[#657786]', border: 'border-[#E5EBEF]',
        input: 'bg-white border-[#E1E8EC] text-[#19324D]', hover: 'hover:bg-[#F2F6F7]',
      })

  const checkAvailability = useCallback(async () => {
    try {
      if (!token) throw new Error('Your session is missing. Please sign in again.')
      const response = await fetch(`${API_BASE}/assistant/status`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await readResponse(response)
      if (!data.configured) {
        setAvailability('not_configured')
        setAvailabilityMessage('The AI Assistant is not configured on the server yet. Please contact your administrator.')
        return
      }
      setAvailability('ready')
      setAvailabilityMessage('AI Assistant is configured.')
    } catch (error) {
      setAvailability('error')
      setAvailabilityMessage(error.message || 'Could not check SQL Assistant availability.')
    }
  }, [token])

  const loadConversations = useCallback(async () => {
    if (!token) throw new Error('Your session is missing. Please sign in again.')
    const response = await fetch(`${API_BASE}/assistant/conversations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await readResponse(response)
    if (!data.success || !Array.isArray(data.conversations)) {
      throw new Error(data.message || 'Unable to load your chat history.')
    }
    setConversations(data.conversations)
    return data.conversations
  }, [token])

  useEffect(() => {
    const checkId = window.setTimeout(() => checkAvailability(), 0)
    return () => window.clearTimeout(checkId)
  }, [checkAvailability])
  useEffect(() => {
    let active = true
    const loadHistory = async () => {
      setHistoryLoading(true)
      setHistoryError('')
      try {
        const list = await loadConversations()
        if (active && autoLoadLatestRef.current && list.length) {
          const mostRecent = list[0]
          const controller = new AbortController()
          conversationRequestRef.current = controller
          setConversationLoading(true)
          const response = await fetch(`${API_BASE}/assistant/conversations/${encodeURIComponent(mostRecent.id)}`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          })
          const data = await readResponse(response)
          if (active && !controller.signal.aborted && autoLoadLatestRef.current && data.success && data.conversation) {
            setActiveConversationId(String(data.conversation.id))
            setMessages(data.conversation.messages.map((message) => ({
              id: String(message.id),
              role: message.role,
              content: message.content,
            })))
          }
          if (!controller.signal.aborted) setConversationLoading(false)
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setConversationLoading(false)
          setHistoryError(error.message || 'Unable to load your chat history.')
        }
      } finally {
        if (active) setHistoryLoading(false)
      }
    }
    loadHistory()
    return () => { active = false }
  }, [loadConversations, token])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending])

  const startNewChat = () => {
    autoLoadLatestRef.current = false
    conversationRequestRef.current?.abort()
    setActiveConversationId(null)
    setMessages([])
    setDraft('')
    setRequestError('')
    setConversationLoading(false)
  }

  const openConversation = async (conversationId) => {
    if (sendingRef.current || String(conversationId) === String(activeConversationId)) return
    autoLoadLatestRef.current = false
    conversationRequestRef.current?.abort()
    const controller = new AbortController()
    conversationRequestRef.current = controller
    setActiveConversationId(String(conversationId))
    setMessages([])
    setRequestError('')
    setConversationLoading(true)
    setHistoryError('')
    try {
      const response = await fetch(`${API_BASE}/assistant/conversations/${encodeURIComponent(conversationId)}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
      const data = await readResponse(response)
      if (!data.success || !data.conversation) throw new Error(data.message || 'Unable to open this conversation.')
      if (!controller.signal.aborted) {
        setMessages(data.conversation.messages.map((message) => ({
          id: String(message.id),
          role: message.role,
          content: message.content,
        })))
      }
    } catch (error) {
      if (error.name !== 'AbortError' && !controller.signal.aborted) {
        setHistoryError(error.message || 'Unable to open this conversation.')
        setActiveConversationId(null)
      }
    } finally {
      if (!controller.signal.aborted) setConversationLoading(false)
    }
  }

  const deleteConversation = async (conversation) => {
    if (!window.confirm(`Delete “${conversation.title}”? This cannot be undone.`)) return
    setHistoryError('')
    try {
      const response = await fetch(`${API_BASE}/assistant/conversations/${encodeURIComponent(conversation.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await readResponse(response)
      if (!data.success) throw new Error(data.message || 'Unable to delete this conversation.')
      setConversations((current) => current.filter((item) => String(item.id) !== String(conversation.id)))
      if (String(activeConversationId) === String(conversation.id)) startNewChat()
    } catch (error) {
      setHistoryError(error.message || 'Unable to delete this conversation.')
    }
  }

  const sendConversation = async (conversation) => {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setRequestError('')
    try {
      const requestMessages = getRecentConversation(conversation)
      const latestMessage = requestMessages.at(-1)
      const responseGuidance = '\n\nKeep the answer simple. For SQL tailored to my database, ask for missing table or column details instead of guessing. Label generic queries “Example SQL” and schema-based ones “Based on your schema”.'
      if (
        latestMessage?.role === 'user'
        && latestMessage.content.length + responseGuidance.length <= MESSAGE_LIMIT
      ) {
        latestMessage.content += responseGuidance
      }
      const response = await fetch(`${API_BASE}/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: requestMessages,
          userMessage: conversation.at(-1)?.content,
          ...(activeConversationId ? { conversationId: activeConversationId } : {}),
        }),
      })
      const data = await readResponse(response)
      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('The SQL Assistant did not return an answer. Please try again.')
      }
      if (data.conversationId) setActiveConversationId(String(data.conversationId))
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`, role: 'assistant', content: data.reply,
      }])
      try {
        await loadConversations()
      } catch (error) {
        setHistoryError(error.message || 'Unable to refresh your chat history.')
      }
    } catch (error) {
      setRequestError(error.message || 'The SQL Assistant request failed. Please try again.')
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  const submitDraft = async (event) => {
    event?.preventDefault()
    const content = draft.trim()
    if (!content || sendingRef.current || availability !== 'ready') return
    const next = [...messages, { id: `${Date.now()}-user`, role: 'user', content }]
    setMessages(next)
    setDraft('')
    await sendConversation(next)
  }

  const retryLastRequest = () => {
    if (messages.at(-1)?.role === 'user') sendConversation(messages)
  }

  const addPrompt = (prompt) => setDraft(prompt)
  const statusTone = availability === 'ready'
    ? 'border-[#B9DDD5] bg-[#EAF5F2] text-[#286D68]'
    : availability === 'loading'
      ? `${palette.border} ${palette.surfaceAlt} ${palette.muted}`
      : isDark ? 'border-amber-800 bg-amber-950/30 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-800'

  return (
    <section className={`mx-auto flex min-h-[72vh] max-w-5xl flex-col overflow-hidden rounded-2xl border ${palette.surface}`}>
      <header className={`flex flex-col gap-4 border-b ${palette.border} p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E5F2EF] text-[#286D68]">
            <Bot size={23} />
          </div>
          <div>
            <h1 className={`text-xl font-bold ${palette.text}`}>AI SQL Assistant</h1>
            <p className={`mt-1 text-sm ${palette.muted}`}>Ask about SQL concepts, queries, errors, results or practice hints.</p>
          </div>
        </div>
        <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${statusTone}`} role="status">
          {availability === 'loading' ? <LoaderCircle size={14} className="animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          {availability === 'ready' ? 'Configured' : availability === 'loading' ? 'Checking' : availability === 'not_configured' ? 'Not configured' : 'Unavailable'}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <aside className={`flex shrink-0 flex-col border-b ${palette.border} p-3 sm:w-64 sm:border-b-0 sm:border-r`} aria-label="Chat history">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className={`text-xs font-semibold ${palette.text}`}>Chat history</h2>
            <button
              onClick={startNewChat}
              disabled={sending || conversationLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#245B73] px-2.5 py-2 text-[10px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MessageSquarePlus size={13} /> New Chat
            </button>
          </div>
          {historyError && <p className={`mb-2 rounded-md p-2 text-[10px] leading-4 ${isDark ? 'bg-rose-950/30 text-rose-200' : 'bg-rose-50 text-rose-700'}`} role="alert">{historyError}</p>}
          {historyLoading ? (
            <p className={`py-3 text-[11px] ${palette.muted}`} role="status">Loading conversations…</p>
          ) : conversations.length === 0 ? (
            <p className={`py-3 text-[11px] leading-4 ${palette.muted}`}>Your conversations will appear here after your first message.</p>
          ) : (
            <div className="flex max-h-32 flex-col gap-1 overflow-y-auto sm:max-h-[60vh]">
              {conversations.map((conversation) => {
                const active = String(conversation.id) === String(activeConversationId)
                return (
                  <div key={conversation.id} className={`flex min-w-0 items-center gap-1 rounded-lg ${active ? 'bg-[#245B73]/10' : ''}`}>
                    <button
                      onClick={() => openConversation(conversation.id)}
                      disabled={sending || conversationLoading}
                      title={conversation.title}
                      className={`min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-left text-[11px] ${active ? 'font-semibold text-[#286D68]' : `${palette.text} ${palette.hover}`} disabled:opacity-50`}
                    >
                      {conversation.title}
                    </button>
                    <button
                      onClick={() => deleteConversation(conversation)}
                      disabled={sending || conversationLoading}
                      aria-label={`Delete ${conversation.title}`}
                      title="Delete conversation"
                      className={`shrink-0 rounded-md p-1.5 ${palette.muted} ${palette.hover} disabled:opacity-40`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </aside>

        <div className="flex min-h-[60vh] min-w-0 flex-1 flex-col">
        <div className="max-h-[55vh] min-h-[280px] flex-1 space-y-5 overflow-y-auto p-4 sm:max-h-none sm:p-6" aria-live="polite">
          {availability !== 'ready' && (
            <div className={`mb-5 flex items-start gap-2 rounded-lg border p-3 text-sm ${statusTone}`} role={availability === 'error' ? 'alert' : 'status'}>
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p>{availabilityMessage}</p>
                {availability !== 'loading' && availability !== 'not_configured' && (
                  <button onClick={() => {
                    setAvailability('loading')
                    setAvailabilityMessage('Checking SQL Assistant availability…')
                    checkAvailability()
                  }} className="mt-2 inline-flex items-center gap-1 font-semibold underline underline-offset-2">
                    <RotateCcw size={13} /> Check again
                  </button>
                )}
              </div>
            </div>
          )}

          {conversationLoading ? (
            <div className={`flex h-full min-h-48 items-center justify-center gap-2 text-sm ${palette.muted}`} role="status">
              <LoaderCircle size={16} className="animate-spin" /> Loading conversation…
            </div>
          ) : messages.length === 0 ? (
            <div className={`mx-auto flex max-w-2xl flex-col items-center py-8 text-center sm:py-12`}>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E5F2EF] text-[#286D68]"><Sparkles size={22} /></div>
              <h2 className={`text-base font-semibold ${palette.text}`}>What SQL would you like help with?</h2>
              <p className={`mt-2 max-w-md text-sm leading-6 ${palette.muted}`}>Get a clear explanation, a guided practice hint, or a query example. Generated SQL is for you to review before using it.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  'Explain INNER JOIN with an example',
                  'How do GROUP BY and HAVING differ?',
                  'Help me understand this SQL error',
                ].map((prompt) => (
                  <button key={prompt} onClick={() => addPrompt(prompt)} disabled={availability !== 'ready'} className={`rounded-full border ${palette.border} px-3 py-2 text-xs ${palette.muted} transition ${palette.hover} disabled:cursor-not-allowed disabled:opacity-50`}>{prompt}</button>
                ))}
              </div>
            </div>
          ) : messages.map((message, messageIndex) => {
            const fromUser = message.role === 'user'
            return (
              <div key={message.id} className={`flex items-start gap-3 ${fromUser ? 'justify-end' : ''}`}>
                {!fromUser && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E5F2EF] text-[#286D68]"><Bot size={17} /></div>}
                <div className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-6 sm:max-w-[82%] ${fromUser ? 'bg-[#245B73] text-white' : `${palette.surfaceAlt} ${palette.text}`}`}>
                  {fromUser ? (
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  ) : (
                    <Suspense fallback={<p className={`text-xs ${palette.muted}`} role="status">Formatting response…</p>}>
                      <AssistantMarkdown
                        content={message.content}
                        isDark={isDark}
                        schemaProvided={hasSuppliedSchema(messages, messageIndex)}
                      />
                    </Suspense>
                  )}
                </div>
                {fromUser && <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${palette.surfaceAlt} ${palette.muted}`}><UserRound size={17} /></div>}
              </div>
            )
          })}
          {sending && (
            <div className="flex items-center gap-3 text-sm text-[#657786]" role="status">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5F2EF] text-[#286D68]"><Bot size={17} /></div>
              <span className="inline-flex items-center gap-2"><LoaderCircle size={15} className="animate-spin" /> Thinking through your SQL question…</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className={`border-t ${palette.border} p-4 sm:p-5`}>
          {requestError && (
            <div className={`mb-3 flex items-start gap-2 rounded-lg border p-3 text-sm ${isDark ? 'border-rose-900 bg-rose-950/30 text-rose-200' : 'border-rose-200 bg-rose-50 text-rose-700'}`} role="alert">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span className="flex-1">{requestError}</span>
              <button onClick={retryLastRequest} disabled={sending || availability !== 'ready'} className="shrink-0 font-semibold underline underline-offset-2 disabled:opacity-50">Retry</button>
            </div>
          )}
          <form onSubmit={submitDraft} className={`flex items-end gap-2 rounded-xl border p-2 ${palette.input}`}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MESSAGE_LIMIT))}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  submitDraft()
                }
              }}
              maxLength={MESSAGE_LIMIT}
              rows={2}
              placeholder={availability === 'ready' ? 'Ask a SQL question…' : 'Assistant is unavailable until server configuration is ready'}
              disabled={availability !== 'ready' || sending || conversationLoading}
              aria-label="Your SQL question"
              className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#91A0AB] disabled:cursor-not-allowed"
            />
            <button type="submit" aria-label="Send message" disabled={!draft.trim() || availability !== 'ready' || sending || conversationLoading} className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#245B73] text-white transition hover:bg-[#1B4A60] disabled:cursor-not-allowed disabled:opacity-50">
              {sending ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={17} />}
            </button>
          </form>
          <p className={`mt-2 text-[10px] leading-5 ${palette.muted}`}>
            For database-specific SQL, include the relevant table and column names. Review generated SQL before running it in SQL Playground.
          </p>
          <p className={`text-right text-[10px] ${palette.muted}`}>{draft.length}/{MESSAGE_LIMIT}</p>
        </div>
      </div>
      </div>
    </section>
  )
}
