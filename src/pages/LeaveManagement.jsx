import { useState, useEffect } from 'react'
import { Calendar, Check, X, Search, Plus, User, FileText, ClipboardList, Info, AlertTriangle, Filter } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useTheme } from '../context/ThemeContext'

export default function LeaveManagement() {
  const { theme } = useTheme()
  const [leaves, setLeaves] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all') // Changed to match employee management style
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [detailsLeave, setDetailsLeave] = useState(null)

  // New leave request form state
  const [formData, setFormData] = useState({
    employee_select: '',
    employee_id: '',
    name: '',
    from_date: '',
    to_date: '',
    days: 0,
    leave_type: 'Casual Leave',
    reason: ''
  })

  useEffect(() => {
    fetchLeaves()
    fetchActiveEmployees()
  }, [])

  // Auto-calculate days when from_date or to_date changes
  useEffect(() => {
    if (formData.from_date && formData.to_date) {
      const start = new Date(formData.from_date)
      const end = new Date(formData.to_date)
      const diffTime = end - start
      if (diffTime >= 0) {
        const calculatedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
        setFormData(prev => ({ ...prev, days: calculatedDays }))
      } else {
        setFormData(prev => ({ ...prev, days: 0 }))
      }
    }
  }, [formData.from_date, formData.to_date])

  const fetchLeaves = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('leaves')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setLeaves(data || [])
    } catch (error) {
      console.error('Error fetching leaves:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchActiveEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('employee_id, name_as_per_aadhar, status')
        .order('name_as_per_aadhar', { ascending: true })

      if (error) throw error
      setEmployees(data || [])
    } catch (error) {
      console.error('Error fetching employees:', error)
    }
  }

  // Update employee status function
  const updateEmployeeStatus = async (employeeId, newStatus) => {
    try {
      const { error } = await supabase
        .from('employees')
        .update({
          status: newStatus,
          updated_at: new Date()
        })
        .eq('employee_id', employeeId)

      if (error) throw error
      console.log(`Employee ${employeeId} status updated to ${newStatus}`)

      // Refresh employees list
      await fetchActiveEmployees()
    } catch (error) {
      console.error('Error updating employee status:', error)
    }
  }

  // Check if employee has any approved leaves overlapping with current date
  const checkEmployeeLeaveStatus = async (employeeId) => {
    try {
      const today = new Date().toISOString().split('T')[0]

      const { data, error } = await supabase
        .from('leaves')
        .select('*')
        .eq('employee_id', employeeId)
        .eq('status', 'Approved')
        .lte('from_date', today)
        .gte('to_date', today)

      if (error) throw error

      // If employee has an approved leave covering today, status should be Inactive
      return data && data.length > 0
    } catch (error) {
      console.error('Error checking employee leave status:', error)
      return false
    }
  }

  const handleStatusChange = async (leaveId, newStatus) => {
    try {
      // Get the leave details first
      const leaveToUpdate = leaves.find(l => l.id === leaveId)
      if (!leaveToUpdate) return

      // If approving a leave, check if employee already has other approved leaves
      if (newStatus === 'Approved') {
        // Check for overlapping approved leaves
        const { data: overlappingLeaves } = await supabase
          .from('leaves')
          .select('*')
          .eq('employee_id', leaveToUpdate.employee_id)
          .eq('status', 'Approved')
          .neq('id', leaveId)
          .or(`from_date.lte.${leaveToUpdate.to_date},to_date.gte.${leaveToUpdate.from_date}`)

        if (overlappingLeaves && overlappingLeaves.length > 0) {
          alert('Employee already has approved leaves during this period!')
          return
        }
      }

      // Update leave status
      const { error } = await supabase
        .from('leaves')
        .update({ status: newStatus })
        .eq('id', leaveId)

      if (error) throw error

      // Update employee status based on leave approval
      if (newStatus === 'Approved') {
        // Set employee to Inactive when leave is approved
        await updateEmployeeStatus(leaveToUpdate.employee_id, 'Inactive')
      } else if (newStatus === 'Rejected' || newStatus === 'Pending') {
        // Check if employee has any other approved leaves
        const { data: activeLeaves } = await supabase
          .from('leaves')
          .select('*')
          .eq('employee_id', leaveToUpdate.employee_id)
          .eq('status', 'Approved')
          .neq('id', leaveId)

        // If no other approved leaves, set status back to Active
        if (!activeLeaves || activeLeaves.length === 0) {
          await updateEmployeeStatus(leaveToUpdate.employee_id, 'Active')
        }
      }

      // Update local state
      setLeaves(prev =>
        prev.map(item => (item.id === leaveId ? { ...item, status: newStatus } : item))
      )

      alert(`Leave ${newStatus.toLowerCase()} successfully!`)
    } catch (error) {
      console.error(`Error updating leave status to ${newStatus}:`, error)
      alert(`Error updating status: ${error.message}`)
    }
  }

  // Function to check and update employee statuses based on current dates (run periodically)
  const updateAllEmployeeStatuses = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]

      // Get all employees
      const { data: allEmployees } = await supabase
        .from('employees')
        .select('employee_id, status')

      if (!allEmployees) return

      for (const emp of allEmployees) {
        const isOnLeave = await checkEmployeeLeaveStatus(emp.employee_id)
        const expectedStatus = isOnLeave ? 'Inactive' : 'Active'

        if (emp.status !== expectedStatus && emp.status !== 'Left') {
          await updateEmployeeStatus(emp.employee_id, expectedStatus)
        }
      }
    } catch (error) {
      console.error('Error updating employee statuses:', error)
    }
  }

  // Run status check every hour
  useEffect(() => {
    updateAllEmployeeStatuses()
    const interval = setInterval(updateAllEmployeeStatuses, 60 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleEmployeeChange = (e) => {
    const selectedId = e.target.value
    if (!selectedId) {
      setFormData(prev => ({
        ...prev,
        employee_select: '',
        employee_id: '',
        name: ''
      }))
      return
    }

    const emp = employees.find(item => item.employee_id === selectedId)
    if (emp) {
      setFormData(prev => ({
        ...prev,
        employee_select: selectedId,
        employee_id: emp.employee_id,
        name: emp.name_as_per_aadhar
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.employee_id || !formData.name || !formData.from_date || !formData.to_date || !formData.leave_type) {
      alert('Please fill out all required fields')
      return
    }

    if (formData.days <= 0) {
      alert('End Date must be greater than or equal to Start Date')
      return
    }

    setSaving(true)
    try {
      const leavePayload = {
        employee_id: formData.employee_id,
        name: formData.name,
        from_date: formData.from_date,
        to_date: formData.to_date,
        days: parseInt(formData.days, 10),
        leave_type: formData.leave_type,
        reason: formData.reason || '',
        status: 'Pending'
      }

      const { data, error } = await supabase
        .from('leaves')
        .insert([leavePayload])
        .select()

      if (error) throw error

      setLeaves([data[0], ...leaves])
      setShowForm(false)
      setFormData({
        employee_select: '',
        employee_id: '',
        name: '',
        from_date: '',
        to_date: '',
        days: 0,
        leave_type: 'Casual Leave',
        reason: ''
      })
      alert('Leave request submitted successfully!')
    } catch (error) {
      console.error('Error submitting leave:', error)
      alert('Error submitting leave: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  // Statistics
  const getStatusCount = (status) => {
    return leaves.filter(item => item.status === status).length
  }

  const pendingCount = getStatusCount('Pending')
  const approvedCount = getStatusCount('Approved')
  const rejectedCount = getStatusCount('Rejected')

  // Filtering
  const filteredLeaves = leaves.filter(item => {
    const matchesTab = statusFilter === 'all' || item.status === statusFilter
    const matchesSearch = searchTerm === '' ||
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.leave_type?.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesTab && matchesSearch
  })

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-700'
      case 'Rejected':
        return 'bg-red-100 text-red-700'
      case 'Pending':
        return 'bg-yellow-100 text-yellow-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Borderless Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-neutral-900">
            Leave Management
          </h1>
          <p className="text-xs mt-0.5 text-neutral-500">
            Apply, track, and manage employee leave requests. Employee status auto-updates on approval.
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer text-xs font-medium"
        >
          <Plus size={14} />
          New Leave Request
        </button>
      </div>

      {/* Editorial Leave Summary + Interactive Leave Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-neutral-200 p-4 animate-card-1 flex flex-col justify-between">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-neutral-100">
            <div onClick={() => setStatusFilter('all')} className="cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Total Requests</p>
              <p className="text-2xl font-semibold text-neutral-900 tabular-nums">{leaves.length}</p>
            </div>
            <div onClick={() => setStatusFilter('Pending')} className="cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Pending Review</p>
              <p className="text-2xl font-semibold text-amber-600 tabular-nums">{pendingCount}</p>
            </div>
            <div onClick={() => setStatusFilter('Approved')} className="cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Approved</p>
              <p className="text-2xl font-semibold text-emerald-600 tabular-nums">{approvedCount}</p>
            </div>
            <div onClick={() => setStatusFilter('Rejected')} className="cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Rejected</p>
              <p className="text-2xl font-semibold text-rose-600 tabular-nums">{rejectedCount}</p>
            </div>
          </div>
          <div className="pt-3 space-y-2">
            <div className="flex h-2 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5">
              {leaves.length > 0 && (
                <>
                  <div style={{ width: `${(approvedCount / leaves.length) * 100}%` }} className="h-full bg-emerald-500 animate-grow-x" />
                  <div style={{ width: `${(pendingCount / leaves.length) * 100}%` }} className="h-full bg-amber-400 animate-grow-x" />
                  <div style={{ width: `${(rejectedCount / leaves.length) * 100}%` }} className="h-full bg-rose-500 animate-grow-x" />
                </>
              )}
            </div>
            <div className="flex items-center gap-4 text-[10px] text-neutral-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Approved ({leaves.length ? Math.round((approvedCount / leaves.length) * 100) : 0}%)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" />Pending ({leaves.length ? Math.round((pendingCount / leaves.length) * 100) : 0}%)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Rejected ({leaves.length ? Math.round((rejectedCount / leaves.length) * 100) : 0}%)</span>
            </div>
          </div>
        </div>

        {/* Interactive Leave Type Horizontal Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-neutral-200 p-4 animate-card-2">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Leave Types Breakdown</p>
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="text-[10px] text-neutral-500 hover:text-neutral-900 cursor-pointer">
                Reset
              </button>
            )}
          </div>
          {(() => {
            const typeCounts = {};
            leaves.forEach(l => {
              const t = l.leave_type || 'Other';
              typeCounts[t] = (typeCounts[t] || 0) + 1;
            });
            const topTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
            const maxT = topTypes[0]?.[1] || 1;
            return topTypes.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">No leave data yet</p>
            ) : (
              <div className="space-y-2">
                {topTypes.map(([type, cnt]) => (
                  <div
                    key={type}
                    onClick={() => setSearchTerm(searchTerm === type ? '' : type)}
                    className="cursor-pointer group"
                  >
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className={`truncate ${searchTerm === type ? 'font-semibold text-neutral-900' : 'text-neutral-600 group-hover:text-neutral-900'}`}>{type}</span>
                      <span className="font-mono font-medium text-neutral-800 tabular-nums">{cnt}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full animate-grow-x transition-colors ${searchTerm === type ? 'bg-neutral-900' : 'bg-emerald-500 group-hover:bg-emerald-600'}`}
                        style={{ width: `${Math.max(8, (cnt / maxT) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Unique Status Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { value: 'all', label: 'All Leaves', count: leaves.length },
            { value: 'Pending', label: 'Pending', count: pendingCount },
            { value: 'Approved', label: 'Approved', count: approvedCount },
            { value: 'Rejected', label: 'Rejected', count: rejectedCount },
          ].map(tab => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.value
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] tabular-nums px-1.5 rounded-full ${
                statusFilter === tab.value ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-500'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search name, ID or leave type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border rounded-lg text-xs focus:outline-none focus:border-neutral-400 bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400"
          />
        </div>
      </div>

      {/* Main Table Section */}
      <div key={statusFilter} className="border rounded-xl overflow-hidden bg-white border-neutral-200 animate-tab-enter">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-white border-b border-neutral-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-neutral-400 text-[11px]">Employee ID</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>Employee Name</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>Leave Type</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>From Date</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>To Date</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>Days</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>Status</th>
                <th className={`text-left px-4 py-3 font-medium ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'light' ? 'divide-gray-100' : 'divide-white/5'}`}>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-gray-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : filteredLeaves.length === 0 ? (
                <tr>
                  <td colSpan="8" className={`text-center py-8 ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>
                    No leave requests found
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((leave) => (
                  <tr key={leave.id} className={`transition-colors ${theme === 'light' ? 'hover:bg-gray-50' : 'hover:bg-violet-500/10'}`}>
                    <td className={`px-4 py-3 font-mono text-xs ${theme === 'light' ? 'text-gray-900' : 'text-slate-200'}`}>{leave.employee_id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center text-xs font-bold">
                          {leave.name?.charAt(0) || '?'}
                        </div>
                        <span className={`font-medium ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>{leave.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-1 rounded text-xs ${theme === 'light' ? 'bg-gray-100 text-gray-700' : 'bg-white/10 text-slate-200'}`}>
                        {leave.leave_type}
                      </span>
                    </td>
                    <td className={`px-4 py-3 ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>{leave.from_date}</td>
                    <td className={`px-4 py-3 ${theme === 'light' ? 'text-gray-600' : 'text-slate-300'}`}>{leave.to_date}</td>
                    <td className={`px-4 py-3 font-semibold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{leave.days} {leave.days === 1 ? 'day' : 'days'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadgeClass(leave.status)}`}>
                        {leave.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button
                          onClick={() => setDetailsLeave(leave)}
                          className={`p-1 transition-colors ${theme === 'light' ? 'text-gray-600 hover:text-indigo-600' : 'text-slate-300 hover:text-violet-400'}`}
                          title="View Details"
                        >
                          <Info size={16} />
                        </button>
                        {leave.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(leave.id, 'Approved')}
                              className="p-1 text-green-500 hover:text-green-600 transition-colors"
                              title="Approve"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => handleStatusChange(leave.id, 'Rejected')}
                              className="p-1 text-red-500 hover:text-red-600 transition-colors"
                              title="Reject"
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}
                        {leave.status !== 'Pending' && (
                          <button
                            onClick={() => handleStatusChange(leave.id, 'Pending')}
                            className={`px-2 py-0.5 text-xs rounded transition-colors border ${
                              theme === 'light' ? 'text-indigo-600 hover:bg-indigo-50 border-indigo-200' : 'text-violet-400 hover:bg-violet-500/20 border-violet-500/30'
                            }`}
                            title="Reset to Pending"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Request Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-xl border bg-white border-slate-200 text-slate-900" onClick={e => e.stopPropagation()}>
            <div className={`flex justify-between items-center p-4 border-b sticky top-0 z-10 ${
              theme === 'light' ? 'bg-white border-gray-200' : 'bg-[#0f0a28] border-violet-500/20'
            }`}>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Calendar size={20} className={theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} />
                New Leave Request
              </h2>
              <button onClick={() => setShowForm(false)} className={`p-1 rounded transition-colors ${theme === 'light' ? 'hover:bg-gray-100 text-gray-500' : 'hover:bg-white/10 text-slate-300'}`}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-6 space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                    Select Employee <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="employee_select"
                    value={formData.employee_select}
                    onChange={handleEmployeeChange}
                    className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      theme === 'light' ? 'bg-white border-gray-300 text-slate-900' : 'bg-white/5 border-violet-500/30 text-white'
                    }`}
                    required
                  >
                    <option value="" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Select Employee</option>
                    {employees.filter(emp => emp.status !== 'Left').map((emp) => (
                      <option key={emp.employee_id} value={emp.employee_id} className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>
                        {emp.name_as_per_aadhar} ({emp.employee_id})
                      </option>
                    ))}
                  </select>
                  {employees.filter(emp => emp.status !== 'Left').length === 0 && (
                    <p className="text-xs text-amber-500 mt-1 flex items-center gap-1">
                      <AlertTriangle size={12} /> No active employees found.
                    </p>
                  )}
                </div>

                {formData.employee_id && (
                  <div className={`grid grid-cols-2 gap-3 p-3 rounded-xl border text-xs ${
                    theme === 'light' ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-violet-500/20'
                  }`}>
                    <div>
                      <span className={`block font-medium ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Employee Name</span>
                      <strong className={`font-semibold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{formData.name}</strong>
                    </div>
                    <div>
                      <span className={`block font-medium ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Employee ID</span>
                      <strong className={`font-semibold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{formData.employee_id}</strong>
                    </div>
                  </div>
                )}

                <div>
                  <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                    Leave Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="leave_type"
                    value={formData.leave_type}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      theme === 'light' ? 'bg-white border-gray-300 text-slate-900' : 'bg-white/5 border-violet-500/30 text-white'
                    }`}
                    required
                  >
                    <option value="Casual Leave" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Casual Leave</option>
                    <option value="Sick Leave" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Sick Leave</option>
                    <option value="Earned Leave" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Earned Leave</option>
                    <option value="Maternity Leave" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Maternity Leave</option>
                    <option value="Paternity Leave" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Paternity Leave</option>
                    <option value="Loss of Pay" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f0a28] text-white'}>Loss of Pay</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                      From Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="from_date"
                      value={formData.from_date}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                        theme === 'light' ? 'bg-white border-gray-300 text-slate-900' : 'bg-white/5 border-violet-500/30 text-white scheme-dark'
                      }`}
                      required
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                      To Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="to_date"
                      value={formData.to_date}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                        theme === 'light' ? 'bg-white border-gray-300 text-slate-900' : 'bg-white/5 border-violet-500/30 text-white scheme-dark'
                      }`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                    Total Leave Days
                  </label>
                  <input
                    type="number"
                    name="days"
                    value={formData.days}
                    className={`w-full px-3 py-2 border rounded-xl text-sm cursor-not-allowed ${
                      theme === 'light' ? 'bg-gray-50 border-gray-200 text-gray-600' : 'bg-white/5 border-violet-500/20 text-slate-300'
                    }`}
                    readOnly
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-slate-200'}`}>
                    Reason for Leave
                  </label>
                  <textarea
                    name="reason"
                    value={formData.reason}
                    onChange={handleInputChange}
                    rows="3"
                    className={`w-full px-3 py-2 border rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      theme === 'light' ? 'bg-white border-gray-300 text-slate-900' : 'bg-white/5 border-violet-500/30 text-white placeholder-slate-400'
                    }`}
                    placeholder="Provide reason for leave request..."
                  />
                </div>
              </div>

              <div className={`flex justify-end gap-3 p-4 border-t sticky bottom-0 ${
                theme === 'light' ? 'bg-gray-50 border-gray-200' : 'bg-[#0f0a28] border-violet-500/20'
              }`}>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
                    theme === 'light' ? 'text-gray-700 border-gray-300 hover:bg-gray-100' : 'text-slate-300 border-violet-500/30 hover:bg-white/5'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {saving ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details View Modal */}
      {detailsLeave && (
        <div className="fixed inset-0 bg-slate-900/25 z-50 flex items-center justify-center p-4" onClick={() => setDetailsLeave(null)}>
          <div className="max-w-md w-full max-h-[80vh] overflow-y-auto rounded-xl border bg-white border-slate-200 text-slate-900" onClick={e => e.stopPropagation()}>
            <div className={`flex justify-between items-center p-4 border-b sticky top-0 ${
              theme === 'light' ? 'bg-white border-gray-200' : 'bg-[#0f0a28] border-violet-500/20'
            }`}>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <FileText size={20} className={theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} />
                Leave Request Details
              </h2>
              <button onClick={() => setDetailsLeave(null)} className={`p-1 rounded transition-colors ${theme === 'light' ? 'hover:bg-gray-100 text-gray-500' : 'hover:bg-white/10 text-slate-300'}`}>
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Employee Name</label>
                  <p className={`font-semibold ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>{detailsLeave.name}</p>
                </div>
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Employee ID</label>
                  <p className={`font-mono font-medium ${theme === 'light' ? 'text-gray-900' : 'text-slate-200'}`}>{detailsLeave.employee_id}</p>
                </div>
              </div>

              <div className={`border-t ${theme === 'light' ? 'border-gray-100' : 'border-white/10'}`}></div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Leave Type</label>
                  <p><span className={`inline-block px-2 py-1 rounded text-xs mt-1 ${theme === 'light' ? 'bg-gray-100 text-gray-700' : 'bg-white/10 text-slate-200'}`}>{detailsLeave.leave_type}</span></p>
                </div>
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Total Duration</label>
                  <p className={`font-semibold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{detailsLeave.days} {detailsLeave.days === 1 ? 'day' : 'days'}</p>
                </div>
              </div>

              <div className={`border-t ${theme === 'light' ? 'border-gray-100' : 'border-white/10'}`}></div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Start Date</label>
                  <p className={theme === 'light' ? 'text-gray-700' : 'text-slate-200'}>{detailsLeave.from_date}</p>
                </div>
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>End Date</label>
                  <p className={theme === 'light' ? 'text-gray-700' : 'text-slate-200'}>{detailsLeave.to_date}</p>
                </div>
              </div>

              <div className={`border-t ${theme === 'light' ? 'border-gray-100' : 'border-white/10'}`}></div>

              <div>
                <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Reason</label>
                <div className={`mt-1 p-3 rounded-xl border text-sm ${
                  theme === 'light' ? 'bg-gray-50 border-gray-100 text-gray-700' : 'bg-white/5 border-violet-500/20 text-slate-200'
                }`}>
                  {detailsLeave.reason || <em className={theme === 'light' ? 'text-gray-400' : 'text-slate-500'}>No reason provided</em>}
                </div>
              </div>

              <div className={`border-t ${theme === 'light' ? 'border-gray-100' : 'border-white/10'}`}></div>

              <div className="flex justify-between items-center pt-2">
                <div>
                  <label className={`text-xs ${theme === 'light' ? 'text-gray-500' : 'text-slate-400'}`}>Status</label>
                  <p className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadgeClass(detailsLeave.status)} mt-1`}>
                    {detailsLeave.status}
                  </p>
                </div>
                {detailsLeave.status === 'Pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        handleStatusChange(detailsLeave.id, 'Approved')
                        setDetailsLeave(null)
                      }}
                      className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        handleStatusChange(detailsLeave.id, 'Rejected')
                        setDetailsLeave(null)
                      }}
                      className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}