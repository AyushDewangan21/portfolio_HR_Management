import { useState, useEffect } from 'react'
import { ShieldCheck, Users, Plus, Search, Check, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const MODULES = ['Dashboard', 'Employees', 'Attendance', 'Roster', 'Payroll', 'Admin Advance', 'Reports']

const INITIAL_ROLES = [
  {
    id: 'admin',
    name: 'HR Manager (Admin)',
    description: 'Full administrative access across all modules and approvals',
    permissions: { Dashboard: true, Employees: true, Attendance: true, Roster: true, Payroll: true, 'Admin Advance': true, Reports: true },
  },
  {
    id: 'manager',
    name: 'Store Manager',
    description: 'Manage daily attendance, shift rosters, and leave approvals',
    permissions: { Dashboard: true, Employees: true, Attendance: true, Roster: true, Payroll: false, 'Admin Advance': false, Reports: true },
  },
  {
    id: 'user',
    name: 'Employee (User)',
    description: 'View personal attendance, leave status, and notifications',
    permissions: { Dashboard: true, Employees: false, Attendance: true, Roster: true, Payroll: false, 'Admin Advance': false, Reports: false },
  },
]

export default function RolesPermissions() {
  const [roles, setRoles] = useState(() => {
    try {
      const saved = localStorage.getItem('hr_roles_matrix')
      return saved ? JSON.parse(saved) : INITIAL_ROLES
    } catch {
      return INITIAL_ROLES
    }
  })
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [activeTab, setActiveTab] = useState('Matrix') // 'Matrix' | 'Users'
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddRoleModal, setShowAddRoleModal] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [newRoleDesc, setNewRoleDesc] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true)
      const { data, error } = await supabase.from('users').select('id, name, email, role').order('name', { ascending: true })
      if (!error && data) setUsers(data)
    } catch (err) {
      console.error('Error fetching users:', err)
    } finally {
      setLoadingUsers(false)
    }
  }

  const togglePermission = (roleId, mod) => {
    const updated = roles.map(r => {
      if (r.id !== roleId) return r
      return {
        ...r,
        permissions: { ...r.permissions, [mod]: !r.permissions[mod] },
      }
    })
    setRoles(updated)
    try {
      localStorage.setItem('hr_roles_matrix', JSON.stringify(updated))
    } catch {
      // ignore
    }
    toast.success('Permission updated')
  }

  const handleRoleChange = async (userId, newRole) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u))
    try {
      const { error } = await supabase.from('users').update({ role: newRole }).eq('id', userId)
      if (error) throw error
      toast.success('User role updated')
    } catch {
      toast.error('Could not update role in database')
    }
  }

  const handleAddRole = (e) => {
    e.preventDefault()
    if (!newRoleName.trim()) return
    const created = {
      id: `role-${Date.now()}`,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || 'Custom role',
      permissions: { Dashboard: true, Employees: false, Attendance: true, Roster: false, Payroll: false, 'Admin Advance': false, Reports: false },
    }
    const updated = [...roles, created]
    setRoles(updated)
    try {
      localStorage.setItem('hr_roles_matrix', JSON.stringify(updated))
    } catch {
      // ignore
    }
    toast.success('Role created!')
    setNewRoleName('')
    setNewRoleDesc('')
    setShowAddRoleModal(false)
  }

  const adminCount = users.filter(u => u.role === 'admin').length
  const totalPerms = roles.reduce((sum, r) => sum + Object.values(r.permissions).filter(Boolean).length, 0)
  const maxPossiblePerms = Math.max(1, roles.length * MODULES.length)
  const coveragePct = Math.round((totalPerms / maxPossiblePerms) * 100)

  const filteredUsers = users.filter(u => {
    const q = searchTerm.toLowerCase().trim()
    return !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q) || (u.role || '').toLowerCase().includes(q)
  })

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">Roles &amp; Permissions</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Configure role-based module access and manage system user roles</p>
        </div>
        <button
          onClick={() => setShowAddRoleModal(true)}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-[11px] rounded-full transition-colors cursor-pointer"
        >
          <Plus size={12} />
          New Role
        </button>
      </div>

      {/* 4 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          onClick={() => setActiveTab('Matrix')}
          className={`bg-white rounded-xl border p-3.5 animate-card-1 cursor-pointer transition-all flex items-center justify-between gap-3 ${
            activeTab === 'Matrix' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">System Roles</p>
            <p className="text-xl font-semibold text-neutral-900 tabular-nums mt-0.5">{roles.length}</p>
            <p className="text-[10px] text-emerald-600 mt-0.5">{coveragePct}% permission coverage</p>
          </div>
          <svg viewBox="0 0 42 42" className="w-12 h-12 shrink-0 -rotate-90">
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${coveragePct} 100`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
        </div>

        <div
          onClick={() => setActiveTab('Users')}
          className={`bg-white rounded-xl border p-3.5 animate-card-2 cursor-pointer transition-all ${
            activeTab === 'Users' ? 'border-neutral-900' : 'border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Total Users</p>
            <span className="text-[10px] font-medium text-emerald-600">Active</span>
          </div>
          <p className="text-xl font-semibold text-neutral-900 tabular-nums">{users.length}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: '100%' }} />
          </div>
        </div>

        <div
          onClick={() => setActiveTab('Users')}
          className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-3 cursor-pointer hover:border-neutral-300 transition-all"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Admins</p>
            <span className="text-[10px] font-medium text-rose-600 tabular-nums">{users.length ? Math.round((adminCount / users.length) * 100) : 0}%</span>
          </div>
          <p className="text-xl font-semibold text-rose-600 tabular-nums">{adminCount}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-rose-500 rounded-full animate-grow-x" style={{ width: `${users.length ? Math.max(8, (adminCount / users.length) * 100) : 0}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Protected Modules</p>
            <span className="text-[10px] font-medium text-neutral-500">{MODULES.length} total</span>
          </div>
          <p className="text-xl font-semibold text-neutral-900 tabular-nums">{MODULES.length}</p>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
            <div className="h-full bg-neutral-900 rounded-full animate-grow-x" style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* Borderless Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { key: 'Matrix', label: 'Permission Matrix' },
            { key: 'Users', label: `Assigned Users (${users.length})` },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'Users' && (
          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search user name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border-0 bg-white rounded-lg focus:outline-none focus:ring-0 text-xs text-neutral-900 placeholder-neutral-400"
            />
          </div>
        )}
      </div>

      {/* Content */}
      {activeTab === 'Matrix' ? (
        <div key="matrix" className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-white">
                  <th className="text-left px-4 py-2.5 font-medium text-neutral-400 text-[11px] min-w-[180px]">Role</th>
                  {MODULES.map(mod => (
                    <th key={mod} className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">{mod}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {roles.map(role => (
                  <tr key={role.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900">{role.name}</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">{role.description}</p>
                    </td>
                    {MODULES.map(mod => {
                      const allowed = !!role.permissions[mod]
                      return (
                        <td key={mod} className="px-3 py-3 text-center">
                          <button
                            onClick={() => togglePermission(role.id, mod)}
                            className={`w-6 h-6 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer ${
                              allowed
                                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                                : 'bg-neutral-100 text-neutral-400 hover:bg-neutral-200'
                            }`}
                            title={`${allowed ? 'Revoke' : 'Grant'} ${mod} access`}
                          >
                            {allowed ? <Check size={13} /> : <X size={12} />}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div key="users" className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-white">
                  <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Name</th>
                  <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Email</th>
                  <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Assigned Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {loadingUsers ? (
                  <tr><td colSpan="3" className="py-10 text-center text-neutral-400">Loading users...</td></tr>
                ) : filteredUsers.length === 0 ? (
                  <tr><td colSpan="3" className="py-10 text-center text-neutral-400">No users found</td></tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-3 py-2.5 text-center font-semibold text-neutral-900">{u.name}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-[11px] text-neutral-600">{u.email}</td>
                      <td className="px-3 py-2.5 text-center">
                        <select
                          value={u.role || 'user'}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2.5 py-1 text-xs border border-neutral-200 rounded-md bg-white text-neutral-800 cursor-pointer"
                        >
                          <option value="user">Employee (User)</option>
                          <option value="manager">Store Manager</option>
                          <option value="admin">HR Manager (Admin)</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4 animate-modal-backdrop" onClick={() => setShowAddRoleModal(false)}>
          <div className="bg-white max-w-md w-full rounded-xl border border-neutral-200 overflow-hidden animate-modal-panel" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
                <ShieldCheck size={15} className="text-neutral-500" />
                Create Custom Role
              </h3>
              <button onClick={() => setShowAddRoleModal(false)} className="p-1 text-neutral-400 hover:text-neutral-900 rounded-md cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddRole} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Role Name *</label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Payroll Officer"
                  className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Brief summary of responsibilities..."
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100">
                <button type="button" onClick={() => setShowAddRoleModal(false)} className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg cursor-pointer">
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

