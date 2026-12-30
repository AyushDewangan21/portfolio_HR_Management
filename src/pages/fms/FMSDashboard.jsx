import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp, BarChart2, RefreshCw, MoreVertical,
  ChevronLeft, ChevronRight, Search, Calendar
} from 'lucide-react'
import { useFMS, formatINR, resetFMSData } from '../../lib/fmsStore'
import { TrendLineChart, VerticalBarChart, Sparkline, SegmentedBar } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

const STATUS_BADGE = {
  Paid: 'bg-emerald-50 text-emerald-700',
  Sent: 'bg-sky-50 text-sky-700',
  Overdue: 'bg-rose-50 text-rose-700',
  Draft: 'bg-neutral-100 text-neutral-600'
}

export default function FMSDashboard() {
  const { data } = useFMS()
  const navigate = useNavigate()
  const [chartMode, setChartMode] = useState('line')
  const [invTab, setInvTab] = useState('All')
  const [search, setSearch] = useState('')

  const totalRevenue = data.accounts.filter(a => a.type === 'Revenue').reduce((s, a) => s + a.balance, 0)
  const totalExpense = data.accounts.filter(a => a.type === 'Expense').reduce((s, a) => s + a.balance, 0)
  const netProfit = totalRevenue - totalExpense
  const profitMargin = totalRevenue ? Math.max(0, Math.round((netProfit / totalRevenue) * 100)) : 0
  const cashBalance = data.bankAccounts.reduce((s, b) => s + b.balance, 0)

  const paidInvoices = data.invoices.filter(i => i.status === 'Paid')
  const sentInvoices = data.invoices.filter(i => i.status === 'Sent')
  const overdueInvoices = data.invoices.filter(i => i.status === 'Overdue')
  const totalInvCount = Math.max(1, data.invoices.length)
  const collectionRate = Math.round(((paidInvoices.length + sentInvoices.length * 0.5) / totalInvCount) * 100)

  const paidAmt = paidInvoices.reduce((s, i) => s + i.totalAmount, 0)
  const sentAmt = sentInvoices.reduce((s, i) => s + i.totalAmount, 0)
  const overdueAmt = overdueInvoices.reduce((s, i) => s + i.totalAmount, 0)
  const totalInvAmt = Math.max(1, paidAmt + sentAmt + overdueAmt)

  const trendData = useMemo(() => (
    data.monthlyCashflow.map(m => ({
      ...m,
      profit: Math.max(0, m.revenue - m.expense)
    }))
  ), [data.monthlyCashflow])

  const expByCat = useMemo(() => {
    const map = {}
    data.expenses.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount })
    const colors = ['#10b981', '#a3e635', '#f59e0b', '#0ea5e9', '#f43f5e']
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value], i) => ({ label, value, color: colors[i % colors.length] }))
  }, [data.expenses])
  const totalExpCat = Math.max(1, expByCat.reduce((s, e) => s + e.value, 0))

  const filteredInvoices = data.invoices.filter(inv => {
    const mTab = invTab === 'All' || inv.status === invTab
    const q = search.trim().toLowerCase()
    const mSearch = !q || inv.customerName.toLowerCase().includes(q) || inv.invoiceNo.toLowerCase().includes(q)
    return mTab && mSearch
  })

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900">
      {/* Slim Top Utility Bar (matches HRMS Dashboard) */}
     

      {/* Main Two-Column Editorial Grid */}
      <div className="p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-4">
          {/* Card 1: Financial Health (matches "Attendance" card) */}
          <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Financials</h2>
              <button
                onClick={() => navigate('/fms/reports')}
                className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                title="View Financial Reports"
              >
                <MoreVertical size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Mini-KPI 1: Profit Margin + 18 segmented bars */}
              <div
                onClick={() => navigate('/fms/reports')}
                className="cursor-pointer rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 transition-colors"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                  Profit Margin
                </p>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-xl font-semibold text-neutral-900 tabular-nums">{profitMargin}%</span>
                  <span className="text-xs text-neutral-500 tabular-nums">({formatINR(netProfit, true)})</span>
                </div>
                <div className="flex items-end gap-[3px] h-7">
                  {Array.from({ length: 18 }).map((_, idx) => {
                    const filled = Math.round((Math.min(100, profitMargin * 3) / 100) * 18)
                    return (
                      <div
                        key={idx}
                        className={`flex-1 rounded-[2px] ${idx < filled ? 'bg-emerald-500 h-6' : 'bg-neutral-200 h-5'}`}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Mini-KPI 2: Collection Rate + gradient progress bar */}
              <div
                onClick={() => navigate('/fms/invoices')}
                className="cursor-pointer rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 transition-colors"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                  Collection Rate
                </p>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-xl font-semibold text-neutral-900 tabular-nums">{collectionRate}%</span>
                  <span className="text-[11px] font-medium text-amber-600">{overdueInvoices.length} overdue</span>
                </div>
                <div className="pt-1">
                  <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full rounded-full animate-grow-x"
                      style={{
                        width: `${Math.max(10, collectionRate)}%`,
                        background: 'linear-gradient(90deg, #f59e0b 0%, #a3e635 55%, #22c55e 100%)'
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-neutral-400 mt-1.5">
                    <span>{paidInvoices.length} paid</span>
                    <span>{sentInvoices.length} awaiting</span>
                  </div>
                </div>
              </div>

              {/* Mini-KPI 3: Total Revenue + Sparkline */}
              <div
                onClick={() => navigate('/fms/accounts')}
                className="cursor-pointer rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 transition-colors"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                  Total Revenue
                </p>
                <div className="flex items-baseline gap-1.5 mb-1.5">
                  <span className="text-xl font-semibold text-neutral-900 tabular-nums">{formatINR(totalRevenue, true)}</span>
                  <span className="text-[11px] font-medium text-emerald-600">/ {formatINR(totalExpense, true)}</span>
                </div>
                <Sparkline points={[215, 234, 229, 268, 295, 318]} color="#10b981" height={32} />
              </div>
            </div>
          </div>

          {/* Card 2: Cashflow Trend (matches "Attendance trend" card) */}
          <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Revenue & expense trend</h2>
              <div className="flex items-center gap-0.5 bg-neutral-100 p-0.5 rounded-lg">
                <button
                  onClick={() => setChartMode('line')}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${chartMode === 'line' ? 'bg-white text-neutral-900' : 'text-neutral-400 hover:text-neutral-700'}`}
                  title="Line Chart"
                >
                  <TrendingUp size={13} />
                </button>
                <button
                  onClick={() => setChartMode('bar')}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${chartMode === 'bar' ? 'bg-white text-neutral-900' : 'text-neutral-400 hover:text-neutral-700'}`}
                  title="Bar Chart"
                >
                  <BarChart2 size={13} />
                </button>
              </div>
            </div>

            {chartMode === 'line' ? (
              <TrendLineChart
                data={trendData}
                height={225}
                series={[
                  { key: 'revenue', label: 'Revenue', color: '#10b981' },
                  { key: 'expense', label: 'Expenses', color: '#e11d48' },
                  { key: 'profit', label: 'Net profit', color: '#171717' },
                ]}
              />
            ) : (
              <VerticalBarChart
                data={trendData}
                height={225}
                series={[
                  { key: 'revenue', label: 'Revenue', color: '#10b981' },
                  { key: 'expense', label: 'Expenses', color: '#e11d48' },
                  { key: 'profit', label: 'Net profit', color: '#171717' },
                ]}
              />
            )}
            <div className="flex justify-end text-[10px] text-neutral-400 -mt-5">Last 6 months</div>
          </div>

          {/* Bottom Split Row: Cash & Reserves + Expenses by Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onClick={() => navigate('/fms/cash')}
              className="bg-white rounded-xl border border-neutral-200 p-4 cursor-pointer hover:border-neutral-300 transition-colors animate-card-3"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[14px] font-semibold text-neutral-900">Cash balance</h3>
                <span className="text-[10px] text-neutral-400">Target: &gt;₹50L</span>
              </div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">Total Liquidity</p>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-xl font-semibold tabular-nums text-neutral-900">{formatINR(cashBalance, true)}</span>
                <span className="text-[11px] font-medium text-emerald-600">{data.bankAccounts.length} accounts</span>
              </div>
              <div className="flex items-end gap-1.5 h-12">
                {data.monthlyCashflow.map((m, i) => {
                  const h = Math.max(20, Math.round((m.cash / 8500000) * 100))
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div className="w-full flex gap-0.5 items-end h-full">
                        <div className="flex-1 bg-emerald-500 rounded-t-[2px] animate-grow-x" style={{ height: `${h}%` }} />
                        <div className="flex-1 bg-rose-400 rounded-t-[2px]" style={{ height: `${Math.max(15, h * 0.42)}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div
              onClick={() => navigate('/fms/expenses')}
              className="bg-white rounded-xl border border-neutral-200 p-4 cursor-pointer hover:border-neutral-300 transition-colors animate-card-4"
            >
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[14px] font-semibold text-neutral-900">Costs by category</h3>
                <span className="text-[10px] text-neutral-400 tabular-nums">{formatINR(totalExpCat, true)}</span>
              </div>
              <SegmentedBar segments={expByCat} />
              <div className="space-y-2 mt-3">
                {expByCat.slice(0, 4).map(c => (
                  <div key={c.label} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-neutral-600 truncate">
                      <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ background: c.color }} />
                      <span className="truncate">{c.label}</span>
                    </span>
                    <span className="flex items-center gap-2 tabular-nums shrink-0">
                      <span className="font-semibold text-neutral-900">{formatINR(c.value, true)}</span>
                      <span className="text-[10px] text-neutral-400 w-7 text-right">{Math.round((c.value / totalExpCat) * 100)}%</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Invoices Ledger (matches "Daily roster" card) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-neutral-200 p-4 flex flex-col animate-card-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Invoices</h2>
            <span className="text-[11px] text-neutral-400 tabular-nums">{data.invoices.length} records</span>
          </div>

          {/* 3-Column Summary Strip */}
          <div className="grid grid-cols-3 border-b border-neutral-100 pb-3 mb-3">
            <div onClick={() => setInvTab('Paid')} className="pr-3 border-r border-neutral-200 cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Paid</p>
              <p className="text-lg font-semibold text-neutral-900 tabular-nums">{formatINR(paidAmt, true)}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">{Math.round((paidAmt / totalInvAmt) * 100)}%</p>
            </div>
            <div onClick={() => setInvTab('Sent')} className="px-3 border-r border-neutral-200 cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Awaiting</p>
              <p className="text-lg font-semibold text-neutral-900 tabular-nums">{formatINR(sentAmt, true)}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">{Math.round((sentAmt / totalInvAmt) * 100)}%</p>
            </div>
            <div onClick={() => setInvTab('Overdue')} className="pl-3 cursor-pointer hover:opacity-80">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Overdue</p>
              <p className="text-lg font-semibold text-neutral-900 tabular-nums">{formatINR(overdueAmt, true)}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">{Math.round((overdueAmt / totalInvAmt) * 100)}%</p>
            </div>
          </div>

          {/* Segmented Progress Bar */}
          <div className="mb-4">
            <SegmentedBar segments={[
              { label: 'Paid', value: paidAmt, color: '#10b981' },
              { label: 'Awaiting', value: sentAmt, color: '#a3e635' },
              { label: 'Overdue', value: overdueAmt, color: '#f43f5e' },
            ]} />
          </div>

          {/* Filter Tabs + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-0.5">
              {['All', 'Paid', 'Sent', 'Overdue', 'Draft'].map(t => (
                <button
                  key={t}
                  onClick={() => setInvTab(t)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                    invTab === t ? 'bg-neutral-100 text-neutral-900 font-semibold' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search"
                className="pl-7 pr-2.5 py-1 bg-neutral-50 border-0 rounded-md text-[11px] w-32 focus:outline-none placeholder-neutral-400"
              />
            </div>
          </div>

          {/* Open Editorial Table */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-neutral-100 text-neutral-400">
                  <th className="text-left py-2 font-medium text-[11px]">Customer</th>
                  <th className="text-left py-2 px-2 font-medium text-[11px]">Status</th>
                  <th className="text-right py-2 font-medium text-[11px]">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredInvoices.slice(0, 8).map(inv => (
                  <tr
                    key={inv.id}
                    onClick={() => navigate('/fms/invoices')}
                    className="hover:bg-neutral-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[10px] font-semibold shrink-0">
                          {inv.customerName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-neutral-900 truncate max-w-[150px]">{inv.customerName}</p>
                          <p className="text-[10px] text-neutral-400">{inv.invoiceNo} • Due {inv.dueDate.slice(5)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${STATUS_BADGE[inv.status]}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-neutral-900">
                      {formatINR(inv.totalAmount, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
