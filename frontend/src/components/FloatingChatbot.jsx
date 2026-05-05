import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Bot, MessageSquare, Minimize2, SendHorizontal, X } from 'lucide-react'

const CHAT_MESSAGES_STORAGE_KEY = 'estate-chatbot-messages-v1'
const CHAT_SESSION_STORAGE_KEY = 'estate-chatbot-session-id-v1'

const defaultChatMessages = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      "Hi! I am your **Estate AI Assistant**.\n\nAsk me to:\n- validate listing price/details\n- answer questions about a `bproperty-XXXXX` listing\n- search properties by area and budget",
  },
]

function extractAssistantOutput(payload) {
  if (payload && typeof payload === 'object') {
    if (typeof payload.output === 'string') return payload.output
    if (typeof payload.text === 'string') return payload.text
  }
  if (typeof payload === 'string') {
    try {
      const parsed = JSON.parse(payload)
      if (typeof parsed?.output === 'string') return parsed.output
      if (typeof parsed?.text === 'string') return parsed.text
    } catch {
      // Keep plain string payload when it is not JSON.
    }
    return payload
  }
  return 'No response generated'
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
  const chatScrollRef = useRef(null)
  const chatSessionIdRef = useRef('')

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
      setChatMessages((current) => [
        ...current,
        {
          id: `e-${messageIdBase}`,
          role: 'assistant',
          content: `I could not reach the assistant right now.\n\n**Reason:** ${error.message}`,
        },
      ])
    } finally {
      setIsChatSending(false)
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
              <textarea
                rows={2}
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    sendChatMessage()
                  }
                }}
                placeholder="Ask about listings..."
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-500"
              />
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
