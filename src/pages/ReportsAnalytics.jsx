import { useState, useEffect } from 'react'
import { Download, BarChart3, Users, Calendar, DollarSign, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

export default function ReportsAnalytics() {
  const [employees, setEmployees] = useState([])
  const [attendanceLogs, setAttendanceLogs] = useState([])
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('Overview') // 'Overview' | 'Headcount' | 'Leave'

  useEffect(() => {
    fetchAllAnalytics()
  }, [])

  const fetchAllAnalytics = async () => {
    try {
      setLoading(true)
      const [empRes, attRes, leaveRes] = await Promise.all([
        supabase.from('employees').select('*'),
        supabase.from('attendance_logs').select('attendance_date, status, store_name').order('attendance_date', { ascending: false }).limit(500),
        supabase.from('leaves').select('*'),
      ])
      if (!empRes.error) setEmployees(empRes.data || [])
      if (!attRes.error) setAttendanceLogs(attRes.data || [])
      if (!leaveRes.error) setLeaves(leaveRes.data || [])
    } catch (err) {
      console.error('Error loading analytics:', err)
    } finally {
      setLoading(false)
    }
  }

  const totalEmp = employees.length
  const activeEmp = employees.filter(e => e.status === 'Active').length
  const leftEmp = employees.filter(e => e.status === 'Left').length
  const retentionRate = totalEmp ? Math.round(((totalEmp - leftEmp) / totalEmp) * 100) : 100

  const totalPayroll = employees
    .filter(e => e.status === 'Active')
    .reduce((sum, e) => sum + (Number(e.salary) || 0), 0)

  const presentLogs = attendanceLogs.filter(a => a.status === 'Present' || a.status === 'Late').length
  const attRate = attendanceLogs.length ? Math.round((presentLogs / attendanceLogs.length) * 100) : 0
  const approvedLeaves = leaves.filter(l => l.status === 'Approved').length

  // Store breakdown
  const storeStats = {}
  employees.forEach(e => {
    const s = e.joining_place || e.joining_company_name || 'Other'
    if (!storeStats[s]) storeStats[s] = { store: s, count: 0, salary: 0 }
    storeStats[s].count += 1
    storeStats[s].salary += Number(e.salary) || 0
  })
  const storeRows = Object.values(storeStats).sort((a, b) => b.count - a.count)
  const maxStoreCount = storeRows[0]?.count || 1

  const exportReport = () => {
    const exportRows = storeRows.map(r => ({
      'Store / Location': r.store,
      'Headcount': r.count,
      'Monthly Payroll (INR)': r.salary,
    }))
    const ws = XLSX.utils.json_to_sheet(exportRows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'HR_Analytics')
    XLSX.writeFile(wb, 'hr_reports_analytics.xlsx')
    toast.success('Analytics report exported!')
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">Reports &amp; Analytics</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Live workforce retention, payroll distribution, and attendance insights</p>
        </div>
        <button
          onClick={exportReport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-[11px] rounded-full transition-colors cursor-pointer"
        >
          <Download size={12} />
          Export Report
        </button>
      </div>

      {/* 4 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          onClick={() => setActiveTab('Headcount')}
          className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-1 cursor-pointer hover:border-neutral-300 transition-all flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Retention Rate</p>
            <p className="text-xl font-semibold text-neutral-900 tabular-nums mt-0.5">{retentionRate}%</p>
            <p className="text-[10px] text-emerald-600 mt-0.5">{activeEmp} active staff</p>
          </div>
          <svg viewBox="0 0 42 42" className="w-12 h-12 shrink-0 -rotate-90">
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${retentionRate} 100`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
        </div>

        <div
          onClick={() => setActiveTab('Overview')}
          className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-2 cursor-pointer hover:border-neutral-300 transition-all"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Attendance Rate</p>
            <span className="text-[10px] font-medium text-emerald-600 tabular-nums">{attendanceLogs.length} logs</span>
          </div>
          <p className="text-xl font-semibold text-emerald-600 tabular-nums">{attRate}%</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: `${Math.max(4, attRate)}%` }} />
          </div>
        </div>

        <div
          onClick={() => setActiveTab('Headcount')}
          className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-3 cursor-pointer hover:border-neutral-300 transition-all"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Monthly Payroll</p>
            <span className="text-[10px] font-medium text-neutral-500">Base run-rate</span>
          </div>
          <p className="text-xl font-semibold text-neutral-900 tabular-nums">₹{totalPayroll.toLocaleString('en-IN')}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-neutral-900 rounded-full animate-grow-x" style={{ width: '100%' }} />
          </div>
        </div>

        <div
          onClick={() => setActiveTab('Leave')}
          className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-4 cursor-pointer hover:border-neutral-300 transition-all"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Approved Leaves</p>
            <span className="text-[10px] font-medium text-amber-600 tabular-nums">{leaves.length} total</span>
          </div>
          <p className="text-xl font-semibold text-amber-600 tabular-nums">{approvedLeaves}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-amber-400 rounded-full animate-grow-x" style={{ width: `${leaves.length ? Math.max(4, (approvedLeaves / leaves.length) * 100) : 0}%` }} />
          </div>
        </div>
      </div>

      {/* Borderless Tabs */}
      <div className="flex items-center gap-1">
        {['Overview', 'Headcount', 'Leave'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-neutral-900 text-white'
                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
            }`}
          >
            {tab === 'Overview' ? 'Overview & Charts' : tab === 'Headcount' ? 'Store Headcount' : 'Leave Analytics'}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="bg-white rounded-xl border border-neutral-200 py-14 text-center text-xs text-neutral-400">Loading analytics...</div>
      ) : activeTab === 'Overview' ? (
        <div key="overview" className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 animate-tab-enter">
          <div className="bg-white rounded-xl border border-neutral-200 p-4">
            <h3 className="text-xs font-semibold text-neutral-900 mb-3">Headcount &amp; Payroll by Store</h3>
            <div className="space-y-3">
              {storeRows.slice(0, 6).map(r => (
                <div key={r.store}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-neutral-700">{r.store}</span>
                    <span className="font-mono text-neutral-500">{r.count} staff • ₹{r.salary.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: `${Math.max(6, (r.count / maxStoreCount) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-col justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 mb-3">Workforce &amp; Leave Summary</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-neutral-600">Active vs Left Ratio</span>
                  <span className="font-mono font-semibold text-neutral-900">{activeEmp} / {totalEmp}</span>
                </div>
                <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5">
                  <div className="h-full bg-emerald-500 animate-grow-x" style={{ width: `${totalEmp ? (activeEmp / totalEmp) * 100 : 0}%` }} />
                  <div className="h-full bg-rose-500 animate-grow-x" style={{ width: `${totalEmp ? (leftEmp / totalEmp) * 100 : 0}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-neutral-100">
                <div>
                  <p className="text-[10px] uppercase text-neutral-400">Total Staff</p>
                  <p className="text-lg font-semibold text-neutral-900 tabular-nums">{totalEmp}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-neutral-400">Stores</p>
                  <p className="text-lg font-semibold text-neutral-900 tabular-nums">{storeRows.length}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-neutral-400">Leave Req.</p>
                  <p className="text-lg font-semibold text-neutral-900 tabular-nums">{leaves.length}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div key={activeTab} className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-white">
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">{activeTab === 'Headcount' ? 'Store / Location' : 'Leave Type'}</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">{activeTab === 'Headcount' ? 'Employees' : 'Requests'}</th>
                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">{activeTab === 'Headcount' ? 'Monthly Salary' : 'Approved'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {activeTab === 'Headcount' ? (
                storeRows.map(r => (
                  <tr key={r.store} className="hover:bg-neutral-50">
                    <td className="px-3 py-2 text-center font-medium text-neutral-900">{r.store}</td>
                    <td className="px-3 py-2 text-center font-mono text-neutral-700">{r.count}</td>
                    <td className="px-3 py-2 text-center font-mono font-semibold text-emerald-700">₹{r.salary.toLocaleString('en-IN')}</td>
                  </tr>
                ))
              ) : (
                Object.entries(
                  leaves.reduce((acc, l) => {
                    const t = l.leave_type || 'Other'
                    if (!acc[t]) acc[t] = { total: 0, approved: 0 }
                    acc[t].total += 1
                    if (l.status === 'Approved') acc[t].approved += 1
                    return acc
                  }, {})
                ).map(([type, stats]) => (
                  <tr key={type} className="hover:bg-neutral-50">
                    <td className="px-3 py-2 text-center font-medium text-neutral-900">{type}</td>
                    <td className="px-3 py-2 text-center font-mono text-neutral-700">{stats.total}</td>
                    <td className="px-3 py-2 text-center font-mono font-semibold text-emerald-700">{stats.approved}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

