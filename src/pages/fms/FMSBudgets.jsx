import React, { useState } from 'react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { VerticalBarChart } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSBudgets() {
  const { data, updateItem } = useFMS()
  const [editingId, setEditingId] = useState(null)
  const [draftVal, setDraftVal] = useState('')

  const totalAlloc = data.budgets.reduce((s, b) => s + b.allocated, 0)
  const totalSpent = data.budgets.reduce((s, b) => s + b.spent, 0)

  const chartData = data.budgets.map(b => ({
    label: b.department.split(' ')[0],
    allocated: b.allocated,
    spent: b.spent
  }))

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Budgets</h1>
        <p className="text-xs text-neutral-500 mt-0.5">Budget vs Actuals variance tracking for {data.settings.fiscalYear}</p>
      </div>

      <div className="bg-white rounded-2xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center animate-card-1">
        <div className="lg:col-span-8">
          <VerticalBarChart
            data={chartData}
            height={165}
            series={[
              { key: 'allocated', label: 'Budgeted', color: '#d4d4d4' },
              { key: 'spent', label: 'Actual Spend', color: '#10b981' }
            ]}
          />
        </div>
        <div className="lg:col-span-4 lg:border-l lg:border-neutral-100 lg:pl-5 space-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Allocated</p>
            <p className="text-lg font-semibold tabular-nums">{formatINR(totalAlloc)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400">Actual Spent</p>
            <p className="text-lg font-semibold tabular-nums">{formatINR(totalSpent)}</p>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
            <span className="text-xs text-neutral-500">Overall Utilization</span>
            <span className="text-sm font-semibold tabular-nums text-emerald-600">{Math.round((totalSpent / Math.max(1, totalAlloc)) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500 animate-grow-x" style={{ width: `${Math.min(100, Math.round((totalSpent / Math.max(1, totalAlloc)) * 100))}%` }} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Department / Category</th>
              <th className="text-left px-4 py-3 font-medium text-[11px] w-48">Utilization</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Allocated</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Spent</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.budgets.map(b => {
              const pct = Math.round((b.spent / Math.max(1, b.allocated)) * 100)
              const over = b.spent > b.allocated
              return (
                <tr key={b.id} className="hover:bg-neutral-50/80">
                  <td className="px-5 py-3">
                    <p className="font-medium text-neutral-900">{b.category}</p>
                    <p className="text-[10px] text-neutral-400">{b.department}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                        <div className="h-full rounded-full animate-grow-x" style={{ width: `${Math.min(100, pct)}%`, background: over ? '#f43f5e' : pct > 90 ? '#f59e0b' : '#10b981' }} />
                      </div>
                      <span className="text-[10px] font-medium tabular-nums w-8">{pct}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {editingId === b.id ? (
                      <input
                        autoFocus
                        type="number"
                        value={draftVal}
                        onChange={e => setDraftVal(e.target.value)}
                        onBlur={() => {
                          if (Number(draftVal) > 0) {
                            updateItem('budgets', b.id, { allocated: Number(draftVal), status: b.spent > Number(draftVal) ? 'Over Budget' : 'On Track' })
                            toast.success('Budget updated')
                          }
                          setEditingId(null)
                        }}
                        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                        className="w-24 px-2 py-0.5 bg-neutral-100 rounded text-right text-xs focus:outline-none"
                      />
                    ) : (
                      <button onClick={() => { setEditingId(b.id); setDraftVal(String(b.allocated)) }} className="hover:underline cursor-pointer text-neutral-600" title="Click to edit">
                        {formatINR(b.allocated)}
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">{formatINR(b.spent)}</td>
                  <td className="px-5 py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      over ? 'bg-rose-50 text-rose-700' : pct > 90 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>{over ? 'Over Budget' : pct > 90 ? 'Near Limit' : 'On Track'}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

