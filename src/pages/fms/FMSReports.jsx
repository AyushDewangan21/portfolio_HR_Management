import React, { useState } from 'react'
import { Download, CheckCircle2, AlertCircle } from 'lucide-react'
import { useFMS, formatINR, exportCSV } from '../../lib/fmsStore'
import { VerticalBarChart, SegmentedBar } from '../../components/fms/FMSCharts'

export default function FMSReports() {
  const { data } = useFMS()
  const [tab, setTab] = useState('pnl')

  const revenues = data.accounts.filter(a => a.type === 'Revenue')
  const expenses = data.accounts.filter(a => a.type === 'Expense')
  const assets = data.accounts.filter(a => a.type === 'Asset')
  const liabilities = data.accounts.filter(a => a.type === 'Liability')
  const equity = data.accounts.filter(a => a.type === 'Equity')

  const sum = (list) => list.reduce((s, a) => s + a.balance, 0)
  const netProfit = sum(revenues) - sum(expenses)
  const tbDebit = sum(assets) + sum(expenses)
  const tbCredit = sum(liabilities) + sum(equity) + sum(revenues)
  const tbDiff = tbDebit - tbCredit
  const isBalanced = Math.abs(tbDiff) < 0.01

  const handleExport = () => {
    const rows = tab === 'pnl'
      ? [...revenues, ...expenses].map(a => ({ Code: a.code, Account: a.name, Type: a.type, Amount: a.balance }))
      : tab === 'bs'
      ? [...assets, ...liabilities, ...equity].map(a => ({ Code: a.code, Account: a.name, Type: a.type, Balance: a.balance }))
      : data.accounts.map(a => ({ Code: a.code, Account: a.name, Class: a.type, Balance: a.balance }))
    exportCSV(`fms_${tab}_report.csv`, rows)
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Financial Reports</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Live Profit & Loss, Balance Sheet & Trial Balance statements</p>
        </div>
        <button onClick={handleExport} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
          <Download size={13} /> Export CSV
        </button>
      </div>

      <div className="flex items-center gap-1">
        {[
          { key: 'pnl', label: 'Profit & Loss' },
          { key: 'bs', label: 'Balance Sheet' },
          { key: 'tb', label: 'Trial Balance' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              tab === t.key ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-200/60'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pnl' && (
        <div className="space-y-5 animate-tab-enter">
          <div className="bg-white rounded-2xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Revenue</p>
                  <p className="text-lg font-semibold text-emerald-600 tabular-nums">{formatINR(sum(revenues), true)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Expenses</p>
                  <p className="text-lg font-semibold text-rose-600 tabular-nums">{formatINR(sum(expenses), true)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Net Profit</p>
                  <p className="text-lg font-semibold text-neutral-900 tabular-nums">{formatINR(netProfit, true)}</p>
                </div>
              </div>
              <VerticalBarChart
                data={data.monthlyCashflow}
                height={155}
                series={[
                  { key: 'revenue', label: 'Revenue', color: '#10b981' },
                  { key: 'expense', label: 'Expense', color: '#f43f5e' }
                ]}
              />
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-neutral-100 lg:pl-5 space-y-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Margin & Composition</p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-neutral-900 tabular-nums">
                  {sum(revenues) ? Math.round((netProfit / sum(revenues)) * 100) : 0}%
                </span>
                <span className="text-xs text-emerald-600 font-medium">Net profit margin</span>
              </div>
              <SegmentedBar segments={[
                { label: 'Expenses', value: sum(expenses), color: '#f43f5e' },
                { label: 'Net Profit', value: Math.max(0, netProfit), color: '#10b981' },
              ]} />
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div>
                  <p className="text-[10px] text-neutral-400">Gross Revenue</p>
                  <p className="font-semibold tabular-nums">{formatINR(sum(revenues))}</p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-400">Total Costs</p>
                  <p className="font-semibold tabular-nums">{formatINR(sum(expenses))}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 divide-y divide-neutral-100">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 pb-2">Revenue Accounts</p>
            {revenues.map(a => (
              <div key={a.id} className="flex justify-between py-2.5 text-xs">
                <span className="text-neutral-700"><span className="font-mono text-neutral-400 mr-2">{a.code}</span>{a.name}</span>
                <span className="font-semibold tabular-nums text-emerald-700">{formatINR(a.balance)}</span>
              </div>
            ))}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 pt-4 pb-2">Expense Accounts</p>
            {expenses.map(a => (
              <div key={a.id} className="flex justify-between py-2.5 text-xs">
                <span className="text-neutral-700"><span className="font-mono text-neutral-400 mr-2">{a.code}</span>{a.name}</span>
                <span className="font-semibold tabular-nums text-neutral-900">{formatINR(a.balance)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bs' && (
        <div className="space-y-5 animate-tab-enter">
          <div className="bg-white rounded-2xl p-5 space-y-3">
            <div className="grid grid-cols-3 gap-4">
              <div><p className="text-[10px] uppercase text-neutral-400">Assets</p><p className="text-xl font-semibold tabular-nums">{formatINR(sum(assets), true)}</p></div>
              <div><p className="text-[10px] uppercase text-neutral-400">Liabilities</p><p className="text-xl font-semibold tabular-nums">{formatINR(sum(liabilities), true)}</p></div>
              <div><p className="text-[10px] uppercase text-neutral-400">Equity</p><p className="text-xl font-semibold tabular-nums">{formatINR(sum(equity), true)}</p></div>
            </div>
            <SegmentedBar segments={[
              { label: 'Assets', value: sum(assets), color: '#10b981' },
              { label: 'Liabilities', value: sum(liabilities), color: '#f43f5e' },
              { label: 'Equity', value: sum(equity), color: '#6366f1' },
            ]} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-5 divide-y divide-neutral-100">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 pb-2">Assets</p>
              {assets.map(a => (
                <div key={a.id} className="flex justify-between py-2 text-xs">
                  <span>{a.name}</span><span className="font-semibold tabular-nums">{formatINR(a.balance)}</span>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl p-5 divide-y divide-neutral-100">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 pb-2">Liabilities & Equity</p>
              {[...liabilities, ...equity].map(a => (
                <div key={a.id} className="flex justify-between py-2 text-xs">
                  <span>{a.name}</span><span className="font-semibold tabular-nums">{formatINR(a.balance)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'tb' && (
        <div className="space-y-4 animate-tab-enter">
          {/* Trial Balance Summary Card */}
          <div className="bg-white rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 flex-1 min-w-[260px]">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Debits</p>
                  <p className="text-lg font-semibold tabular-nums text-emerald-600">{formatINR(tbDebit)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Credits</p>
                  <p className="text-lg font-semibold tabular-nums text-neutral-900">{formatINR(tbCredit)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400">Difference</p>
                  <p className={`text-lg font-semibold tabular-nums ${isBalanced ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {formatINR(Math.abs(tbDiff))}
                  </p>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isBalanced ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}>
                {isBalanced ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                {isBalanced ? 'Balanced' : 'Unbalanced'}
              </span>
            </div>
            <SegmentedBar segments={[
              { label: 'Debits', value: tbDebit, color: '#10b981' },
              { label: 'Credits', value: tbCredit, color: '#171717' },
            ]} />
          </div>

          <div className="bg-white rounded-2xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-neutral-100 text-neutral-400">
                  <th className="text-left px-5 py-3 font-medium text-[11px]">Code</th>
                  <th className="text-left px-4 py-3 font-medium text-[11px]">Account</th>
                  <th className="text-left px-4 py-3 font-medium text-[11px]">Class</th>
                  <th className="text-right px-4 py-3 font-medium text-[11px]">Debit</th>
                  <th className="text-right px-5 py-3 font-medium text-[11px]">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.accounts.map(a => {
                  const isDebit = a.type === 'Asset' || a.type === 'Expense'
                  return (
                    <tr key={a.id} className="hover:bg-neutral-50/80">
                      <td className="px-5 py-2.5 font-mono text-neutral-500">{a.code}</td>
                      <td className="px-4 py-2.5 font-medium text-neutral-900">{a.name}</td>
                      <td className="px-4 py-2.5 text-neutral-500">{a.type}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{isDebit ? formatINR(a.balance) : '-'}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums">{!isDebit ? formatINR(a.balance) : '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-neutral-200 bg-neutral-50/70">
                  <td colSpan={3} className="px-5 py-3 font-semibold text-neutral-900">
                    <div className="flex items-center gap-2.5">
                      <span>Total Trial Balance</span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isBalanced ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {isBalanced ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                        {isBalanced ? 'Balanced' : `Diff: ${formatINR(Math.abs(tbDiff))}`}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">{formatINR(tbDebit)}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-neutral-900">{formatINR(tbCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

