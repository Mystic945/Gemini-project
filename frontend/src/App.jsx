import { useState, useEffect } from 'react'
import ChatInterface from './components/ChatInterface'
import TaskPanel from './components/TaskPanel'
import SchedulePanel from './components/SchedulePanel'

const API = 'https://repo-flowmindfinal-production.up.railway.app'

export default function App() {
  const [tasks, setTasks]       = useState([])
  const [events, setEvents]     = useState([])
  const [activeTab, setActiveTab] = useState('chat')
  const [backendOk, setBackendOk] = useState(null) // null=checking, true=ok, false=error

  // Check backend health + load data
  useEffect(() => {
    checkBackend()
    fetchTasks()
    fetchEvents()
  }, [])

  const checkBackend = async () => {
    try {
      const res = await fetch(`${API}/health`)
      const data = await res.json()
      setBackendOk(data.status === 'ok')
    } catch {
      setBackendOk(false)
    }
  }

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API}/tasks`)
      const data = await res.json()
      setTasks(data.tasks || [])
    } catch (e) {
      console.error('Failed to load tasks:', e)
    }
  }

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API}/calendar/today`)
      const data = await res.json()
      setEvents(data.events || [])
    } catch (e) {
      console.error('Failed to load events:', e)
    }
  }

  const handleTaskCreate = async (title, due_time, priority) => {
    try {
      const res = await fetch(`${API}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, due_time, priority }),
      })
      const data = await res.json()
      setTasks(prev => [data.task, ...prev])
    } catch (e) {
      console.error('Failed to create task:', e)
    }
  }

  const handleTaskToggle = async (taskId, completed) => {
    try {
      const res = await fetch(`${API}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed }),
      })
      const data = await res.json()
      setTasks(prev => prev.map(t => (t.id === taskId ? data.task : t)))
    } catch (e) {
      console.error('Failed to update task:', e)
    }
  }

  const handleTaskDelete = async (taskId) => {
    try {
      await fetch(`${API}/tasks/${taskId}`, { method: 'DELETE' })
      setTasks(prev => prev.filter(t => t.id !== taskId))
    } catch (e) {
      console.error('Failed to delete task:', e)
    }
  }

  const onAgentAction = () => {
    fetchTasks()
    fetchEvents()
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0c0b14]">
      {/* ── Left sidebar ── */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#100f1c] border-r border-white/[0.06] shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/[0.06]">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <p className="font-semibold text-sm text-white tracking-tight">FlowMind</p>
            <p className="text-xs text-white/35">AI Productivity Manager</p>
          </div>
        </div>

        {/* Date + status */}
        <div className="px-5 py-4 border-b border-white/[0.06]">
          <p className="text-xs font-medium text-white/35 uppercase tracking-widest mb-1">Today</p>
          <p className="text-sm text-white/80">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric',
            })}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            <div className={`w-1.5 h-1.5 rounded-full ${
              backendOk === null ? 'bg-yellow-400 animate-pulse' :
              backendOk ? 'bg-green-400' : 'bg-red-400'
            }`} />
            <span className="text-xs text-white/30">
              {backendOk === null ? 'Connecting…' : backendOk ? 'Backend online' : 'Backend offline'}
            </span>
          </div>
        </div>

        {/* Schedule panel */}
        <div className="flex-1 overflow-y-auto">
          <SchedulePanel events={events} onRefresh={fetchEvents} />
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/[0.06]">
          <p className="text-xs text-white/20">Powered by Gemini 2.0 Flash</p>
        </div>
      </aside>

      {/* ── Main area ── */}
      <main className="flex flex-1 overflow-hidden">
        {/* Chat */}
        <div className={`flex-1 flex flex-col ${activeTab !== 'chat' ? 'hidden lg:flex' : ''}`}>
          {backendOk === false && (
            <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center gap-2">
              <span>⚠️</span>
              <span>Backend not running. Start it: <code className="font-mono bg-white/10 px-1 rounded">cd backend && python main.py</code></span>
            </div>
          )}
          <ChatInterface apiBase={API} onAgentAction={onAgentAction} />
        </div>

        {/* Right panel — tasks */}
        <aside className={`w-80 bg-[#100f1c] border-l border-white/[0.06] shrink-0 flex flex-col ${
          activeTab !== 'tasks' ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none'
        }`}>
          <TaskPanel
            tasks={tasks}
            onToggle={handleTaskToggle}
            onCreate={handleTaskCreate}
            onDelete={handleTaskDelete}
          />
        </aside>
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#100f1c] border-t border-white/[0.06] flex">
        {[
          { id: 'schedule', label: 'Schedule', icon: '📅' },
          { id: 'chat',     label: 'Chat',     icon: '💬' },
          { id: 'tasks',    label: 'Tasks',    icon: '✅' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex flex-col items-center py-3 text-xs gap-1 transition-colors ${
              activeTab === tab.id ? 'text-primary' : 'text-white/35'
            }`}
          >
            <span className="text-base">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
