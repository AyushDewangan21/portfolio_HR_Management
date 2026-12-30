import React, { useState } from 'react'
import { Plus, Search, CheckCircle2, Download, X } from 'lucide-react'
import { useFMS, formatINR, exportCSV } from '../../lib/fmsStore'
import { PieChart360, SegmentedBar } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

const STATUS_BADGE = {
  Paid: 'bg-emerald-50 text-emerald-700',
  Sent: 'bg-sky-50 text-sky-700',
  Overdue: 'bg-rose-50 text-rose-700',
  Draft: 'bg-neutral-100 text-neutral-600'
}

export default function FMSInvoices() {
  const { data, addItem, updateItem } = useFMS()
  const [statusTab, setStatusTab] = useState('All')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    customerId: data.customers[0]?.id || '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    amount: '',
    desc: 'Wholesale Beverage Supply'
  })

  const sumBy = (st) => data.invoices.filter(i => i.status === st).reduce((s, i) => s + i.totalAmount, 0)
  const slices = [
    { key: 'Paid', label: 'Paid', value: sumBy('Paid'), color: '#10b981' },
    { key: 'Sent', label: 'Sent', value: sumBy('Sent'), color: '#0ea5e9' },
    { key: 'Overdue', label: 'Overdue', value: sumBy('Overdue'), color: '#f43f5e' },
    { key: 'Draft', label: 'Draft', value: sumBy('Draft'), color: '#a3a3a3' },
  ]

  const filtered = data.invoices.filter(inv => {
    const mStatus = statusTab === 'All' || inv.status === statusTab
    const q = search.trim().toLowerCase()
    const mSearch = !q || inv.invoiceNo.toLowerCase().includes(q) || inv.customerName.toLowerCase().includes(q)
    return mStatus && mSearch
  })

  const handleCreate = (e) => {
    e.preventDefault()
    const amt = Number(form.amount) || 0
    if (amt <= 0) return toast.error('Enter a valid amount')
    const cust = data.customers.find(c => c.id === form.customerId)
    const tax = Math.round(amt * 0.18)
    const invNo = `INV-2026-${String(111 + data.invoices.length)}`
    addItem('invoices', {
      id: `inv-${Date.now()}`,
      invoiceNo: invNo,
      customerId: form.customerId,
      customerName: cust?.name || 'Customer',
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      amount: amt,
      taxAmount: tax,
      totalAmount: amt + tax,
      status: 'Sent',
      items: [{ desc: form.desc, qty: 1, rate: amt }]
    })
    toast.success(`Invoice ${invNo} created`)
    setForm({ ...form, amount: '' })
    setShowModal(false)
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Invoices</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Issue GST invoices, track payments & follow up on overdue accounts</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportCSV('fms_invoices.csv', data.invoices)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-200/60 rounded-full cursor-pointer"
          >
            <Download size={13} /> Export
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-medium rounded-full cursor-pointer"
          >
            <Plus size={13} /> New Invoice
          </button>
        </div>
      </div>

      {/* 360° Pie + Status Bar */}
      <div className="bg-white rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-card-1">
        <div className="lg:col-span-6">
          <PieChart360
            slices={slices}
            size={146}
            selectedKey={statusTab === 'All' ? null : statusTab}
            onSelect={(k) => setStatusTab(prev => prev === k ? 'All' : k)}
          />
        </div>
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">Paid</p>
              <p className="text-lg font-semibold tabular-nums text-emerald-600">{formatINR(sumBy('Paid'), true)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">Awaiting</p>
              <p className="text-lg font-semibold tabular-nums text-sky-600">{formatINR(sumBy('Sent'), true)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">Overdue</p>
              <p className="text-lg font-semibold tabular-nums text-rose-600">{formatINR(sumBy('Overdue'), true)}</p>
            </div>
          </div>
          <SegmentedBar segments={slices} />
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {['All', 'Paid', 'Sent', 'Overdue', 'Draft'].map(t => (
            <button
              key={t}
              onClick={() => setStatusTab(t)}
              className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                statusTab === t ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-200/60'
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
            placeholder="Search invoice or client..."
            className="pl-8 pr-3 py-1.5 bg-white border-0 rounded-full text-xs w-56 focus:outline-none placeholder-neutral-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Invoice #</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Customer</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Issue Date</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Due Date</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Status</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Total (incl. GST)</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map(inv => (
              <tr key={inv.id} className="hover:bg-neutral-50/80 transition-colors">
                <td className="px-5 py-3 font-mono font-medium text-neutral-900">{inv.invoiceNo}</td>
                <td className="px-4 py-3 font-medium text-neutral-800">{inv.customerName}</td>
                <td className="px-4 py-3 tabular-nums text-neutral-500">{inv.issueDate}</td>
                <td className="px-4 py-3 tabular-nums text-neutral-500">{inv.dueDate}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${STATUS_BADGE[inv.status]}`}>{inv.status}</span>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(inv.totalAmount)}</td>
                <td className="px-5 py-3 text-right">
                  {inv.status !== 'Paid' ? (
                    <button
                      onClick={() => {
                        updateItem('invoices', inv.id, { status: 'Paid' })
                        toast.success(`${inv.invoiceNo} marked as Paid`)
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-full cursor-pointer"
                    >
                      <CheckCircle2 size={12} /> Mark Paid
                    </button>
                  ) : (
                    <span className="text-[11px] text-neutral-400">Settled</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={handleCreate} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 animate-modal-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Create GST Invoice</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <select value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })} className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
              {data.customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} placeholder="Line item description" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={form.issueDate} onChange={e => setForm({ ...form, issueDate: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Base Amount (18% GST added automatically)" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Issue Invoice</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

