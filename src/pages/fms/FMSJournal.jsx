import React, { useState } from 'react'
import { Plus, CheckCircle2, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { PieChart360 } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSJournal() {
  const { data, addItem, updateItem } = useFMS()
  const [statusTab, setStatusTab] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    description: '',
    reference: '',
    entryDate: new Date().toISOString().slice(0, 10),
    debitCode: '5201',
    creditCode: '1001',
    amount: ''
  })

  const filtered = data.journalEntries.filter(j => statusTab === 'All' || j.status === statusTab)

  const postedTotal = data.journalEntries.filter(j => j.status === 'Posted').reduce((s, j) => s + j.totalDebit, 0)
  const draftTotal = data.journalEntries.filter(j => j.status === 'Draft').reduce((s, j) => s + j.totalDebit, 0)

  const handleCreate = (e) => {
    e.preventDefault()
    const amt = Number(form.amount) || 0
    if (!form.description || amt <= 0) return toast.error('Enter description and positive amount')
    const dAcc = data.accounts.find(a => a.code === form.debitCode)
    const cAcc = data.accounts.find(a => a.code === form.creditCode)
    const entryNo = `JE-2026-${String(86 + data.journalEntries.length).padStart(3, '0')}`

    addItem('journalEntries', {
      id: `je-${Date.now()}`,
      entryNo,
      entryDate: form.entryDate,
      description: form.description,
      reference: form.reference || 'MANUAL',
      status: 'Draft',
      createdBy: 'Admin',
      totalDebit: amt,
      totalCredit: amt,
      lines: [
        { accountCode: form.debitCode, accountName: dAcc?.name || form.debitCode, debit: amt, credit: 0 },
        { accountCode: form.creditCode, accountName: cAcc?.name || form.creditCode, debit: 0, credit: amt }
      ]
    })
    toast.success(`Created ${entryNo} (balanced)`)
    setForm({ ...form, description: '', reference: '', amount: '' })
    setShowModal(false)
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Journal Entries</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Double-entry manual adjustments, accruals & payroll postings</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-medium rounded-full cursor-pointer"
        >
          <Plus size={13} />
          New Entry
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 animate-card-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Posting Status Volume</p>
          <PieChart360
            slices={[
              { key: 'Posted', label: 'Posted', value: postedTotal, color: '#10b981' },
              { key: 'Draft', label: 'Draft', value: draftTotal, color: '#f59e0b' },
            ]}
            size={132}
            donut
            centerLabel="Entries"
            onSelect={(k) => setStatusTab(prev => prev === k ? 'All' : k)}
          />
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-5 flex flex-col justify-center gap-4 animate-card-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Total Journal Volume</p>
              <p className="text-2xl font-semibold tabular-nums mt-0.5">{formatINR(postedTotal + draftTotal)}</p>
            </div>
            <div className="flex items-center gap-1">
              {['All', 'Posted', 'Draft'].map(t => (
                <button
                  key={t}
                  onClick={() => setStatusTab(t)}
                  className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    statusTab === t ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-neutral-500">
            All journal entries enforce balanced Debits = Credits before posting into the General Ledger.
          </p>
        </div>
      </div>

      {/* Entry Cards (Borderless open list) */}
      <div className="space-y-2.5 animate-tab-enter">
        {filtered.map(je => (
          <div key={je.id} className="bg-white rounded-2xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-neutral-900">{je.entryNo}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  je.status === 'Posted' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {je.status}
                </span>
                <span className="text-xs text-neutral-500">{je.entryDate} • Ref: {je.reference}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold tabular-nums">{formatINR(je.totalDebit)}</span>
                {je.status === 'Draft' && (
                  <button
                    onClick={() => {
                      updateItem('journalEntries', je.id, { status: 'Posted' })
                      toast.success(`${je.entryNo} posted to ledger`)
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer"
                  >
                    <CheckCircle2 size={12} /> Post
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs font-medium text-neutral-800">{je.description}</p>
            <div className="divide-y divide-neutral-100 pt-1">
              {(je.lines || []).map((l, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 text-[11px]">
                  <span className="text-neutral-600"><span className="font-mono text-neutral-400 mr-1.5">{l.accountCode}</span>{l.accountName}</span>
                  <div className="flex gap-8 tabular-nums">
                    <span className="w-24 text-right text-emerald-700">{l.debit > 0 ? `Dr ${formatINR(l.debit)}` : ''}</span>
                    <span className="w-24 text-right text-neutral-700">{l.credit > 0 ? `Cr ${formatINR(l.credit)}` : ''}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <form onSubmit={handleCreate} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 animate-modal-panel">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">New Double-Entry Journal</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 hover:text-neutral-900 cursor-pointer"><X size={16} /></button>
            </div>
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={form.entryDate} onChange={e => setForm({ ...form, entryDate: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} placeholder="Reference (e.g. UTR)" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-medium uppercase text-neutral-400">Debit Account (Dr)</label>
              <select value={form.debitCode} onChange={e => setForm({ ...form, debitCode: e.target.value })} className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                {data.accounts.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-medium uppercase text-neutral-400">Credit Account (Cr)</label>
              <select value={form.creditCode} onChange={e => setForm({ ...form, creditCode: e.target.value })} className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                {data.accounts.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
              </select>
            </div>
            <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Amount (INR)" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Save Draft</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

