import React from 'react'
import { CheckCircle2, Sparkles } from 'lucide-react'
import { useFMS, formatINR, updateFMS } from '../../lib/fmsStore'
import { PieChart360 } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSReconciliation() {
  const { data, updateItem } = useFMS()
  const matched = data.transactions.filter(t => t.reconciled)
  const unmatched = data.transactions.filter(t => !t.reconciled)
  const pct = data.transactions.length ? Math.round((matched.length / data.transactions.length) * 100) : 100

  const autoMatchAll = () => {
    updateFMS(prev => ({
      ...prev,
      transactions: prev.transactions.map(t => ({ ...t, reconciled: true }))
    }))
    toast.success('All bank statement lines matched & reconciled')
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Bank Reconciliation</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Match bank statement feeds against book entries</p>
        </div>
        {unmatched.length > 0 && (
          <button onClick={autoMatchAll} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
            <Sparkles size={13} /> Auto-Match All ({unmatched.length})
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-card-1">
        <div className="lg:col-span-6">
          <PieChart360
            slices={[
              { key: 'Matched', label: 'Matched', value: matched.reduce((s, t) => s + t.amount, 0), color: '#10b981' },
              { key: 'Unmatched', label: 'Unmatched', value: unmatched.reduce((s, t) => s + t.amount, 0), color: '#f59e0b' }
            ]}
            donut
            size={146}
            centerLabel="Reconciled"
            centerValue={`${pct}%`}
          />
        </div>
        <div className="lg:col-span-6 grid grid-cols-3 gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Progress</p>
            <p className="text-2xl font-semibold tabular-nums text-emerald-600">{pct}%</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Matched</p>
            <p className="text-2xl font-semibold tabular-nums">{matched.length}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Pending</p>
            <p className="text-2xl font-semibold tabular-nums text-amber-600">{unmatched.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Date</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Statement Description</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Reference</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Amount</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Match</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.transactions.map(t => (
              <tr key={t.id} className="hover:bg-neutral-50/80">
                <td className="px-5 py-3 tabular-nums text-neutral-500">{t.txnDate}</td>
                <td className="px-4 py-3 font-medium text-neutral-900">{t.description}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-neutral-400">{t.reference}</td>
                <td className={`px-4 py-3 text-right font-semibold tabular-nums ${t.type === 'Credit' ? 'text-emerald-600' : 'text-neutral-900'}`}>
                  {t.type === 'Credit' ? '+' : '-'}{formatINR(t.amount)}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => {
                      updateItem('transactions', t.id, { reconciled: !t.reconciled })
                      toast.success(t.reconciled ? 'Unmatched transaction' : 'Transaction matched')
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                      t.reconciled ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-900 text-white'
                    }`}
                  >
                    <CheckCircle2 size={12} /> {t.reconciled ? 'Matched' : 'Match'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

