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
    <div className="p-6 mx-auto space-y-6 text-slate-200">
      {/* Alert banner */}
      {alert && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 shadow-lg border text-sm animate-fade-in ${alert.type === 'success'
          ? 'bg-emerald-950/80 border-emerald-500/30 text-emerald-300'
          : 'bg-rose-950/80 border-rose-500/30 text-rose-300'
          }`}>
          {alert.type === 'success' ? <CheckCircle size={18} /> : <ShieldAlert size={18} />}
          <span>{alert.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-100 to-indigo-200 flex items-center gap-2">
            <Building2 className="text-violet-400 drop-shadow-[0_0_8px_rgba(139,92,246,0.5)] animate-pulse" />
            Joining Shops
          </h1>
          <p className="text-xs text-violet-400/80 mt-1">
            Configure shop names for employee profiles and registrations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Card */}
        <div className="lg:col-span-1">
          <div className="glass-card p-5 space-y-4 rounded-xl">
            <h3 className="text-sm font-bold text-slate-200">Add New Shop</h3>
            <form onSubmit={handleAddCompany} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Shop Name
                </label>
                <input
                  type="text"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="e.g. Company"
                  className="w-full px-3 py-2 text-sm border border-violet-500/15 rounded-lg bg-slate-900/30 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-white placeholder-slate-500"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={saving || !newCompanyName.trim()}
                className="w-full btn-primary py-2.5 rounded-lg text-sm font-semibold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                ) : (
                  <Plus size={16} />
                )}
                Add Shop
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: List Card */}
        <div className="lg:col-span-2">
          <div className="glass-card overflow-hidden flex flex-col h-[400px] rounded-xl">
            {/* Search Header */}
            <div className="p-4 border-b border-violet-500/10 flex flex-col sm:flex-row justify-between items-center gap-3 bg-[#0d0924]/40">
              <span className="text-sm font-bold text-slate-200">Shop List ({filteredCompanies.length})</span>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Search Shop..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-violet-500/15 rounded-lg bg-slate-900/30 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-white placeholder-slate-500"
                />
              </div>
            </div>

            {/* List Body */}
            <div className="flex-1 overflow-y-auto scrollbar-thin">
              {loading ? (
                <div className="h-full flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : filteredCompanies.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-2">
                  <Building2 size={40} className="opacity-30" />
                  <p className="text-xs">No Shop found</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-violet-500/10 text-xs font-semibold text-violet-400 uppercase bg-[#0d0924]/30">
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">Shop Name</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-500/10 text-sm text-slate-300">
                    {filteredCompanies.map((company, index) => (
                      <tr key={company.id} className="hover:bg-violet-950/20 transition-colors">
                        <td className="py-2.5 px-4 text-xs font-mono text-slate-500">{index + 1}</td>
                        <td className="py-2.5 px-4 font-medium text-slate-200">{company.company_name}</td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteCompany(company.id, company.company_name)}
                            className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all cursor-pointer"
                            title="Delete Company"
                          >
                            <Trash2 size={15} />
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
