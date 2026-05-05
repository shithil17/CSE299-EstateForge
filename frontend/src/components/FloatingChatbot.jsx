import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Bot, MessageSquare, Minimize2, SendHorizontal, X } from 'lucide-react'
import toast from 'react-hot-toast'

const CHAT_MESSAGES_STORAGE_KEY = 'estate-chatbot-messages-v1'
const CHAT_SESSION_STORAGE_KEY = 'estate-chatbot-session-id-v1'
const CHAT_EMPTY_RESPONSE_FALLBACK =
  "I couldn't generate a full reply just now. The model may be under heavy load.\n\nPlease try again in a few seconds."
const CHAT_OVERLOADED_FALLBACK =
  'The assistant is temporarily busy right now (provider is rate-limiting requests).\n\nPlease wait a moment and send your message again.'
const CHAT_COMMAND_REGEX = /^@(validate|inquiry|search)\s+/i

const defaultChatMessages = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      "Hi! I am your **Estate AI Assistant**.\n\nAsk me to:\n- validate listing price/details\n- answer questions about a `bproperty-XXXXX` listing\n- search properties by area and budget",
  },
]

function extractAssistantOutput(payload) {
  const getValue = (value) => (typeof value === 'string' ? value.trim() : '')

  const getCandidateFromObject = (obj) => {
    if (!obj || typeof obj !== 'object') return ''
    return (
      getValue(obj.output) ||
      getValue(obj.text) ||
      getValue(obj.message) ||
      getValue(obj.error?.message) ||
      getValue(obj.error)
    )
  }

  const looksLikeOverload = (value) => {
    const normalized = value.toLowerCase()
    return (
      normalized.includes('overloaded') ||
      normalized.includes('rate limit') ||
      normalized.includes('quota') ||
      normalized.includes('resource exhausted') ||
      normalized.includes('too many requests') ||
      normalized.includes('temporarily unavailable') ||
      normalized.includes('google') ||
      normalized.includes('gemini')
    )
  }

  if (payload && typeof payload === 'object') {
    const candidate = getCandidateFromObject(payload)
    if (candidate) {
      return looksLikeOverload(candidate) ? CHAT_OVERLOADED_FALLBACK : candidate
    }
  }
  if (typeof payload === 'string') {
    try {
      const parsed = JSON.parse(payload)
      const candidate = getCandidateFromObject(parsed)
      if (candidate) {
        return looksLikeOverload(candidate) ? CHAT_OVERLOADED_FALLBACK : candidate
      }
    } catch {
      // Keep plain string payload when it is not JSON.
    }
    const plain = payload.trim()
    if (plain) {
      return looksLikeOverload(plain) ? CHAT_OVERLOADED_FALLBACK : plain
    }
  }
  return CHAT_EMPTY_RESPONSE_FALLBACK
}

function formatChatErrorMessage(errorMessage) {
  const normalized = (errorMessage || '').toLowerCase()
  const isOverloadLike =
    normalized.includes('rate limit') ||
    normalized.includes('quota') ||
    normalized.includes('resource exhausted') ||
    normalized.includes('too many requests') ||
    normalized.includes('temporarily unavailable') ||
    normalized.includes('google') ||
    normalized.includes('gemini')

  if (isOverloadLike) return CHAT_OVERLOADED_FALLBACK

  return `I couldn't reach the assistant right now.\n\nPlease try again in a few seconds.\n\n**Details:** ${errorMessage}`
}

function toastForChatIssue(errorMessage) {
  const normalized = (errorMessage || '').toLowerCase()
  const isOverloadLike =
    normalized.includes('rate limit') ||
    normalized.includes('quota') ||
    normalized.includes('resource exhausted') ||
    normalized.includes('too many requests') ||
    normalized.includes('temporarily unavailable') ||
    normalized.includes('google') ||
    normalized.includes('gemini')

  if (isOverloadLike) {
    toast.error('Assistant is busy right now. Please retry in a few seconds.')
    return
  }

  toast.error('Could not send message. Please try again.')
}

function getInitialChatMessages() {
  try {
    const stored = localStorage.getItem(CHAT_MESSAGES_STORAGE_KEY)
    if (!stored) return defaultChatMessages
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) && parsed.length ? parsed : defaultChatMessages
  } catch {
    return defaultChatMessages
  }
}

export default function FloatingChatbot() {
  const [chatMessages, setChatMessages] = useState(() => getInitialChatMessages())
  const [chatInput, setChatInput] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isChatMinimized, setIsChatMinimized] = useState(false)
  const [isChatSending, setIsChatSending] = useState(false)
  const [chatCommand, setChatCommand] = useState('')
  const [chatInputLeftPadding, setChatInputLeftPadding] = useState(12)
  const chatScrollRef = useRef(null)
  const chatSessionIdRef = useRef('')
  const chatInputRef = useRef(null)
  const chatCommandRef = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_MESSAGES_STORAGE_KEY, JSON.stringify(chatMessages))
    } catch {
      // Ignore localStorage write failures.
    }
  }, [chatMessages])

  useEffect(() => {
    try {
      const existing = localStorage.getItem(CHAT_SESSION_STORAGE_KEY)
      if (existing) {
        chatSessionIdRef.current = existing
        return
      }
      const newSessionId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(CHAT_SESSION_STORAGE_KEY, newSessionId)
      chatSessionIdRef.current = newSessionId
    } catch {
      chatSessionIdRef.current = `chat-${Date.now()}`
    }
  }, [])

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatMessages, isChatMinimized, isChatOpen])

  useEffect(() => {
    if (!chatInputRef.current) return
    const inputEl = chatInputRef.current
    inputEl.style.height = 'auto'
    const nextHeight = Math.min(Math.max(inputEl.scrollHeight, 44), 140)
    inputEl.style.height = `${nextHeight}px`
  }, [chatInput, chatCommand])

  useEffect(() => {
    if (!chatCommand || !chatCommandRef.current) {
      setChatInputLeftPadding(12)
      return
    }
    const chipWidth = chatCommandRef.current.offsetWidth
    setChatInputLeftPadding(chipWidth + 18)
  }, [chatCommand])

  const sendChatMessage = async () => {
    const userMessage = chatInput.trim()
    if (!userMessage || isChatSending) return

    const messageIdBase = Date.now()
    const newUserMessage = { id: `u-${messageIdBase}`, role: 'user', content: userMessage }
    setChatMessages((current) => [...current, newUserMessage])
    setChatInput('')
    setIsChatSending(true)

    try {
      const webhookUrl = import.meta.env.VITE_N8N_ORCHESTRATOR_WEBHOOK_URL
      if (!webhookUrl) {
        throw new Error('VITE_N8N_ORCHESTRATOR_WEBHOOK_URL is not configured')
      }
      const usesTestWebhook = webhookUrl.includes('/webhook-test/')

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatInput: userMessage,
          forcedIntent: chatCommand || undefined,
          sessionId: chatSessionIdRef.current,
          source: 'frontend-chatbot',
        }),
      })

      const rawText = await response.text()
      let payload = rawText
      try {
        payload = rawText ? JSON.parse(rawText) : {}
      } catch {
        // Keep non-JSON payload as plain text.
      }

      if (!response.ok) {
        const baseError =
          (payload && typeof payload === 'object' && payload.error) || `Chat request failed with ${response.status}`
        const extraHint =
          usesTestWebhook && response.status === 404
            ? ' Open n8n and click "Listen for test event" on the Webhook node, then send again.'
            : ''
        throw new Error(`${baseError}${extraHint}`)
      }

      setChatMessages((current) => [
        ...current,
        {
          id: `a-${messageIdBase}`,
          role: 'assistant',
          content: extractAssistantOutput(payload),
        },
      ])
    } catch (error) {
      toastForChatIssue(error?.message || 'Unknown error')
      setChatMessages((current) => [
        ...current,
        {
          id: `e-${messageIdBase}`,
          role: 'assistant',
          content: formatChatErrorMessage(error?.message || 'Unknown error'),
        },
      ])
    } finally {
      setIsChatSending(false)
      setChatCommand('')
    }
  }

  return !isChatOpen ? (
    <button
      type="button"
      onClick={() => setIsChatOpen(true)}
      className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-slate-800"
      aria-label="Open chat assistant"
    >
      <MessageSquare size={18} aria-hidden />
      Chat
    </button>
  ) : (
    <aside className="fixed bottom-6 right-6 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Bot size={16} aria-hidden />
          <span className="text-sm font-semibold">Estate AI Assistant</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsChatMinimized((value) => !value)}
            className="rounded-md p-1 transition hover:bg-white/15"
            aria-label={isChatMinimized ? 'Expand chat' : 'Minimize chat'}
          >
            <Minimize2 size={15} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setIsChatOpen(false)}
            className="rounded-md p-1 transition hover:bg-white/15"
            aria-label="Close chat"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      </div>

      {isChatMinimized ? null : (
        <>
          <div ref={chatScrollRef} className="max-h-80 overflow-y-auto bg-slate-50 px-3 py-3">
            <div className="space-y-2.5">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[90%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto bg-teal-600 text-white'
                      : 'mr-auto border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 bg-white p-3">
            <div className="flex items-end gap-2">
              <div className="relative flex-1">
                {chatCommand ? (
                  <button
                    ref={chatCommandRef}
                    type="button"
                    onClick={() => setChatCommand('')}
                    className="absolute left-2.5 top-3 z-10 inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700"
                    aria-label={`Remove command @${chatCommand}`}
                  >
                    @{chatCommand}
                    <span className="ml-1.5 text-teal-500">×</span>
                  </button>
                ) : null}
                <textarea
                  ref={chatInputRef}
                  rows={1}
                  value={chatInput}
                  onChange={(event) => {
                    const nextValue = event.target.value
                    const commandMatch = nextValue.match(CHAT_COMMAND_REGEX)
                    if (commandMatch) {
                      setChatCommand(commandMatch[1].toLowerCase())
                      setChatInput(nextValue.replace(CHAT_COMMAND_REGEX, ''))
                      return
                    }
                    setChatInput(nextValue)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      sendChatMessage()
                    }
                  }}
                  placeholder="Ask about listings..."
                  style={{ paddingLeft: `${chatInputLeftPadding}px` }}
                  className="min-h-[44px] max-h-[140px] w-full resize-none overflow-y-auto rounded-xl border border-slate-300 pr-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-500"
                />
              </div>
              <button
                type="button"
                onClick={sendChatMessage}
                disabled={isChatSending || !chatInput.trim()}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send chat message"
              >
                <SendHorizontal size={16} aria-hidden />
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}
