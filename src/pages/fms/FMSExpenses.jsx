import React, { useState } from 'react'
import { Plus, Check, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { PieChart360, VerticalBarChart } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

const CAT_COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#f43f5e', '#8b5cf6']

export default function FMSExpenses() {
  const { data, addItem, updateItem } = useFMS()
  const [statusTab, setStatusTab] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    vendorName: '', category: 'Utilities', store: 'WAGHOLI', description: '', amount: '', paymentMode: 'Bank Transfer'
  })

  const byCat = Object.entries(
    data.expenses.reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + e.amount; return acc }, {})
  ).map(([k, v], i) => ({ key: k, label: k, value: v, color: CAT_COLORS[i % CAT_COLORS.length] }))

  const byStore = Object.entries(
    data.expenses.reduce((acc, e) => { acc[e.store || 'Office'] = (acc[e.store || 'Office'] || 0) + e.amount; return acc }, {})
  ).map(([label, amount]) => ({ label: label.slice(0, 10), amount }))

  const filtered = data.expenses.filter(e => statusTab === 'All' || e.status === statusTab)

  const handleAdd = (e) => {
    e.preventDefault()
    const amt = Number(form.amount) || 0
    if (!form.vendorName || amt <= 0) return toast.error('Vendor and valid amount required')
    addItem('expenses', {
      id: `exp-${Date.now()}`,
      expenseNo: `EXP-2026-${String(49 + data.expenses.length).padStart(3, '0')}`,
      expenseDate: new Date().toISOString().slice(0, 10),
      vendorName: form.vendorName,
      category: form.category,
      store: form.store,
      description: form.description || 'Operating expense',
      amount: amt,
      taxAmount: Math.round(amt * 0.18),
      paymentMode: form.paymentMode,
      status: 'Pending'
    })
    toast.success('Expense submitted for approval')
    setShowModal(false)
    setForm({ ...form, vendorName: '', description: '', amount: '' })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Expenses</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Track store operating costs, approvals & reimbursements</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer"
        >
          <Plus size={13} /> Record Expense
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 animate-card-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Spend by Category (360° Donut)</p>
          <PieChart360 slices={byCat} donut size={146} centerLabel="Total Spend" />
        </div>
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 animate-card-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Spend by Store / Location</p>
          <VerticalBarChart data={byStore} height={180} series={[{ key: 'amount', label: 'Expense', color: '#f59e0b' }]} />
        </div>
      </div>

      <div className="flex items-center gap-1">
        {['All', 'Pending', 'Approved', 'Paid', 'Rejected'].map(t => (
          <button
            key={t}
            onClick={() => setStatusTab(t)}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
              statusTab === t ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-200/60'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Expense #</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Vendor / Description</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Category</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Store</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Status</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Amount</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map(exp => (
              <tr key={exp.id} className="hover:bg-neutral-50/80 transition-colors">
                <td className="px-5 py-3 font-mono text-neutral-500">{exp.expenseNo}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-neutral-900">{exp.vendorName}</p>
                  <p className="text-[10px] text-neutral-400">{exp.description}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{exp.category}</td>
                <td className="px-4 py-3 text-neutral-600">{exp.store}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    exp.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' :
                    exp.status === 'Approved' ? 'bg-sky-50 text-sky-700' :
                    exp.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}>{exp.status}</span>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(exp.amount)}</td>
                <td className="px-5 py-3 text-right">
                  {exp.status === 'Pending' ? (
                    <div className="inline-flex gap-1">
                      <button
                        onClick={() => { updateItem('expenses', exp.id, { status: 'Approved' }); toast.success('Expense approved') }}
                        className="p-1.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        title="Approve"
                      ><Check size={12} /></button>
                      <button
                        onClick={() => { updateItem('expenses', exp.id, { status: 'Rejected' }); toast.success('Expense rejected') }}
                        className="p-1.5 rounded-full bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                        title="Reject"
                      ><X size={12} /></button>
                    </div>
                  ) : <span className="text-[11px] text-neutral-400">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={handleAdd} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 animate-modal-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Record Expense</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <input value={form.vendorName} onChange={e => setForm({ ...form, vendorName: e.target.value })} placeholder="Vendor / Payee" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                {['Inventory', 'Rent & Lease', 'Logistics', 'Utilities', 'Marketing', 'Software', 'Salaries'].map(c => <option key={c}>{c}</option>)}
              </select>
              <input value={form.store} onChange={e => setForm({ ...form, store: e.target.value })} placeholder="Store" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Amount (INR)" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Submit</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

