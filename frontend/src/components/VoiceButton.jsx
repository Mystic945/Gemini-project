import { useState, useRef } from 'react'

export default function VoiceButton({ onResult, disabled }) {
  const [listening, setListening] = useState(false)
  const [supported] = useState(() => 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window)
  const recRef = useRef(null)

  const startListening = () => {
    if (!supported || disabled) return

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const rec = new SpeechRecognition()
    rec.lang = 'en-US'
    rec.interimResults = false
    rec.maxAlternatives = 1

    rec.onstart = () => setListening(true)

    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      onResult(transcript)
      setListening(false)
    }

    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)

    rec.start()
    recRef.current = rec
  }

  const stopListening = () => {
    recRef.current?.stop()
    setListening(false)
  }

  if (!supported) return null

  return (
    <button
      onMouseDown={startListening}
      onMouseUp={stopListening}
      onTouchStart={startListening}
      onTouchEnd={stopListening}
      disabled={disabled}
      title="Hold to speak"
      className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
        listening
          ? 'bg-red-500 voice-pulse'
          : 'bg-white/10 hover:bg-white/20 disabled:opacity-30'
      }`}
    >
      {listening ? (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
          <rect x="6" y="6" width="12" height="12" rx="2"/>
        </svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <line x1="12" y1="19" x2="12" y2="23" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <line x1="8" y1="23" x2="16" y2="23" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      )}
    </button>
  )
}
