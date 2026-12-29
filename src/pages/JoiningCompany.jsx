import { useState, useEffect } from 'react'
import { Building2, Plus, Trash2, ShieldAlert, CheckCircle, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function JoiningCompany() {
  const [companies, setCompanies] = useState([])
  const [newCompanyName, setNewCompanyName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [alert, setAlert] = useState(null)

  useEffect(() => {
    fetchCompanies()
  }, [])

  const fetchCompanies = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('joining_company_names')
        .select('*')
        .order('company_name', { ascending: true })

      if (error) throw error
      setCompanies(data || [])
    } catch (err) {
      showAlert('error', 'Failed to fetch companies: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const showAlert = (type, message) => {
    setAlert({ type, message })
    setTimeout(() => setAlert(null), 4000)
  }

  const handleAddCompany = async (e) => {
    e.preventDefault()
    const trimmedName = newCompanyName.trim()
    if (!trimmedName) return

    setSaving(true)
    try {
      const { data, error } = await supabase
        .from('joining_company_names')
        .insert([{ company_name: trimmedName }])
        .select()

      if (error) {
        if (error.code === '23505') { // Unique constraint violation
          throw new Error('This company name already exists.')
        }
        throw error
      }

      setCompanies(prev => [...prev, ...data].sort((a, b) => a.company_name.localeCompare(b.company_name)))
      setNewCompanyName('')
      showAlert('success', 'Company added successfully!')
    } catch (err) {
      showAlert('error', err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteCompany = async (id, name) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return

    try {
      const { error } = await supabase
        .from('joining_company_names')
        .delete()
        .eq('id', id)

      if (error) throw error

      setCompanies(prev => prev.filter(c => c.id !== id))
      showAlert('success', 'Company deleted successfully!')
    } catch (err) {
      showAlert('error', 'Failed to delete company: ' + err.message)
    }
  }

  const filteredCompanies = companies.filter(c =>
    c.company_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="p-4 lg:p-5 mx-auto space-y-4 bg-[#f8f9fa] text-neutral-900 min-h-screen">
      {/* Alert banner */}
      {alert && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs animate-tab-enter ${alert.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}>
          {alert.type === 'success' ? <CheckCircle size={15} /> : <ShieldAlert size={15} />}
          <span>{alert.message}</span>
        </div>
      )}

      {/* Open Editorial Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
        <div>
          <h1 className="text-base font-semibold text-neutral-900 tracking-tight">
            Joining Company
          </h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Configure shop and company names for employee profiles and registrations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Form Card */}
        <div className="lg:col-span-1 animate-card-1">
          <div className="p-4 space-y-3 rounded-xl border border-neutral-200 bg-white">
            <h3 className="text-xs font-semibold text-neutral-900">Add New Shop</h3>
            <form onSubmit={handleAddCompany} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-neutral-400 mb-1 uppercase tracking-wider">
                  Shop Name
                </label>
                <input
                  type="text"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="e.g. Company"
                  className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white focus:outline-none focus:border-neutral-400 text-neutral-900 placeholder-neutral-400"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={saving || !newCompanyName.trim()}
                className="w-full bg-neutral-900 hover:bg-neutral-800 text-white py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                ) : (
                  <Plus size={14} />
                )}
                Add Shop
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: List Card */}
        <div className="lg:col-span-2 animate-card-2">
          <div className="overflow-hidden flex flex-col h-[380px] rounded-xl border border-neutral-200 bg-white">
            {/* Search Header */}
            <div className="px-4 py-3 border-b border-neutral-200 flex flex-col sm:flex-row justify-between items-center gap-2 bg-white">
              <span className="text-xs font-semibold text-neutral-900">Shop List ({filteredCompanies.length})</span>
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" size={13} />
                <input
                  type="text"
                  placeholder="Search Shop..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1 text-xs border border-neutral-200 rounded-lg bg-white focus:outline-none focus:border-neutral-400 text-neutral-900 placeholder-neutral-400"
                />
              </div>
            </div>

            {/* List Body */}
            <div className="flex-1 overflow-y-auto scrollbar-thin">
              {loading ? (
                <div className="h-full flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin"></div>
                </div>
              ) : filteredCompanies.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-neutral-400 space-y-2">
                  <Building2 size={32} className="opacity-40" />
                  <p className="text-xs">No Shop found</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 text-[11px] font-medium text-neutral-400 bg-white">
                      <th className="py-2 px-4">#</th>
                      <th className="py-2 px-4">Shop Name</th>
                      <th className="py-2 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-xs text-neutral-700">
                    {filteredCompanies.map((company, index) => (
                      <tr key={company.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="py-2 px-4 text-[11px] font-mono text-neutral-400">{index + 1}</td>
                        <td className="py-2 px-4 font-medium text-neutral-900">{company.company_name}</td>
                        <td className="py-2 px-4 text-right">
                          <button
                            onClick={() => handleDeleteCompany(company.id, company.company_name)}
                            className="inline-flex items-center justify-center p-1 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="Delete Company"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
