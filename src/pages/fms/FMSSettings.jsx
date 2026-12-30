import React, { useState } from 'react'
import { RefreshCw, Save, Plus, X } from 'lucide-react'
import { useFMS } from '../../lib/fmsStore'
import toast from 'react-hot-toast'

export default function FMSSettings() {
  const { data, updateSettings, addItem, resetFMS } = useFMS()
  const [company, setCompany] = useState(data.settings.companyName)
  const [gstin, setGstin] = useState(data.settings.gstin)
  const [fiscalYear, setFiscalYear] = useState(data.settings.fiscalYear)
  const [showModal, setShowModal] = useState(false)
  const [userForm, setUserForm] = useState({ name: '', email: '', role: 'Accountant', accessLevel: 'Read & Write' })

  const saveSettings = (e) => {
    e.preventDefault()
    updateSettings({ companyName: company, gstin, fiscalYear })
    toast.success('FMS settings saved')
  }

  const addUser = (e) => {
    e.preventDefault()
    if (!userForm.name || !userForm.email) return toast.error('Name and email required')
    addItem('fmsUsers', {
      id: `usr-${Date.now()}`,
      ...userForm,
      department: 'Finance',
      status: 'Active',
      lastActive: 'Just added'
    })
    toast.success('FMS user added')
    setShowModal(false)
    setUserForm({ name: '', email: '', role: 'Accountant', accessLevel: 'Read & Write' })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Users & Settings</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Company accounting configuration, access control & seed management</p>
        </div>
        <button
          onClick={() => { resetFMS(); toast.success('FMS database re-seeded from seedFMS()') }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-200/60 rounded-full cursor-pointer"
        >
          <RefreshCw size={12} /> Re-run seedFMS
        </button>
      </div>

      <form onSubmit={saveSettings} className="bg-white rounded-2xl p-5 space-y-4 animate-card-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Organization & Fiscal Setup</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[11px] text-neutral-500">Legal Entity Name</label>
            <input value={company} onChange={e => setCompany(e.target.value)} className="mt-1 w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
          </div>
          <div>
            <label className="text-[11px] text-neutral-500">GSTIN</label>
            <input value={gstin} onChange={e => setGstin(e.target.value)} className="mt-1 w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs font-mono focus:outline-none" />
          </div>
          <div>
            <label className="text-[11px] text-neutral-500">Fiscal Year</label>
            <select value={fiscalYear} onChange={e => setFiscalYear(e.target.value)} className="mt-1 w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
              <option>FY 2025-26</option>
              <option>FY 2026-27</option>
              <option>FY 2027-28</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
            <Save size={12} /> Save Changes
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl p-5 space-y-3 animate-card-2">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">FMS Users & Roles</p>
          <button onClick={() => setShowModal(true)} className="inline-flex items-center gap-1 px-3 py-1 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
            <Plus size={12} /> Add User
          </button>
        </div>
        <div className="divide-y divide-neutral-100">
          {data.fmsUsers.map(u => (
            <div key={u.id} className="flex flex-wrap items-center justify-between py-3 gap-2 text-xs">
              <div>
                <p className="font-medium text-neutral-900">{u.name}</p>
                <p className="text-[10px] text-neutral-400">{u.email} • {u.department}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 text-[10px] font-medium">{u.role}</span>
                <span className="text-[11px] text-neutral-500">{u.accessLevel}</span>
                <span className="text-[10px] text-emerald-600 font-medium">{u.lastActive}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={addUser} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 animate-modal-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Add FMS User</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <input value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} placeholder="Full Name" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <input value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email Address" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })} placeholder="Role" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <select value={userForm.accessLevel} onChange={e => setUserForm({ ...userForm, accessLevel: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                <option>Full Access</option>
                <option>Read & Write</option>
                <option>Read Only</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Add User</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

