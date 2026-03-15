import { useState } from 'react'

const PRIORITY_COLORS = {
  high:   { dot: 'bg-red-400',    badge: 'text-red-400 bg-red-400/10 border-red-400/20'      },
  medium: { dot: 'bg-yellow-400', badge: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20' },
  low:    { dot: 'bg-green-400',  badge: 'text-green-400 bg-green-400/10 border-green-400/20'   },
}

export default function TaskPanel({ tasks, onToggle, onCreate, onDelete }) {
  const [adding, setAdding]           = useState(false)
  const [newTitle, setNewTitle]       = useState('')
  const [newDue, setNewDue]           = useState('')
  const [newPriority, setNewPriority] = useState('medium')
  const [filter, setFilter]           = useState('pending')

  const pending   = tasks.filter(t => !t.completed)
  const completed = tasks.filter(t =>  t.completed)
  const visible   = filter === 'all' ? tasks : filter === 'pending' ? pending : completed

  const handleAdd = async () => {
    if (!newTitle.trim()) return
    await onCreate(newTitle.trim(), newDue.trim() || null, newPriority)
    setNewTitle('')
    setNewDue('')
    setNewPriority('medium')
    setAdding(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') handleAdd()
    if (e.key === 'Escape') { setAdding(false); setNewTitle('') }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Tasks</h2>
            <p className="text-xs text-white/35">
              {pending.length} pending · {completed.length} done
            </p>
          </div>
          <button
            onClick={() => setAdding(v => !v)}
            className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
              adding
                ? 'bg-white/10 text-white/60 hover:bg-white/15'
                : 'bg-primary/20 text-primary hover:bg-primary/30'
            }`}
            title={adding ? 'Cancel' : 'Add task'}
          >
            {adding ? '×' : '+'}
          </button>
        </div>

        {/* Add task form */}
        {adding && (
          <div className="space-y-2 mt-2 msg-enter">
            <input
              autoFocus
              type="text"
              placeholder="Task title…"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={handleKey}
              className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-primary/40 transition-colors"
            />
            <input
              type="text"
              placeholder="Due time (e.g. Tonight 10pm)"
              value={newDue}
              onChange={e => setNewDue(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-primary/40 transition-colors"
            />
            <div className="flex gap-1.5">
              {['high', 'medium', 'low'].map(p => (
                <button
                  key={p}
                  onClick={() => setNewPriority(p)}
                  className={`flex-1 py-1.5 rounded-lg text-xs capitalize transition-all border ${
                    newPriority === p
                      ? 'border-primary/50 bg-primary/15 text-primary'
                      : 'border-white/[0.08] text-white/35 hover:border-white/15 hover:text-white/60'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              onClick={handleAdd}
              disabled={!newTitle.trim()}
              className="w-full py-2 rounded-xl bg-primary hover:bg-primary/80 disabled:opacity-30 text-white text-sm font-medium transition-all active:scale-[0.98]"
            >
              Add Task
            </button>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-1 mt-3 bg-white/[0.04] rounded-xl p-0.5">
          {[
            { id: 'pending', label: `Pending (${pending.length})`   },
            { id: 'done',    label: `Done (${completed.length})`    },
            { id: 'all',     label: 'All'                            },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs transition-all ${
                filter === tab.id
                  ? 'bg-white/[0.08] text-white font-medium'
                  : 'text-white/35 hover:text-white/55'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {visible.length === 0 ? (
          <div className="text-center py-14">
            <p className="text-3xl mb-2 opacity-40">
              {filter === 'done' ? '🎉' : '✅'}
            </p>
            <p className="text-xs text-white/25">
              {filter === 'done' ? 'No completed tasks yet' : 'All clear! No pending tasks.'}
            </p>
          </div>
        ) : (
          visible.map(task => (
            <TaskCard key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />
          ))
        )}
      </div>
    </div>
  )
}

function TaskCard({ task, onToggle, onDelete }) {
  const [hovered, setHovered] = useState(false)
  const colors = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`group rounded-xl p-3 border transition-all ${
        task.completed
          ? 'bg-white/[0.02] border-white/[0.04] opacity-45'
          : 'bg-white/[0.03] border-white/[0.06] hover:border-white/[0.10] hover:bg-white/[0.05]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {/* Checkbox */}
        <button
          onClick={() => onToggle(task.id, !task.completed)}
          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${
            task.completed
              ? 'bg-primary border-primary'
              : 'border-white/20 hover:border-primary/70'
          }`}
        >
          {task.completed && (
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-snug ${task.completed ? 'line-through text-white/30' : 'text-white/85'}`}>
            {task.title}
          </p>

          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className={`text-[11px] px-1.5 py-0.5 rounded-md capitalize border ${colors.badge}`}>
              {task.priority}
            </span>
            {task.due_time && (
              <span className="text-[11px] text-white/30 flex items-center gap-1">
                <span>⏰</span>
                {task.due_time}
              </span>
            )}
          </div>
        </div>

        {/* Delete */}
        {hovered && !task.completed && (
          <button
            onClick={() => onDelete(task.id)}
            className="text-white/20 hover:text-red-400 transition-colors text-base leading-none mt-0.5 shrink-0"
            title="Delete"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}
