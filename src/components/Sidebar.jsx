import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  LogOut, LayoutDashboard, Users, Bell, Calendar, Clock,
  DollarSign, Wallet, ChevronDown, ChevronRight, Menu, Layers,
  Award, BarChart3, ShieldCheck, Landmark, BookOpen, ScrollText,
  FileSpreadsheet, FileText, UserCheck, Receipt, Building2,
  CreditCard, GitCompare, Banknote, Target, Percent, LineChart, Settings
} from 'lucide-react'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, id: 'nav-dashboard', iconColor: 'text-indigo-300' },
  { to: '/employees', label: 'Employees', icon: Users, id: 'nav-employees', iconColor: 'text-sky-300' },
  { to: '/notifications', label: 'Notification', icon: Bell, id: 'nav-notifications', iconColor: 'text-amber-300' },
  { to: '/leave', label: 'Leave Management', icon: Calendar, id: 'nav-leave', iconColor: 'text-rose-300' },
  {
    to: '/attendance',
    label: 'Attendance',
    icon: Clock,
    id: 'nav-attendance',
    iconColor: 'text-teal-300',
    subItems: [
      { to: '/attendance/daily', label: 'Daily Attendance', id: 'nav-attendance-daily' },
      { to: '/attendance/monthly', label: 'Monthly Attendance', id: 'nav-attendance-monthly' },
    ]
  },
  // { to: '/roaster', label: 'Roster', icon: Wallet, id: 'roaster', iconColor: 'text-violet-300' },
  { to: '/payroll', label: 'Payroll', icon: DollarSign, id: 'payroll', iconColor: 'text-emerald-300' },
  { to: '/admin-advance', label: 'Admin Advance', icon: Wallet, id: 'admin advance', iconColor: 'text-orange-300' },
  { to: '/performance', label: 'Performance', icon: Award, id: 'nav-performance', iconColor: 'text-amber-300' },
  { to: '/reports-analytics', label: 'Reports & Analytics', icon: BarChart3, id: 'nav-reports-analytics', iconColor: 'text-cyan-300' },
  { to: '/roles-permissions', label: 'Roles & Permissions', icon: ShieldCheck, id: 'nav-roles-permissions', iconColor: 'text-purple-300' },
  {
    to: '/masters',
    label: 'Masters',
    icon: Layers,
    id: 'nav-masters',
    iconColor: 'text-slate-300',
    subItems: [
      { to: '/joining-shop', label: 'Joining Company', id: 'nav-joining-company' },
    ]
  }
]

const fmsNavItems = [
  { to: '/fms/dashboard', label: 'Dashboard', icon: LayoutDashboard, id: 'fms-dashboard', iconColor: 'text-emerald-400' },
  { to: '/fms/accounts', label: 'Chart of Accounts', icon: BookOpen, id: 'fms-accounts', iconColor: 'text-sky-400' },
  { to: '/fms/ledger', label: 'General Ledger', icon: ScrollText, id: 'fms-ledger', iconColor: 'text-indigo-300' },
  { to: '/fms/journal', label: 'Journal Entries', icon: FileSpreadsheet, id: 'fms-journal', iconColor: 'text-violet-300' },
  { to: '/fms/invoices', label: 'Invoices', icon: FileText, id: 'fms-invoices', iconColor: 'text-amber-300' },
  { to: '/fms/customers', label: 'Customers & Receivables', icon: UserCheck, id: 'fms-customers', iconColor: 'text-cyan-300' },
  { to: '/fms/expenses', label: 'Expenses', icon: Receipt, id: 'fms-expenses', iconColor: 'text-rose-300' },
  { to: '/fms/vendors', label: 'Vendors & Payables', icon: Building2, id: 'fms-vendors', iconColor: 'text-orange-300' },
  { to: '/fms/banking', label: 'Banking & Transactions', icon: CreditCard, id: 'fms-banking', iconColor: 'text-teal-300' },
  { to: '/fms/reconciliation', label: 'Bank Reconciliation', icon: GitCompare, id: 'fms-reconciliation', iconColor: 'text-emerald-300' },
  { to: '/fms/cash', label: 'Cash Management', icon: Banknote, id: 'fms-cash', iconColor: 'text-green-400' },
  { to: '/fms/budgets', label: 'Budgets', icon: Target, id: 'fms-budgets', iconColor: 'text-sky-300' },
  { to: '/fms/tax', label: 'Tax Management', icon: Percent, id: 'fms-tax', iconColor: 'text-rose-300' },
  { to: '/fms/reports', label: 'Financial Reports', icon: LineChart, id: 'fms-reports', iconColor: 'text-indigo-300' },
  { to: '/fms/settings', label: 'Users & Settings', icon: Settings, id: 'fms-settings', iconColor: 'text-slate-300' },
]

export default function Sidebar({ collapsed, setCollapsed, user, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const activeModule = location.pathname.startsWith('/fms') ? 'fms' : 'hrms'
  const [openMenus, setOpenMenus] = useState(() => ({
    'nav-attendance': location.pathname.startsWith('/attendance'),
    'nav-masters': location.pathname.startsWith('/joining-shop'),
  }))

  useEffect(() => {
    if (location.pathname.startsWith('/attendance')) {
      setOpenMenus(prev => ({ ...prev, 'nav-attendance': true }))
    }
    if (location.pathname.startsWith('/joining-shop')) {
      setOpenMenus(prev => ({ ...prev, 'nav-masters': true }))
    }
  }, [location.pathname])

  const switchModule = (mod) => {
    if (mod === 'hrms') {
      navigate('/')
    } else {
      navigate('/fms/dashboard')
    }
  }

  const toggleMenu = (id) => {
    setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 bg-neutral-900/20 z-20 lg:hidden"
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* Toggle Button for Mobile */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="fixed top-3 left-3 z-40 lg:hidden bg-white text-neutral-800 border border-neutral-200 p-1.5 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
        aria-label="Toggle Menu"
      >
        <Menu size={18} strokeWidth={1.2} />
      </button>

      <aside
        className={`
          fixed top-0 left-0 h-full z-30 flex flex-col
          transition-all duration-300 ease-in-out
          bg-white border-r border-neutral-200 text-neutral-800
          ${collapsed ? '-translate-x-full lg:translate-x-0 lg:w-20' : 'translate-x-0 w-56'}
        `}
      >
        {/* Top Header Logo */}
        <div className="flex items-center justify-between gap-2 px-3.5 min-h-12 py-2 border-b border-neutral-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-6 h-6 rounded-md flex items-center justify-center text-white font-bold text-[10px] tracking-tight shrink-0 ${
              activeModule === 'fms' ? 'bg-emerald-600' : 'bg-neutral-900'
            }`}>
              {activeModule === 'fms' ? 'FM' : 'HR'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex items-center">
                <p className="font-semibold text-[11px] leading-tight text-neutral-900 tracking-tight whitespace-normal line-clamp-2">
                  {activeModule === 'fms' ? 'Financial Management System' : 'Human Resource Management System'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Two Top-Level Module Tabs: HRMS & FMS */}
        <div className="px-2.5 pt-2.5 pb-1">
          {collapsed ? (
            <div className="flex flex-col gap-1">
              <button
                onClick={() => switchModule('hrms')}
                title="HRMS Dashboard"
                className={`w-full py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                  activeModule === 'hrms' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-900'
                }`}
              >
                HR
              </button>
              <button
                onClick={() => switchModule('fms')}
                title="FMS Dashboard"
                className={`w-full py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                  activeModule === 'fms' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-900'
                }`}
              >
                FM
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg">
              <button
                onClick={() => switchModule('hrms')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-[13px] font-semibold transition-all cursor-pointer ${
                  activeModule === 'hrms'
                    ? 'bg-white text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Users size={14} strokeWidth={1.2} />
                HRMS
              </button>
              <button
                onClick={() => switchModule('fms')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-[13px] font-semibold transition-all cursor-pointer ${
                  activeModule === 'fms'
                    ? 'bg-white text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Landmark size={14} strokeWidth={1.2} />
                FMS
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-2 px-2.5 space-y-0.5 scrollbar-thin">
          {activeModule === 'hrms' ? navItems.map((item) => {
            const hasSubItems = item.subItems && item.subItems.length > 0
            const Icon = item.icon
            const isParentActive = hasSubItems && item.subItems.some(sub => location.pathname.startsWith(sub.to))
            const isOpen = !!openMenus[item.id]

            return (
              <div key={item.id} className="space-y-0.5">
                {hasSubItems ? (
                  <div>
                    <button
                      onClick={() => toggleMenu(item.id)}
                      className={`
                        w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg
                        text-xs transition-colors cursor-pointer
                        ${isParentActive
                          ? 'bg-neutral-100 text-neutral-900 font-semibold'
                          : 'text-neutral-500 font-medium hover:bg-neutral-50 hover:text-neutral-900'
                        }
                      `}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon size={15} strokeWidth={1.2} className={item.iconColor || 'text-neutral-400'} />
                        {!collapsed && <span>{item.label}</span>}
                      </div>
                      {!collapsed && (
                        isOpen ? (
                          <ChevronDown size={13} strokeWidth={1.2} className={isParentActive ? 'text-neutral-900' : 'text-neutral-400'} />
                        ) : (
                          <ChevronRight size={13} strokeWidth={1.2} className="text-neutral-400" />
                        )
                      )}
                    </button>

                    {isOpen && !collapsed && (
                      <div className="pl-6 pr-1 py-0.5 space-y-0.5 animate-tab-enter">
                        {item.subItems.map((subItem) => (
                          <NavLink
                            key={subItem.to}
                            to={subItem.to}
                            className={({ isActive }) =>
                              `flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] transition-colors
                              ${isActive
                                ? 'bg-neutral-100 text-neutral-900 font-semibold'
                                : 'text-neutral-500 font-medium hover:bg-neutral-50 hover:text-neutral-900'
                              }`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-neutral-300'}`} />
                                <span className="truncate">{subItem.label}</span>
                              </>
                            )}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors
                      ${isActive
                        ? 'bg-neutral-100 text-neutral-900 font-semibold'
                        : 'text-neutral-500 font-medium hover:bg-neutral-50 hover:text-neutral-900'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={15} strokeWidth={1.2} className={item.iconColor || 'text-neutral-400'} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && isActive && (
                          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        )}
                      </>
                    )}
                  </NavLink>
                )}
              </div>
            )
          }) : (
            <div className="space-y-0.5 animate-tab-enter">
              {fmsNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors
                      ${isActive
                        ? 'bg-neutral-100 text-neutral-900 font-semibold'
                        : 'text-neutral-500 font-medium hover:bg-neutral-50 hover:text-neutral-900'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={15} strokeWidth={1.2} className={item.iconColor || 'text-neutral-400'} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && isActive && (
                          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          )}
        </nav>

        {/* User Profile Section */}
        <div className="p-3 border-t border-neutral-200 bg-white">
          {collapsed ? (
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center p-1.5 rounded-lg text-neutral-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
              title="Log Out"
            >
              <div className="w-7 h-7 rounded-full border border-neutral-200 bg-neutral-100 flex items-center justify-center text-[11px] font-semibold text-neutral-800">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-neutral-900 flex items-center justify-center text-white text-[11px] font-semibold shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate text-neutral-900" title={user?.name || 'User'}>
                    {user?.name || 'User'}
                  </p>
                  <p className="text-[10px] truncate text-neutral-500" title={user?.email || ''}>
                    {user?.email || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-neutral-200 text-neutral-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
              >
                <LogOut size={12} strokeWidth={1.2} />
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Collapse Toggle Button (Desktop) */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute -right-3 top-14 w-6 h-6 rounded-full items-center justify-center transition-colors bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-900 hover:border-neutral-300 cursor-pointer z-40"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronRight size={12} strokeWidth={1.2} className={collapsed ? '' : 'rotate-180'} />
        </button>
      </aside>
    </>
  )
}
