import { useState, useEffect, useMemo } from 'react'
import { Bell, Plus, Search, Check, Trash2, AlertCircle, Users, User, X, Send, CheckCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const AVATAR_PALETTES = [
  'bg-emerald-600 text-white',
  'bg-sky-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
  'bg-indigo-600 text-white',
  'bg-teal-600 text-white',
  'bg-violet-600 text-white',
  'bg-slate-800 text-white',
]

const getAvatarColor = (name = '') => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}

const STORAGE_KEY = 'hr_notifications'

const DEFAULT_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Biometric Punch Reminder',
    message: 'All employees are requested to mark biometric attendance before 10:10 AM IST daily.',
    priority: 'Important',
    target_type: 'All Employees',
    target_employee_id: null,
    target_employee_name: 'All Employees',
    is_read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'notif-2',
    title: 'Monthly Payroll Cut-off',
    message: 'Attendance regularization and advance requests for this month close on the 28th.',
    priority: 'Urgent',
    target_type: 'All Employees',
    target_employee_id: null,
    target_employee_name: 'All Employees',
    is_read: false,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
]

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('All') // 'All' | 'Unread' | 'Urgent' | 'Individual'
  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [useLocalFallback, setUseLocalFallback] = useState(false)

  // Form states
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [priority, setPriority] = useState('Normal')
  const [targetType, setTargetType] = useState('All Employees')
  const [targetEmployeeId, setTargetEmployeeId] = useState('')

  useEffect(() => {
    fetchEmployees()
    fetchNotifications()
  }, [])

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('employee_id, name_as_per_aadhar, designation, joining_place')
        .eq('status', 'Active')
        .order('name_as_per_aadhar', { ascending: true })
      if (!error && data) setEmployees(data)
    } catch (err) {
      console.error('Error fetching employees for notifications:', err)
    }
  }

  const loadLocal = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) return JSON.parse(raw)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS))
      return DEFAULT_NOTIFICATIONS
    } catch {
      return DEFAULT_NOTIFICATIONS
    }
  }

  const saveLocal = (list) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    } catch {
      // ignore storage errors
    }
  }

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        setUseLocalFallback(true)
        setNotifications(loadLocal())
      } else {
        setUseLocalFallback(false)
        setNotifications(data || [])
      }
    } catch {
      setUseLocalFallback(true)
      setNotifications(loadLocal())
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!title.trim() || !message.trim()) {
      toast.error('Please enter a title and message')
      return
    }
    if (targetType === 'Individual' && !targetEmployeeId) {
      toast.error('Please select an employee')
      return
    }

    setSaving(true)
    const selectedEmp = employees.find(emp => emp.employee_id === targetEmployeeId)
    const newItem = {
      title: title.trim(),
      message: message.trim(),
      priority,
      target_type: targetType,
      target_employee_id: targetType === 'Individual' ? targetEmployeeId : null,
      target_employee_name: targetType === 'Individual' ? (selectedEmp?.name_as_per_aadhar || targetEmployeeId) : 'All Employees',
      is_read: false,
      created_at: new Date().toISOString(),
    }

    try {
      if (!useLocalFallback) {
        const { data, error } = await supabase
          .from('notifications')
          .insert([newItem])
          .select()
          .single()
        if (error) throw error
        setNotifications(prev => [data, ...prev])
      } else {
        const localItem = { ...newItem, id: `notif-${Date.now()}` }
        const updated = [localItem, ...notifications]
        setNotifications(updated)
        saveLocal(updated)
      }

      toast.success('Notification sent to employees!')
      setTitle('')
      setMessage('')
      setPriority('Normal')
      setTargetType('All Employees')
      setTargetEmployeeId('')
      setShowCreateModal(false)
    } catch {
      const localItem = { ...newItem, id: `notif-${Date.now()}` }
      const updated = [localItem, ...notifications]
      setUseLocalFallback(true)
      setNotifications(updated)
      saveLocal(updated)
      toast.success('Notification saved!')
      setShowCreateModal(false)
    } finally {
      setSaving(false)
    }
  }

  const toggleRead = async (item) => {
    const nextRead = !item.is_read
    const updated = notifications.map(n => n.id === item.id ? { ...n, is_read: nextRead } : n)
    setNotifications(updated)

    if (useLocalFallback) {
      saveLocal(updated)
      return
    }
    try {
      await supabase.from('notifications').update({ is_read: nextRead }).eq('id', item.id)
    } catch {
      saveLocal(updated)
    }
  }

  const markAllRead = async () => {
    const updated = notifications.map(n => ({ ...n, is_read: true }))
    setNotifications(updated)
    if (useLocalFallback) {
      saveLocal(updated)
    } else {
      try {
        await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
      } catch {
        saveLocal(updated)
      }
    }
    toast.success('All notifications marked as read')
  }

  const handleDelete = async (id) => {
    const updated = notifications.filter(n => n.id !== id)
    setNotifications(updated)
    if (useLocalFallback) {
      saveLocal(updated)
    } else {
      try {
        await supabase.from('notifications').delete().eq('id', id)
      } catch {
        saveLocal(updated)
      }
    }
    toast.success('Notification removed')
  }

  // Stats
  const totalCount = notifications.length
  const unreadCount = notifications.filter(n => !n.is_read).length
  const urgentCount = notifications.filter(n => n.priority === 'Urgent').length
  const individualCount = notifications.filter(n => n.target_type === 'Individual').length
  const readPct = totalCount ? Math.round(((totalCount - unreadCount) / totalCount) * 100) : 100

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      const matchesTab =
        activeTab === 'All' ||
        (activeTab === 'Unread' && !n.is_read) ||
        (activeTab === 'Urgent' && n.priority === 'Urgent') ||
        (activeTab === 'Individual' && n.target_type === 'Individual')

      const q = searchTerm.toLowerCase().trim()
      const matchesSearch = !q ||
        (n.title || '').toLowerCase().includes(q) ||
        (n.message || '').toLowerCase().includes(q) ||
        (n.target_employee_name || '').toLowerCase().includes(q)

      return matchesTab && matchesSearch
    })
  }, [notifications, activeTab, searchTerm])

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">
            Employee Notifications
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Broadcast alerts, policy updates, and individual reminders to employees
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 rounded-md transition-colors cursor-pointer"
            >
              <CheckCheck size={13} />
              Mark All Read
            </button>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-[11px] rounded-full transition-colors cursor-pointer"
          >
            <Plus size={12} />
            New Alert
          </button>
        </div>
      </div>

      {/* 4 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          onClick={() => setActiveTab('All')}
          className={`bg-white rounded-xl border p-3.5 animate-card-1 cursor-pointer active:scale-[0.99] transition-all flex items-center justify-between gap-3 ${
            activeTab === 'All' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Total Alerts</p>
            <p className="text-xl font-semibold text-neutral-900 tabular-nums mt-0.5">{totalCount}</p>
            <p className="text-[10px] text-emerald-600 mt-0.5">{readPct}% acknowledged</p>
          </div>
          <svg viewBox="0 0 42 42" className="w-12 h-12 shrink-0 -rotate-90">
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${readPct} 100`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
        </div>

        <div
          onClick={() => setActiveTab(activeTab === 'Unread' ? 'All' : 'Unread')}
          className={`bg-white rounded-xl border p-3.5 animate-card-2 cursor-pointer active:scale-[0.99] transition-all ${
            activeTab === 'Unread' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Unread Alerts</p>
            <span className="text-[10px] font-medium text-amber-600 tabular-nums">
              {totalCount ? Math.round((unreadCount / totalCount) * 100) : 0}%
            </span>
          </div>
          <p className="text-xl font-semibold text-amber-600 tabular-nums">{unreadCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div
              className="h-full bg-amber-400 rounded-full animate-grow-x"
              style={{ width: `${totalCount ? Math.max(4, Math.round((unreadCount / totalCount) * 100)) : 0}%` }}
            />
          </div>
        </div>

        <div
          onClick={() => setActiveTab(activeTab === 'Urgent' ? 'All' : 'Urgent')}
          className={`bg-white rounded-xl border p-3.5 animate-card-3 cursor-pointer active:scale-[0.99] transition-all ${
            activeTab === 'Urgent' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Urgent Priority</p>
            <span className="text-[10px] font-medium text-rose-600 tabular-nums">
              {totalCount ? Math.round((urgentCount / totalCount) * 100) : 0}%
            </span>
          </div>
          <p className="text-xl font-semibold text-rose-600 tabular-nums">{urgentCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div
              className="h-full bg-rose-500 rounded-full animate-grow-x"
              style={{ width: `${totalCount ? Math.max(4, Math.round((urgentCount / totalCount) * 100)) : 0}%` }}
            />
          </div>
        </div>

        <div
          onClick={() => setActiveTab(activeTab === 'Individual' ? 'All' : 'Individual')}
          className={`bg-white rounded-xl border p-3.5 animate-card-4 cursor-pointer active:scale-[0.99] transition-all ${
            activeTab === 'Individual' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Individual Alerts</p>
            <span className="text-[10px] font-medium text-neutral-500 tabular-nums">
              {totalCount - individualCount} broadcast
            </span>
          </div>
          <p className="text-xl font-semibold text-neutral-900 tabular-nums">{individualCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div
              className="h-full bg-neutral-900 rounded-full animate-grow-x"
              style={{ width: `${totalCount ? Math.max(4, Math.round((individualCount / totalCount) * 100)) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Borderless Tabs + Clean Borderless Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { key: 'All', count: totalCount },
            { key: 'Unread', count: unreadCount },
            { key: 'Urgent', count: urgentCount },
            { key: 'Individual', count: individualCount },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
              }`}
            >
              <span>{tab.key}</span>
              <span className={`text-[10px] tabular-nums px-1.5 rounded-full ${
                activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-neutral-200/70 text-neutral-600'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search alerts or employee..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border-0 bg-white rounded-lg focus:outline-none focus:ring-0 text-xs text-neutral-900 placeholder-neutral-400"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div key={activeTab} className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
        {loading ? (
          <div className="py-12 text-center text-xs text-neutral-400">Loading notifications...</div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <Bell size={24} className="mx-auto text-neutral-300" />
            <p className="text-xs font-medium text-neutral-600">No notifications in this view</p>
            <p className="text-[11px] text-neutral-400">Click &ldquo;New Alert&rdquo; to notify employees.</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {filteredNotifications.map(item => (
              <div
                key={item.id}
                className={`px-4 py-3 flex items-start justify-between gap-4 transition-colors hover:bg-neutral-50 ${
                  !item.is_read ? 'bg-neutral-50/60' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {item.target_type === 'Individual' ? (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 ${getAvatarColor(item.target_employee_name)}`}>
                      {item.target_employee_name?.charAt(0).toUpperCase() || 'E'}
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Users size={14} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.is_read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Unread" />
                      )}
                      <h3 className="text-xs font-semibold text-neutral-900">{item.title}</h3>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                        item.priority === 'Urgent'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : item.priority === 'Important'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                      }`}>
                        {item.priority}
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        To: <strong className="text-neutral-600 font-medium">{item.target_employee_name || 'All Employees'}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{item.message}</p>
                    <p className="text-[10px] text-neutral-400 mt-1 font-mono">
                      {new Date(item.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleRead(item)}
                    className={`p-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                      item.is_read
                        ? 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100'
                        : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                    title={item.is_read ? 'Mark as Unread' : 'Mark as Read'}
                  >
                    <Check size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete Notification"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Notification Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4 animate-modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white max-w-md w-full rounded-xl border border-neutral-200 overflow-hidden animate-modal-panel" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
                <Bell size={15} className="text-neutral-500" />
                Send Employee Alert
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 text-neutral-400 hover:text-neutral-900 rounded-md cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Alert Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Shift Timing Change"
                  className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400 bg-white text-neutral-900"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">Priority</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {['Normal', 'Important', 'Urgent'].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        priority === p
                          ? 'bg-neutral-900 text-white'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">Recipient</label>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  {['All Employees', 'Individual'].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTargetType(t)}
                      className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        targetType === t
                          ? 'bg-neutral-900 text-white'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {t === 'All Employees' ? <Users size={12} /> : <User size={12} />}
                      {t}
                    </button>
                  ))}
                </div>
                {targetType === 'Individual' && (
                  <select
                    value={targetEmployeeId}
                    onChange={(e) => setTargetEmployeeId(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400 bg-white text-neutral-900"
                    required
                  >
                    <option value="">Select Employee</option>
                    {employees.map(emp => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.name_as_per_aadhar} ({emp.employee_id})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Message *</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write the notification message..."
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400 bg-white text-neutral-900"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send size={12} />
                  {saving ? 'Sending...' : 'Send Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

