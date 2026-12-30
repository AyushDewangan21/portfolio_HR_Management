import React, { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { VerticalBarChart, HorizontalBarList } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSCustomers() {
  const { data, addItem, updateItem } = useFMS()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', contact: '', email: '', city: 'Pune', creditLimit: 500000 })

  const buckets = ['0-30', '31-60', '61-90', '90+'].map(b => ({
    label: `${b} days`,
    amount: data.customers.filter(c => c.agingBucket === b).reduce((s, c) => s + c.outstanding, 0)
  }))

  const totalOutstanding = data.customers.reduce((s, c) => s + c.outstanding, 0)
  const totalLimit = data.customers.reduce((s, c) => s + c.creditLimit, 0)

  const handleAdd = (e) => {
    e.preventDefault()
    if (!form.name) return toast.error('Customer name required')
    addItem('customers', {
      id: `cust-${Date.now()}`,
      code: `CUS-${String(data.customers.length + 1).padStart(3, '0')}`,
      name: form.name,
      contact: form.contact,
      email: form.email,
      phone: '',
      city: form.city,
      creditLimit: Number(form.creditLimit) || 0,
      outstanding: 0,
      agingBucket: '0-30',
      status: 'Active'
    })
    toast.success('Customer added')
    setShowModal(false)
    setForm({ name: '', contact: '', email: '', city: 'Pune', creditLimit: 500000 })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Customers & Receivables</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Accounts receivable aging, credit limits & collections tracking</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer"
        >
          <Plus size={13} /> Add Customer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 animate-card-1">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">AR Aging Schedule</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5">{formatINR(totalOutstanding)}</p>
            </div>
            <span className="text-[11px] text-neutral-400">Credit Used: {Math.round((totalOutstanding / Math.max(1, totalLimit)) * 100)}%</span>
          </div>
          <VerticalBarChart
            data={buckets}
            height={190}
            series={[{ key: 'amount', label: 'Receivable', color: '#0ea5e9' }]}
          />
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-5 animate-card-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Top Outstanding Accounts</p>
          <HorizontalBarList
            items={[...data.customers]
              .sort((a, b) => b.outstanding - a.outstanding)
              .slice(0, 5)
              .map(c => ({
                label: c.name,
                value: c.outstanding,
                color: c.agingBucket === '90+' ? '#f43f5e' : c.agingBucket === '61-90' ? '#f59e0b' : '#0ea5e9'
              }))}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Customer</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">City</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Aging</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Credit Limit</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Outstanding</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Collection</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.customers.map(c => (
              <tr key={c.id} className="hover:bg-neutral-50/80 transition-colors">
                <td className="px-5 py-3">
                  <p className="font-medium text-neutral-900">{c.name}</p>
                  <p className="text-[10px] text-neutral-400">{c.contact} • {c.email}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{c.city}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    c.agingBucket === '90+' ? 'bg-rose-50 text-rose-700' :
                    c.agingBucket === '61-90' ? 'bg-amber-50 text-amber-700' :
                    'bg-neutral-100 text-neutral-600'
                  }`}>{c.agingBucket} d</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-neutral-500">{formatINR(c.creditLimit)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-semibold text-neutral-900">{formatINR(c.outstanding)}</td>
                <td className="px-5 py-3 text-right">
                  {c.outstanding > 0 ? (
                    <button
                      onClick={() => {
                        updateItem('customers', c.id, { outstanding: 0, agingBucket: '0-30' })
                        toast.success(`Cleared receivable for ${c.name}`)
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-full cursor-pointer"
                    >
                      Record Receipt
                    </button>
                  ) : (
                    <span className="text-[11px] text-emerald-600">Cleared</span>
                  )}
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
              <h3 className="text-sm font-semibold">Add Customer</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Company / Customer Name" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} placeholder="Contact Person" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="City" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Billing Email" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <input type="number" value={form.creditLimit} onChange={e => setForm({ ...form, creditLimit: e.target.value })} placeholder="Credit Limit (INR)" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Save Customer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

