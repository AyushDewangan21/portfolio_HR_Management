import React, { useState } from 'react'
import { Plus, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { Sparkline, VerticalBarChart } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSBanking() {
  const { data, addItem } = useFMS()
  const [filterBank, setFilterBank] = useState('ALL')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ bankAccountId: data.bankAccounts[0]?.id || '', description: '', category: 'Retail Sales', type: 'Credit', amount: '' })

  const filtered = data.transactions.filter(t => filterBank === 'ALL' || t.bankAccountId === filterBank)

  const inflow = data.transactions.filter(t => t.type === 'Credit').reduce((s, t) => s + t.amount, 0)
  const outflow = data.transactions.filter(t => t.type === 'Debit').reduce((s, t) => s + t.amount, 0)

  const handleAdd = (e) => {
    e.preventDefault()
    const amt = Number(form.amount) || 0
    if (!form.description || amt <= 0) return toast.error('Description and amount required')
    addItem('transactions', {
      id: `txn-${Date.now()}`,
      txnDate: new Date().toISOString().slice(0, 10),
      bankAccountId: form.bankAccountId,
      description: form.description,
      category: form.category,
      type: form.type,
      amount: amt,
      reference: `MAN-${Math.floor(10000 + Math.random() * 89999)}`,
      reconciled: false
    })
    toast.success('Transaction logged')
    setShowModal(false)
    setForm({ ...form, description: '', amount: '' })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Banking & Transactions</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Live bank balances, POS settlements & cash movement feed</p>
        </div>
        <button onClick={() => setShowModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
          <Plus size={13} /> Log Transaction
        </button>
      </div>

      {/* Bank Account Cards with Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.bankAccounts.map(b => (
          <div
            key={b.id}
            onClick={() => setFilterBank(prev => prev === b.id ? 'ALL' : b.id)}
            className={`bg-white rounded-2xl p-4 cursor-pointer transition-all ${filterBank === b.id ? 'ring-2 ring-neutral-900' : 'hover:bg-neutral-50/60'}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">{b.bankName}</p>
              <span className="text-[10px] text-emerald-600 font-medium">{b.status}</span>
            </div>
            <p className="text-xs font-medium text-neutral-700 truncate mt-0.5">{b.accountName}</p>
            <p className="text-lg font-semibold tabular-nums mt-1.5">{formatINR(b.balance, true)}</p>
            <Sparkline points={b.spark || [10, 12, 11, 14, 15]} color={b.type === 'Reserve' ? '#f59e0b' : '#10b981'} />
          </div>
        ))}
      </div>

      {/* Inflow vs Outflow Chart */}
      <div className="bg-white rounded-2xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center animate-card-2">
        <div className="lg:col-span-8">
          <VerticalBarChart
            data={data.monthlyCashflow}
            height={160}
            series={[
              { key: 'revenue', label: 'Inflow', color: '#10b981' },
              { key: 'expense', label: 'Outflow', color: '#f43f5e' }
            ]}
          />
        </div>
        <div className="lg:col-span-4 lg:border-l lg:border-neutral-100 lg:pl-5 space-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Inflows (Credits)</p>
            <p className="text-lg font-semibold text-emerald-600 tabular-nums">{formatINR(inflow)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Outflows (Debits)</p>
            <p className="text-lg font-semibold text-rose-600 tabular-nums">{formatINR(outflow)}</p>
          </div>
          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="text-neutral-500">Net Movement</span>
            <span className={`font-semibold tabular-nums ${inflow - outflow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatINR(inflow - outflow)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Date</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Description</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Category</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Reference</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Status</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map(t => (
              <tr key={t.id} className="hover:bg-neutral-50/80">
                <td className="px-5 py-3 tabular-nums text-neutral-500">{t.txnDate}</td>
                <td className="px-4 py-3 font-medium text-neutral-900 flex items-center gap-2">
                  {t.type === 'Credit' ? (
                    <span className="p-1 rounded-full bg-emerald-50 text-emerald-600"><ArrowDownLeft size={12} /></span>
                  ) : (
                    <span className="p-1 rounded-full bg-rose-50 text-rose-600"><ArrowUpRight size={12} /></span>
                  )}
                  {t.description}
                </td>
                <td className="px-4 py-3 text-neutral-600">{t.category}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-neutral-400">{t.reference}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${t.reconciled ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {t.reconciled ? 'Reconciled' : 'Pending'}
                  </span>
                </td>
                <td className={`px-5 py-3 text-right font-semibold tabular-nums ${t.type === 'Credit' ? 'text-emerald-600' : 'text-neutral-900'}`}>
                  {t.type === 'Credit' ? '+' : '-'}{formatINR(t.amount)}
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
              <h3 className="text-sm font-semibold">Log Bank Transaction</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <select value={form.bankAccountId} onChange={e => setForm({ ...form, bankAccountId: e.target.value })} className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
              {data.bankAccounts.map(b => <option key={b.id} value={b.id}>{b.bankName} — {b.accountName}</option>)}
            </select>
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none">
                <option value="Credit">Credit (Inflow)</option>
                <option value="Debit">Debit (Outflow)</option>
              </select>
              <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Amount" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

