import React, { useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { PieChart360, SegmentedBar } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

const TYPES = ['All', 'Asset', 'Liability', 'Equity', 'Revenue', 'Expense']
const TYPE_COLORS = {
  Asset: '#10b981',
  Liability: '#f43f5e',
  Equity: '#6366f1',
  Revenue: '#0ea5e9',
  Expense: '#f59e0b'
}

export default function FMSAccounts() {
  const { data, addItem } = useFMS()
  const [typeTab, setTypeTab] = useState('All')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', type: 'Asset', subType: 'Current Asset', balance: '' })

  const totals = TYPES.slice(1).map(t => ({
    key: t,
    label: t,
    value: data.accounts.filter(a => a.type === t).reduce((s, a) => s + a.balance, 0),
    color: TYPE_COLORS[t]
  }))

  const filtered = data.accounts.filter(a => {
    const matchType = typeTab === 'All' || a.type === typeTab
    const q = search.trim().toLowerCase()
    const matchSearch = !q || a.name.toLowerCase().includes(q) || a.code.includes(q) || (a.subType || '').toLowerCase().includes(q)
    return matchType && matchSearch
  })

  const handleAdd = (e) => {
    e.preventDefault()
    if (!form.code || !form.name) return toast.error('Code and account name are required')
    addItem('accounts', {
      id: `acc-${Date.now()}`,
      code: form.code,
      name: form.name,
      type: form.type,
      subType: form.subType,
      balance: Number(form.balance) || 0,
      status: 'Active'
    })
    toast.success(`Account ${form.code} added`)
    setForm({ code: '', name: '', type: 'Asset', subType: 'Current Asset', balance: '' })
    setShowModal(false)
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Chart of Accounts</h1>
          <p className="text-xs text-neutral-500 mt-0.5">{data.accounts.length} active ledger accounts across 5 account classes</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-medium rounded-full transition-colors cursor-pointer"
        >
          <Plus size={13} />
          New Account
        </button>
      </div>

      {/* Allocation Visual */}
      <div className="bg-white rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-card-1">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Balance Distribution by Class</p>
          <PieChart360
            slices={totals}
            donut
            size={148}
            centerLabel="Total"
            selectedKey={typeTab === 'All' ? null : typeTab}
            onSelect={(k) => setTypeTab(prev => prev === k ? 'All' : k)}
          />
        </div>
        <div className="lg:col-span-5 space-y-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Proportion Overview</p>
          <SegmentedBar segments={totals} />
          <div className="grid grid-cols-2 gap-3 pt-2">
            {totals.slice(0, 4).map(t => (
              <div key={t.key} onClick={() => setTypeTab(t.key)} className="cursor-pointer hover:opacity-80">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">{t.label}</p>
                <p className="text-base font-semibold tabular-nums text-neutral-900">{formatINR(t.value, true)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Borderless Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {TYPES.map(t => (
            <button
              key={t}
              onClick={() => setTypeTab(t)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                typeTab === t ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code or account..."
            className="pl-8 pr-3 py-1.5 bg-white border-0 rounded-full text-xs w-56 focus:outline-none focus:ring-0 placeholder-neutral-400"
          />
        </div>
      </div>

      {/* Open Editorial Table */}
      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Code</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Account Name</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Class</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Sub-Type</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map(acc => (
              <tr key={acc.id} className="hover:bg-neutral-50/80 transition-colors">
                <td className="px-5 py-3 font-mono text-neutral-500">{acc.code}</td>
                <td className="px-4 py-3 font-medium text-neutral-900">{acc.name}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-700">
                    <span className="w-2 h-2 rounded-full" style={{ background: TYPE_COLORS[acc.type] }} />
                    {acc.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-neutral-500">{acc.subType}</td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums text-neutral-900">{formatINR(acc.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={handleAdd} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 animate-modal-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Add Ledger Account</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 hover:text-neutral-900 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Code (e.g. 1401)" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                {TYPES.slice(1).map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Account Name" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.subType} onChange={e => setForm({ ...form, subType: e.target.value })} placeholder="Sub-type" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input type="number" value={form.balance} onChange={e => setForm({ ...form, balance: e.target.value })} placeholder="Opening Balance" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 hover:bg-neutral-100 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Save Account</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

