import React from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { PieChart360, VerticalBarChart } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSTaxManagement() {
  const { data, updateItem } = useFMS()

  const totalOutput = data.taxRecords.filter(t => t.taxType.includes('GSTR-3B')).reduce((s, t) => s + t.outputTax, 0)
  const totalITC = data.taxRecords.filter(t => t.taxType.includes('GSTR-3B')).reduce((s, t) => s + t.inputCredit, 0)
  const pendingCount = data.taxRecords.filter(t => t.status === 'Pending').length

  const barData = data.taxRecords.filter(t => t.taxType === 'GSTR-3B').map(t => ({
    label: t.period,
    output: t.outputTax,
    credit: t.inputCredit,
    net: t.netPayable
  })).reverse()

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Tax Management</h1>
        <p className="text-xs text-neutral-500 mt-0.5">GST input/output credits, TDS obligations & filing calendar • GSTIN {data.settings.gstin}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 animate-card-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">GST Position (Output vs ITC)</p>
          <PieChart360
            slices={[
              { key: 'Output', label: 'Output GST', value: totalOutput, color: '#f43f5e' },
              { key: 'ITC', label: 'Input Credit', value: totalITC, color: '#10b981' },
            ]}
            donut
            size={140}
            centerLabel="Pending"
            centerValue={`${pendingCount} returns`}
          />
        </div>
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 animate-card-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Monthly GSTR-3B Comparison</p>
          <VerticalBarChart
            data={barData}
            height={175}
            series={[
              { key: 'output', label: 'Output Tax', color: '#f43f5e' },
              { key: 'credit', label: 'Input Credit', color: '#10b981' },
              { key: 'net', label: 'Net Payable', color: '#171717' }
            ]}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Return</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Period</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Due Date</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Output</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">ITC</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Net Payable</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.taxRecords.map(t => (
              <tr key={t.id} className="hover:bg-neutral-50/80">
                <td className="px-5 py-3 font-medium text-neutral-900">{t.taxType}</td>
                <td className="px-4 py-3 text-neutral-600">{t.period}</td>
                <td className="px-4 py-3 tabular-nums text-neutral-500">{t.dueDate}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatINR(t.outputTax)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-600">{formatINR(t.inputCredit)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold">{formatINR(t.netPayable)}</td>
                <td className="px-5 py-3 text-right">
                  {t.status === 'Pending' ? (
                    <button
                      onClick={() => { updateItem('taxRecords', t.id, { status: 'Filed' }); toast.success(`${t.taxType} (${t.period}) marked as Filed`) }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-900 text-white rounded-full text-[11px] font-medium cursor-pointer"
                    >
                      <CheckCircle2 size={12} /> Mark Filed
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700">Filed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

