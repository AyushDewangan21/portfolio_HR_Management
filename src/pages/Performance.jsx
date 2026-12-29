import { useState, useEffect, useMemo } from 'react'
import { Award, Search, Plus, Star, TrendingUp, Users, X, CheckCircle } from 'lucide-react'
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

const STORAGE_KEY = 'hr_performance_reviews'

export default function Performance() {
  const [employees, setEmployees] = useState([])
  const [reviews, setReviews] = useState({})
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('All') // 'All' | 'Top' | 'Needs Improvement' | 'Pending'
  const [searchTerm, setSearchTerm] = useState('')
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [selectedEmpId, setSelectedEmpId] = useState('')
  const [rating, setRating] = useState(4.5)
  const [kpiScore, setKpiScore] = useState(90)
  const [feedback, setFeedback] = useState('')
  const [quarter, setQuarter] = useState('Q4 2026')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('employees')
        .select('employee_id, name_as_per_aadhar, designation, joining_place, status')
        .eq('status', 'Active')
        .order('name_as_per_aadhar', { ascending: true })

      if (error) throw error
      setEmployees(data || [])

      // Load saved reviews from localStorage or seed initial deterministic scores
      try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved) {
          setReviews(JSON.parse(saved))
        } else if (data && data.length > 0) {
          const seeded = {}
          data.slice(0, Math.min(data.length, 12)).forEach((emp, idx) => {
            const score = idx % 5 === 0 ? 4.8 : idx % 3 === 0 ? 4.2 : idx % 4 === 0 ? 3.1 : 4.5
            seeded[emp.employee_id] = {
              rating: score,
              kpi: Math.round((score / 5) * 100),
              quarter: 'Q4 2026',
              feedback: score >= 4.5 ? 'Consistently exceeds attendance and store targets.' : score < 3.5 ? 'Needs improvement in shift punctuality.' : 'Meets all operational expectations.',
              updated_at: new Date().toISOString(),
            }
          })
          localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
          setReviews(seeded)
        }
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      console.error('Error loading performance data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveReview = (e) => {
    e.preventDefault()
    if (!selectedEmpId) {
      toast.error('Please select an employee')
      return
    }
    const updated = {
      ...reviews,
      [selectedEmpId]: {
        rating: Number(rating),
        kpi: Number(kpiScore),
        quarter,
        feedback: feedback.trim() || 'Reviewed and updated.',
        updated_at: new Date().toISOString(),
      },
    }
    setReviews(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // ignore
    }
    toast.success('Performance review saved!')
    setShowReviewModal(false)
    setFeedback('')
  }

  const openModalFor = (empId = '') => {
    setSelectedEmpId(empId)
    if (empId && reviews[empId]) {
      setRating(reviews[empId].rating)
      setKpiScore(reviews[empId].kpi)
      setFeedback(reviews[empId].feedback)
      setQuarter(reviews[empId].quarter || 'Q4 2026')
    } else {
      setRating(4.5)
      setKpiScore(90)
      setFeedback('')
    }
    setShowReviewModal(true)
  }

  const enrichedList = useMemo(() => {
    return employees.map(emp => ({
      ...emp,
      review: reviews[emp.employee_id] || null,
    }))
  }, [employees, reviews])

  const reviewedCount = enrichedList.filter(e => e.review).length
  const topCount = enrichedList.filter(e => e.review && e.review.rating >= 4.5).length
  const needsImpCount = enrichedList.filter(e => e.review && e.review.rating < 3.5).length
  const pendingCount = enrichedList.length - reviewedCount
  const avgScore = reviewedCount
    ? (enrichedList.reduce((sum, e) => sum + (e.review?.rating || 0), 0) / reviewedCount).toFixed(1)
    : '0.0'
  const completionPct = enrichedList.length ? Math.round((reviewedCount / enrichedList.length) * 100) : 0

  const filteredList = useMemo(() => {
    return enrichedList.filter(emp => {
      const matchesTab =
        activeTab === 'All' ||
        (activeTab === 'Top' && emp.review && emp.review.rating >= 4.5) ||
        (activeTab === 'Needs Improvement' && emp.review && emp.review.rating < 3.5) ||
        (activeTab === 'Pending' && !emp.review)

      const q = searchTerm.toLowerCase().trim()
      const matchesSearch = !q ||
        (emp.name_as_per_aadhar || '').toLowerCase().includes(q) ||
        (emp.employee_id || '').toLowerCase().includes(q) ||
        (emp.designation || '').toLowerCase().includes(q)

      return matchesTab && matchesSearch
    })
  }, [enrichedList, activeTab, searchTerm])

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">Performance</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Track employee KPIs, quarterly appraisals, and top performers</p>
        </div>
        <button
          onClick={() => openModalFor('')}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-[11px] rounded-full transition-colors cursor-pointer"
        >
          <Plus size={12} />
          Add Review
        </button>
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
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Reviewed Staff</p>
            <p className="text-xl font-semibold text-neutral-900 tabular-nums mt-0.5">
              {reviewedCount} <span className="text-xs font-normal text-neutral-400">/ {employees.length}</span>
            </p>
            <p className="text-[10px] text-emerald-600 mt-0.5">{completionPct}% completed</p>
          </div>
          <svg viewBox="0 0 42 42" className="w-12 h-12 shrink-0 -rotate-90">
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${completionPct} 100`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
        </div>

        <div className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Avg Score</p>
            <span className="text-[10px] font-medium text-emerald-600 tabular-nums">out of 5.0</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <p className="text-xl font-semibold text-neutral-900 tabular-nums">{avgScore}</p>
            <Star size={13} className="text-amber-400 fill-amber-400" />
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: `${(Number(avgScore) / 5) * 100}%` }} />
          </div>
        </div>

        <div
          onClick={() => setActiveTab(activeTab === 'Top' ? 'All' : 'Top')}
          className={`bg-white rounded-xl border p-3.5 animate-card-3 cursor-pointer active:scale-[0.99] transition-all ${
            activeTab === 'Top' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Top Performers</p>
            <span className="text-[10px] font-medium text-emerald-600">4.5+ ★</span>
          </div>
          <p className="text-xl font-semibold text-emerald-600 tabular-nums">{topCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: `${employees.length ? Math.max(4, (topCount / employees.length) * 100) : 0}%` }} />
          </div>
        </div>

        <div
          onClick={() => setActiveTab(activeTab === 'Pending' ? 'All' : 'Pending')}
          className={`bg-white rounded-xl border p-3.5 animate-card-4 cursor-pointer active:scale-[0.99] transition-all ${
            activeTab === 'Pending' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Pending Reviews</p>
            <span className="text-[10px] font-medium text-amber-600 tabular-nums">{needsImpCount} flagged</span>
          </div>
          <p className="text-xl font-semibold text-amber-600 tabular-nums">{pendingCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-amber-400 rounded-full animate-grow-x" style={{ width: `${employees.length ? Math.max(4, (pendingCount / employees.length) * 100) : 0}%` }} />
          </div>
        </div>
      </div>

      {/* Borderless Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { key: 'All', label: 'All Reviews', count: enrichedList.length },
            { key: 'Top', label: 'Top Performers', count: topCount },
            { key: 'Needs Improvement', label: 'Needs Improvement', count: needsImpCount },
            { key: 'Pending', label: 'Pending', count: pendingCount },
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
              <span>{tab.label}</span>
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
            placeholder="Search employee or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border-0 bg-white rounded-lg focus:outline-none focus:ring-0 text-xs text-neutral-900 placeholder-neutral-400"
          />
        </div>
      </div>

      {/* Table */}
      <div key={activeTab} className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-white">
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Employee</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Store</th>
              
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">KPI Score</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Rating</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Notes</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr><td colSpan="7" className="py-10 text-center text-neutral-400">Loading performance records...</td></tr>
              ) : filteredList.length === 0 ? (
                <tr><td colSpan="7" className="py-10 text-center text-neutral-400">No employees match this filter</td></tr>
              ) : (
                filteredList.slice(0, 20).map(emp => (
                  <tr key={emp.employee_id} className="hover:bg-neutral-50 transition-colors">
                  
                    <td className="px-3 py-2 text-center text-neutral-600">{emp.joining_place || '-'}</td>
                    <td className="px-3 py-2 text-center font-mono text-[11px] text-neutral-500">{emp.review?.quarter || '-'}</td>
                    <td className="px-3 py-2 text-center">
                      {emp.review ? (
                        <div className="inline-flex items-center gap-2 w-24">
                          <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full animate-grow-x"
                              style={{
                                width: `${emp.review.kpi}%`,
                                background: emp.review.kpi >= 85
                                  ? 'linear-gradient(90deg, #a3e635 0%, #22c55e 60%, #16a34a 100%)'
                                  : emp.review.kpi >= 70
                                    ? 'linear-gradient(90deg, #f59e0b 0%, #eab308 55%, #a3e635 100%)'
                                    : 'linear-gradient(90deg, #e11d48 0%, #f43f5e 60%, #f59e0b 100%)',
                              }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-neutral-700">{emp.review.kpi}%</span>
                        </div>
                      ) : <span className="text-neutral-400">-</span>}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {emp.review ? (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          emp.review.rating >= 4.5 ? 'bg-emerald-50 text-emerald-700' :
                          emp.review.rating >= 3.5 ? 'bg-neutral-100 text-neutral-700' :
                          'bg-rose-50 text-rose-700'
                        }`}>
                          <Star size={10} className="fill-current" />
                          {emp.review.rating.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">Pending</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center text-neutral-500 truncate max-w-[180px]">{emp.review?.feedback || 'Not reviewed yet'}</td>
                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => openModalFor(emp.employee_id)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                      >
                        {emp.review ? 'Update' : 'Evaluate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4 animate-modal-backdrop" onClick={() => setShowReviewModal(false)}>
          <div className="bg-white max-w-md w-full rounded-xl border border-neutral-200 overflow-hidden animate-modal-panel" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
                <Award size={15} className="text-neutral-500" />
                Employee Evaluation
              </h3>
              <button onClick={() => setShowReviewModal(false)} className="p-1 text-neutral-400 hover:text-neutral-900 rounded-md cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveReview} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Employee *</label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.name_as_per_aadhar} ({emp.employee_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Rating (1 - 5)</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">KPI Score (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={kpiScore}
                    onChange={(e) => setKpiScore(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900 font-mono"
                    required
                  />
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-1.5">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(kpiScore) || 0))}%`,
                        background: 'linear-gradient(90deg, #f43f5e 0%, #f59e0b 45%, #a3e635 75%, #22c55e 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Feedback</label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Write appraisal notes..."
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100">
                <button type="button" onClick={() => setShowReviewModal(false)} className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg cursor-pointer">
                  Save Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

