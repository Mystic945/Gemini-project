import { useState } from 'react'

export default function SchedulePanel({ events, onRefresh }) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await onRefresh?.()
    setTimeout(() => setRefreshing(false), 600)
  }

  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-medium text-white/30 uppercase tracking-widest">
          Today's Schedule
        </p>
        <button
          onClick={handleRefresh}
          className={`text-xs text-white/25 hover:text-white/55 transition-all ${
            refreshing ? 'opacity-40 pointer-events-none' : ''
          }`}
        >
          {refreshing ? '↻' : 'Refresh'}
        </button>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-10 h-10 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center mx-auto mb-3 text-xl">
            📅
          </div>
          <p className="text-xs text-white/25">No events today</p>
          <p className="text-[11px] text-white/15 mt-1">Connect Google Calendar</p>
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}

function EventCard({ event }) {
  const isNow = checkIsNow(event)

  return (
    <div
      className={`rounded-xl p-3 border transition-all cursor-default ${
        isNow
          ? 'bg-primary/[0.08] border-primary/25'
          : 'bg-white/[0.02] border-white/[0.05] hover:border-white/[0.09]'
      }`}
    >
      {isNow && (
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-[11px] text-primary font-medium">Happening now</span>
        </div>
      )}
      <p className="text-xs font-medium text-white/85 truncate leading-snug">{event.title}</p>
      <p className="text-[11px] text-white/35 mt-0.5">
        {event.start}{event.end ? ` – ${event.end}` : ''}
      </p>
      {event.location && (
        <p className="text-[11px] text-white/25 mt-0.5 truncate">📍 {event.location}</p>
      )}
    </div>
  )
}

function checkIsNow(event) {
  try {
    if (!event.start_raw || !event.start_raw.includes('T')) return false
    const start = new Date(event.start_raw)
    return Math.abs(start - new Date()) < 2 * 60 * 60 * 1000
  } catch {
    return false
  }
}
