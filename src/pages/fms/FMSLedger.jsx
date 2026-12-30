import React, { useState, useMemo } from 'react'
import { Download, Search } from 'lucide-react'
import { useFMS, formatINR, exportCSV } from '../../lib/fmsStore'
import { VerticalBarChart } from '../../components/fms/FMSCharts'

export default function FMSLedger() {
  const { data } = useFMS()
  const [accountCode, setAccountCode] = useState('ALL')
  const [search, setSearch] = useState('')

  const ledgerRows = useMemo(() => {
    const rows = []
    data.journalEntries.forEach(je => {
      (je.lines || []).forEach((line, idx) => {
        rows.push({
          id: `${je.id}-${idx}`,
          date: je.entryDate,
          entryNo: je.entryNo,
          reference: je.reference,
          description: je.description,
          accountCode: line.accountCode,
          accountName: line.accountName,
          debit: Number(line.debit) || 0,
          credit: Number(line.credit) || 0,
          status: je.status
        })
      })
    })
    return rows.sort((a, b) => b.date.localeCompare(a.date))
  }, [data.journalEntries])

  const filtered = ledgerRows.filter(r => {
    const mAcc = accountCode === 'ALL' || r.accountCode === accountCode
    const q = search.trim().toLowerCase()
    const mSearch = !q || r.accountName.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.entryNo.toLowerCase().includes(q)
    return mAcc && mSearch
  })

  const totalDebit = filtered.reduce((s, r) => s + r.debit, 0)
  const totalCredit = filtered.reduce((s, r) => s + r.credit, 0)

  const chartData = Object.entries(
    filtered.reduce((acc, r) => {
      acc[r.accountCode] = acc[r.accountCode] || { label: r.accountCode, debit: 0, credit: 0 }
      acc[r.accountCode].debit += r.debit
      acc[r.accountCode].credit += r.credit
      return acc
    }, {})
  ).map(([, v]) => v).slice(0, 7)

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">General Ledger</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Complete double-entry posting history across accounts</p>
        </div>
        <button
          onClick={() => exportCSV('general_ledger.csv', filtered)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 rounded-full cursor-pointer"
        >
          <Download size={13} />
          Export CSV
        </button>
      </div>

      {/* Summary + Grouped Debit/Credit Bar Chart */}
      <div className="bg-white rounded-2xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center animate-card-1">
        <div className="lg:col-span-8">
          <VerticalBarChart
            data={chartData}
            height={160}
            series={[
              { key: 'debit', label: 'Debit', color: '#10b981' },
              { key: 'credit', label: 'Credit', color: '#171717' }
            ]}
          />
        </div>
        <div className="lg:col-span-4 lg:border-l lg:border-neutral-100 lg:pl-5 space-y-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Total Debits</p>
            <p className="text-lg font-semibold tabular-nums text-emerald-600">{formatINR(totalDebit)}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Total Credits</p>
            <p className="text-lg font-semibold tabular-nums text-neutral-900">{formatINR(totalCredit)}</p>
          </div>
          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="text-neutral-500">Net Variance</span>
            <span className={`font-semibold tabular-nums ${totalDebit === totalCredit ? 'text-emerald-600' : 'text-amber-600'}`}>
              {formatINR(totalDebit - totalCredit)}
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={accountCode}
          onChange={(e) => setAccountCode(e.target.value)}
          className="px-3 py-1.5 bg-white border-0 rounded-full text-xs font-medium text-neutral-700 focus:outline-none cursor-pointer"
        >
          <option value="ALL">All Accounts</option>
          {data.accounts.map(a => (
            <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
          ))}
        </select>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ledger lines..."
            className="pl-8 pr-3 py-1.5 bg-white border-0 rounded-full text-xs w-56 focus:outline-none placeholder-neutral-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Date</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Entry #</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Account</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Description</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Debit</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Credit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map(r => (
              <tr key={r.id} className="hover:bg-neutral-50/80 transition-colors">
                <td className="px-5 py-3 tabular-nums text-neutral-500">{r.date}</td>
                <td className="px-4 py-3 font-mono text-neutral-700">{r.entryNo}</td>
                <td className="px-4 py-3">
                  <span className="font-medium text-neutral-900">{r.accountName}</span>
                  <span className="text-[10px] font-mono text-neutral-400 ml-1.5">{r.accountCode}</span>
                </td>
                <td className="px-4 py-3 text-neutral-600">{r.description}</td>
                <td className="px-4 py-3 text-right tabular-nums font-medium text-emerald-700">{r.debit > 0 ? formatINR(r.debit) : '-'}</td>
                <td className="px-5 py-3 text-right tabular-nums font-medium text-neutral-900">{r.credit > 0 ? formatINR(r.credit) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

