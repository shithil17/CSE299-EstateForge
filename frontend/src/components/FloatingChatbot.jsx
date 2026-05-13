import { useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router-dom'
import { AtSign, Bot, CheckCircle2, LogIn, MessageSquare, Minimize2, Search, SendHorizontal, Sparkles, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const CHAT_MESSAGES_STORAGE_KEY = 'estate-chatbot-messages-v1'
const CHAT_SESSION_STORAGE_KEY = 'estate-chatbot-session-id-v1'
const CHAT_EMPTY_RESPONSE_FALLBACK =
  "I couldn't generate a full reply just now. The model may be under heavy load.\n\nPlease try again in a few seconds."
const CHAT_OVERLOADED_FALLBACK =
  'The assistant is temporarily busy right now (provider is rate-limiting requests).\n\nPlease wait a moment and send your message again.'
const CHAT_LOGIN_REQUIRED_MESSAGE =
  "You need to be signed in to chat with **Estate AI Assistant**.\n\nPlease [sign in to continue](/login). Once you're signed in, your message will go through."
const CHAT_COMMAND_REGEX = /^@(validate|inquiry|search)(?:\s+|$)/i
const PARTIAL_COMMAND_REGEX = /^@([a-z]*)$/i

const CHAT_COMMANDS = [
  {
    name: 'validate',
    description: 'Check listing price & detail accuracy',
    icon: CheckCircle2,
  },
  {
    name: 'inquiry',
    description: 'Ask about a specific bproperty-XXXXX',
    icon: Sparkles,
  },
  {
    name: 'search',
    description: 'Find properties by area, budget, beds…',
    icon: Search,
  },
]

const defaultChatMessages = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      "Welcome to **Estate AI Assistant**.\n\nI can help you with three things right away:\n- `@validate` - review a listing's price and details\n- `@inquiry` - ask about a specific `bproperty-XXXXX`\n- `@search` - find homes by area, budget, beds, and more\n\nType **@** to see command suggestions, then add your request.",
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

function createChatSessionId() {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export default function FloatingChatbot() {
  const [chatMessages, setChatMessages] = useState(() => getInitialChatMessages())
  const [chatInput, setChatInput] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isChatMinimized, setIsChatMinimized] = useState(false)
  const [isChatSending, setIsChatSending] = useState(false)
  const [chatCommand, setChatCommand] = useState('')
  const [suggestionPrefix, setSuggestionPrefix] = useState(null)
  const [suggestionIndex, setSuggestionIndex] = useState(0)
  const chatScrollRef = useRef(null)
  const chatSessionIdRef = useRef('')
  const chatInputRef = useRef(null)

  const { user, loading: authLoading, refresh: refreshAuth } = useAuth()
  const isAuthed = !!user

  const markdownComponents = useMemo(
    () => ({
      a: ({ href, children, ...props }) => {
        if (typeof href === 'string' && href.startsWith('/')) {
          return (
            <Link to={href} className="font-medium text-teal-700 underline-offset-2 hover:underline">
              {children}
            </Link>
          )
        }
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-700 underline-offset-2 hover:underline"
            {...props}
          >
            {children}
          </a>
        )
      },
    }),
    [],
  )

  const commandSuggestions = useMemo(() => {
    if (suggestionPrefix === null) return []
    return CHAT_COMMANDS.filter((cmd) => cmd.name.startsWith(suggestionPrefix))
  }, [suggestionPrefix])

  const showSuggestions = commandSuggestions.length > 0

  const commitCommand = (commandName) => {
    setChatCommand(commandName)
    setChatInput('')
    setSuggestionPrefix(null)
    setSuggestionIndex(0)
    requestAnimationFrame(() => {
      chatInputRef.current?.focus()
    })
  }

  const clearCommand = () => {
    setChatCommand('')
    setSuggestionPrefix(null)
    setSuggestionIndex(0)
    requestAnimationFrame(() => {
      chatInputRef.current?.focus()
    })
  }

  const clearChat = () => {
    setChatMessages(defaultChatMessages)
    setChatInput('')
    setChatCommand('')
    setSuggestionPrefix(null)
    setSuggestionIndex(0)
    const freshSessionId = createChatSessionId()
    chatSessionIdRef.current = freshSessionId
    try {
      localStorage.setItem(CHAT_MESSAGES_STORAGE_KEY, JSON.stringify(defaultChatMessages))
      localStorage.setItem(CHAT_SESSION_STORAGE_KEY, freshSessionId)
    } catch {
      // Ignore localStorage write failures.
    }
    requestAnimationFrame(() => {
      chatInputRef.current?.focus()
    })
  }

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
      const newSessionId = createChatSessionId()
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

  const sendChatMessage = async () => {
    const userMessage = chatInput.trim()
    if (!userMessage || isChatSending) return

    const messageIdBase = Date.now()
    const newUserMessage = { id: `u-${messageIdBase}`, role: 'user', content: userMessage }

    const currentUser = await refreshAuth()
    if (!currentUser) {
      setChatMessages((current) => [
        ...current,
        newUserMessage,
        {
          id: `auth-${messageIdBase}`,
          role: 'assistant',
          content: CHAT_LOGIN_REQUIRED_MESSAGE,
        },
      ])
      setChatInput('')
      setChatCommand('')
      return
    }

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
    <aside className="fixed bottom-6 right-6 z-50 flex w-[min(94vw,440px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Bot size={16} aria-hidden />
          <span className="text-sm font-semibold">Estate AI Assistant</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearChat}
            disabled={isChatSending}
            className="rounded-md p-1 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Clear chat history"
            title="Clear chat"
          >
            <Trash2 size={15} aria-hidden />
          </button>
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
          <div
            ref={chatScrollRef}
            className="max-h-[min(70vh,520px)] min-h-[320px] overflow-y-auto bg-slate-50 px-3 py-3"
          >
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
                  <ReactMarkdown components={markdownComponents}>{msg.content}</ReactMarkdown>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 bg-white p-3">
            {!authLoading && !isAuthed ? (
              <div className="mb-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <LogIn size={14} aria-hidden className="mt-0.5 shrink-0" />
                <span>
                  Sign in to start chatting.{' '}
                  <Link to="/login" className="font-semibold text-amber-900 underline-offset-2 hover:underline">
                    Go to login
                  </Link>
                  .
                </span>
              </div>
            ) : null}
            <div className="relative flex items-end gap-2">
              {showSuggestions ? (
                <div
                  role="listbox"
                  aria-label="Available commands"
                  className="absolute bottom-full left-0 right-12 mb-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-black/5"
                >
                  <div className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Commands
                  </div>
                  {commandSuggestions.map((cmd, idx) => {
                    const Icon = cmd.icon
                    const isActive = idx === suggestionIndex
                    return (
                      <button
                        type="button"
                        key={cmd.name}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          commitCommand(cmd.name)
                        }}
                        onMouseEnter={() => setSuggestionIndex(idx)}
                        className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
                          isActive ? 'bg-teal-50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isActive ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon size={14} aria-hidden />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span
                            className={`font-mono text-sm font-semibold ${
                              isActive ? 'text-teal-700' : 'text-slate-800'
                            }`}
                          >
                            @{cmd.name}
                          </span>
                          <span className="truncate text-xs text-slate-500">{cmd.description}</span>
                        </span>
                        {isActive ? (
                          <span className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                            ↵
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              ) : null}

              <div
                className={`flex min-h-[44px] flex-1 items-center gap-2 rounded-xl border bg-white px-2.5 py-2 transition ${
                  chatCommand
                    ? 'border-teal-300 ring-2 ring-teal-100 focus-within:border-teal-500'
                    : 'border-slate-300 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-100'
                }`}
              >
                {chatCommand ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-teal-300 bg-gradient-to-br from-teal-50 to-teal-100 py-0.5 pl-1.5 pr-1 text-xs font-semibold text-teal-700 shadow-sm">
                    <AtSign size={11} aria-hidden className="text-teal-500" strokeWidth={2.5} />
                    <span className="font-mono">{chatCommand}</span>
                    <button
                      type="button"
                      onClick={clearCommand}
                      className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-teal-500 transition hover:bg-teal-200 hover:text-teal-800"
                      aria-label={`Remove command @${chatCommand}`}
                    >
                      <X size={10} strokeWidth={3} />
                    </button>
                  </span>
                ) : null}
                <textarea
                  ref={chatInputRef}
                  rows={1}
                  value={chatInput}
                  onChange={(event) => {
                    const nextValue = event.target.value
                    const fullMatch = nextValue.match(CHAT_COMMAND_REGEX)
                    if (fullMatch) {
                      setChatCommand(fullMatch[1].toLowerCase())
                      setChatInput(nextValue.replace(CHAT_COMMAND_REGEX, ''))
                      setSuggestionPrefix(null)
                      setSuggestionIndex(0)
                      return
                    }
                    setChatInput(nextValue)
                    if (chatCommand) {
                      setSuggestionPrefix(null)
                      return
                    }
                    const partialMatch = nextValue.match(PARTIAL_COMMAND_REGEX)
                    if (partialMatch) {
                      setSuggestionPrefix(partialMatch[1].toLowerCase())
                      setSuggestionIndex(0)
                    } else {
                      setSuggestionPrefix(null)
                    }
                  }}
                  onKeyDown={(event) => {
                    if (showSuggestions) {
                      if (event.key === 'ArrowDown') {
                        event.preventDefault()
                        setSuggestionIndex((idx) => (idx + 1) % commandSuggestions.length)
                        return
                      }
                      if (event.key === 'ArrowUp') {
                        event.preventDefault()
                        setSuggestionIndex(
                          (idx) => (idx - 1 + commandSuggestions.length) % commandSuggestions.length,
                        )
                        return
                      }
                      if (event.key === 'Enter' || event.key === 'Tab') {
                        event.preventDefault()
                        const chosen = commandSuggestions[suggestionIndex]
                        if (chosen) commitCommand(chosen.name)
                        return
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        setSuggestionPrefix(null)
                        return
                      }
                    }
                    if (event.key === 'Backspace' && chatInput === '' && chatCommand) {
                      event.preventDefault()
                      clearCommand()
                      return
                    }
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      sendChatMessage()
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => setSuggestionPrefix(null), 120)
                  }}
                  placeholder={
                    chatCommand
                      ? `Type your ${chatCommand} request…`
                      : 'Ask about listings, or type @ for commands…'
                  }
                  className="min-h-[28px] max-h-[140px] flex-1 min-w-0 resize-none overflow-y-auto border-0 bg-transparent p-0 pr-1 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
              <button
                type="button"
                onClick={sendChatMessage}
                disabled={isChatSending || !chatInput.trim()}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send chat message"
              >
                <SendHorizontal size={16} aria-hidden />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
              <span>
                Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">@</kbd> for commands
              </span>
              <span aria-hidden>·</span>
              <span>
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">Shift</kbd>+
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">Enter</kbd> for new line
              </span>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}
