import React from 'react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { TrendLineChart, HorizontalBarList } from '../../components/fms/FMSCharts'

export default function FMSCashManagement() {
  const { data } = useFMS()
  const totalCash = data.bankAccounts.reduce((s, b) => s + b.balance, 0)
  const monthlyBurn = Math.round(data.monthlyCashflow[data.monthlyCashflow.length - 1]?.expense || 2000000)
  const runwayMonths = (totalCash / Math.max(1, monthlyBurn)).toFixed(1)

  const forecast = [
    { label: 'Now', projected: totalCash, reserve: 1500000 },
    { label: '+15d', projected: Math.round(totalCash * 1.04), reserve: 1500000 },
    { label: '+30d', projected: Math.round(totalCash * 1.08), reserve: 1500000 },
    { label: '+45d', projected: Math.round(totalCash * 1.05), reserve: 1500000 },
    { label: '+60d', projected: Math.round(totalCash * 1.12), reserve: 1500000 },
    { label: '+90d', projected: Math.round(totalCash * 1.19), reserve: 1500000 },
  ]

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Cash Management</h1>
        <p className="text-xs text-neutral-500 mt-0.5">Liquidity position, 90-day cash runway & account reserves</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white rounded-2xl p-5 animate-card-1">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Available Liquidity</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{formatINR(totalCash, true)}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Avg Monthly Outflow</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{formatINR(monthlyBurn, true)}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Cash Runway</p>
          <p className="text-2xl font-semibold tabular-nums text-emerald-600 mt-1">{runwayMonths} mo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 animate-card-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">90-Day Cash Flow Projection</p>
          <TrendLineChart
            data={forecast}
            series={[
              { key: 'projected', label: 'Projected Cash', color: '#10b981', fill: '#10b981' },
              { key: 'reserve', label: 'Minimum Reserve', color: '#a3a3a3' }
            ]}
          />
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 animate-card-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Cash Held by Account</p>
          <HorizontalBarList
            items={data.bankAccounts.map((b, i) => ({
              label: b.bankName,
              value: b.balance,
              color: ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b'][i % 4]
            }))}
          />
        </div>
      </div>
    </div>
  )
}

