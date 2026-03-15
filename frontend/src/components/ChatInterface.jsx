import { useState, useRef, useEffect } from 'react'
import VoiceButton from './VoiceButton'

const SUGGESTED_PROMPTS = [
  "What's on my calendar today?",
  "Block 2 hours for my assignment tonight",
  "What tasks are pending?",
  "Help me plan my evening",
]

/** Very simple renderer: bolds **text** and makes bullet lists */
function renderAIText(text) {
  const lines = text.split('\n')
  return lines.map((line, i) => {
    // Bold **text**
    const parts = line.split(/(\*\*[^*]+\*\*)/)
    const rendered = parts.map((p, j) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return <strong key={j} className="text-white font-semibold">{p.slice(2, -2)}</strong>
      }
      return <span key={j}>{p}</span>
    })

    // Bullet list item
    if (line.trimStart().startsWith('- ') || line.trimStart().startsWith('• ')) {
      return (
        <div key={i} className="flex gap-2 my-0.5">
          <span className="text-primary mt-0.5 shrink-0">·</span>
          <span>{rendered}</span>
        </div>
      )
    }
    // Numbered list
    if (/^\d+\./.test(line.trim())) {
      return <div key={i} className="flex gap-2 my-0.5">{rendered}</div>
    }
    // Empty line → spacer
    if (!line.trim()) return <div key={i} className="h-1.5" />

    return <div key={i}>{rendered}</div>
  })
}

export default function ChatInterface({ apiBase, onAgentAction }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hey! I'm FlowMind, your AI productivity manager 🚀\n\nI can read your calendar, manage your tasks, and help you plan your day smartly. What would you like to work on?",
      ts: new Date(),
    },
  ])
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [sessionId]             = useState(() => `session-${Date.now()}`)
  const bottomRef               = useRef(null)
  const inputRef                = useRef(null)
  const textareaRef             = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (text) => {
    const msg = text.trim()
    if (!msg || loading) return

    const userMsg = { id: Date.now().toString(), role: 'user', text: msg, ts: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    setLoading(true)

    try {
      const res = await fetch(`${apiBase}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, session_id: sessionId }),
      })
      const data = await res.json()
      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.reply || 'Something went wrong. Please try again.',
        ts: new Date(),
      }
      setMessages(prev => [...prev, aiMsg])
      onAgentAction?.()
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: '⚠️ Connection error. Make sure the backend is running:\n\n`cd backend && python main.py`',
          ts: new Date(),
        },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const onVoiceResult = (transcript) => {
    setInput(transcript)
    send(transcript)
  }

  const formatTime = (date) =>
    date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06] shrink-0">
        <div>
          <h1 className="font-semibold text-white text-sm">AI Assistant</h1>
          <p className="text-xs text-white/35">Gemini 2.0 Flash · Function Calling</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-green-400 font-medium">Live</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`msg-enter flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="rgb(108 99 255)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            )}

            <div className="flex flex-col gap-1 max-w-[78%]">
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-tr-sm ml-auto'
                    : 'bg-white/[0.05] text-white/85 rounded-tl-sm border border-white/[0.07]'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="ai-message space-y-0.5">
                    {renderAIText(msg.text)}
                  </div>
                ) : (
                  <span className="whitespace-pre-wrap">{msg.text}</span>
                )}
              </div>
              <span className={`text-[10px] text-white/20 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {formatTime(new Date(msg.ts))}
              </span>
            </div>

            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0 mt-0.5 text-xs text-white/60">
                U
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex items-start gap-3 msg-enter">
            <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="rgb(108 99 255)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="bg-white/[0.05] border border-white/[0.07] rounded-2xl rounded-tl-sm px-4 py-3.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/40 dot-1" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/40 dot-2" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/40 dot-3" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts — show only at start */}
      {messages.length === 1 && (
        <div className="px-4 pb-3 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map(p => (
            <button
              key={p}
              onClick={() => send(p)}
              className="text-xs px-3 py-1.5 rounded-full border border-white/10 text-white/45 hover:border-primary/50 hover:text-primary/90 hover:bg-primary/5 transition-all"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] shrink-0">
        <div className="flex items-end gap-2 bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-2.5 focus-within:border-primary/40 transition-colors">
          <textarea
            ref={(el) => { inputRef.current = el; textareaRef.current = el }}
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask FlowMind anything…"
            className="flex-1 bg-transparent text-sm text-white placeholder-white/25 resize-none outline-none max-h-32 leading-relaxed py-1 font-sans"
            style={{ minHeight: '22px' }}
            onInput={e => {
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
          />
          <div className="flex items-center gap-2 pb-0.5">
            <VoiceButton onResult={onVoiceResult} disabled={loading} />
            <button
              onClick={() => send(input)}
              disabled={!input.trim() || loading}
              className="w-8 h-8 rounded-full bg-primary disabled:opacity-30 flex items-center justify-center hover:bg-primary/80 active:scale-95 transition-all shrink-0"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
        <p className="text-center text-[10px] text-white/15 mt-2">
          Enter to send · Shift+Enter for new line · Hold 🎙 to speak
        </p>
      </div>
    </div>
  )
}
