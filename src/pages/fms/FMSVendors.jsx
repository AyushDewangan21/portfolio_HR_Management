import React, { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useFMS, formatINR } from '../../lib/fmsStore'
import { HorizontalBarList, PieChart360 } from '../../components/fms/FMSCharts'
import toast from 'react-hot-toast'

export default function FMSVendors() {
  const { data, addItem, updateItem } = useFMS()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'Inventory', contact: '', gstin: '', payable: '' })

  const totalPayable = data.vendors.reduce((s, v) => s + v.payable, 0)
  const agingSlices = [
    { key: '0-30', label: '0–30 days', value: data.vendors.filter(v => v.agingBucket === '0-30').reduce((s, v) => s + v.payable, 0), color: '#10b981' },
    { key: '31-60', label: '31–60 days', value: data.vendors.filter(v => v.agingBucket === '31-60').reduce((s, v) => s + v.payable, 0), color: '#f59e0b' },
    { key: '61-90', label: '61–90 days', value: data.vendors.filter(v => v.agingBucket === '61-90').reduce((s, v) => s + v.payable, 0), color: '#f43f5e' },
  ]

  const handleAdd = (e) => {
    e.preventDefault()
    if (!form.name) return toast.error('Vendor name required')
    addItem('vendors', {
      id: `vnd-${Date.now()}`,
      code: `VND-${String(data.vendors.length + 1).padStart(3, '0')}`,
      name: form.name,
      category: form.category,
      contact: form.contact,
      email: '',
      phone: '',
      gstin: form.gstin,
      payable: Number(form.payable) || 0,
      agingBucket: '0-30',
      status: 'Active'
    })
    toast.success('Vendor added')
    setShowModal(false)
    setForm({ name: '', category: 'Inventory', contact: '', gstin: '', payable: '' })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Vendors & Payables</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Supplier ledger, GSTIN directory & accounts payable schedule</p>
        </div>
        <button onClick={() => setShowModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-900 text-white text-[11px] font-medium rounded-full cursor-pointer">
          <Plus size={13} /> Add Vendor
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 animate-card-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">AP Aging Breakdown</p>
          <PieChart360 slices={agingSlices} size={142} donut centerLabel="Total AP" centerValue={formatINR(totalPayable, true)} />
        </div>
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 animate-card-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-3">Highest Vendor Balances</p>
          <HorizontalBarList
            items={[...data.vendors].sort((a, b) => b.payable - a.payable).slice(0, 5).map(v => ({
              label: v.name,
              value: v.payable,
              color: '#6366f1'
            }))}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-x-auto animate-tab-enter">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-neutral-400">
              <th className="text-left px-5 py-3 font-medium text-[11px]">Vendor</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Category</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">GSTIN</th>
              <th className="text-left px-4 py-3 font-medium text-[11px]">Aging</th>
              <th className="text-right px-4 py-3 font-medium text-[11px]">Payable</th>
              <th className="text-right px-5 py-3 font-medium text-[11px]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.vendors.map(v => (
              <tr key={v.id} className="hover:bg-neutral-50/80">
                <td className="px-5 py-3">
                  <p className="font-medium text-neutral-900">{v.name}</p>
                  <p className="text-[10px] text-neutral-400">{v.contact}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{v.category}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-neutral-500">{v.gstin || '-'}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 text-neutral-600">{v.agingBucket} d</span></td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(v.payable)}</td>
                <td className="px-5 py-3 text-right">
                  {v.payable > 0 ? (
                    <button
                      onClick={() => { updateItem('vendors', v.id, { payable: 0, agingBucket: '0-30' }); toast.success(`Marked ${v.name} paid`) }}
                      className="px-2.5 py-1 text-[11px] font-medium bg-neutral-900 text-white rounded-full cursor-pointer"
                    >
                      Pay Bill
                    </button>
                  ) : <span className="text-[11px] text-emerald-600">Paid</span>}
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
              <h3 className="text-sm font-semibold">Add Vendor</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-neutral-400 cursor-pointer"><X size={16} /></button>
            </div>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Vendor Name" className="w-full px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Category" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} placeholder="Contact Name" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input value={form.gstin} onChange={e => setForm({ ...form, gstin: e.target.value })} placeholder="GSTIN" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
              <input type="number" value={form.payable} onChange={e => setForm({ ...form, payable: e.target.value })} placeholder="Opening Payable" className="px-3 py-2 bg-neutral-50 border-0 rounded-lg text-xs focus:outline-none" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-3.5 py-1.5 text-xs text-neutral-600 rounded-full cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-full cursor-pointer">Save Vendor</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

