import { NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  LogOut, LayoutDashboard, Users, Calendar, Clock,
  DollarSign, BarChart3, Wallet, ChevronDown, ChevronRight,
  Menu, Building2, Sun, Moon
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, id: 'nav-dashboard' },
  { to: '/employees', label: 'Employees', icon: Users, id: 'nav-employees' },
  { to: '/leave', label: 'Leave Management', icon: Calendar, id: 'nav-leave' },
  {
    to: '/attendance',
    label: 'Attendance',
    icon: Clock,
    id: 'nav-attendance',
    subItems: [
      { to: '/attendance/daily', label: 'Daily Attendance', id: 'nav-attendance-daily' },
      { to: '/attendance/monthly', label: 'Monthly Attendance', id: 'nav-attendance-monthly' },
    ]
  },
  { to: '/roaster', label: 'Roster', icon: Wallet, id: 'roaster' },
  { to: '/payroll', label: 'Payroll', icon: DollarSign, id: 'payroll' },
  // { to: '/misreport', label: 'MIS Report', icon: BarChart3, id: 'misReport' }, 
  { to: '/admin-advance', label: 'Admin Advance', icon: Wallet, id: 'admin advance' }
]

export default function Sidebar({ collapsed, setCollapsed, user, onLogout }) {
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const isAttendanceActive = location.pathname.startsWith('/attendance')
  const [attendanceOpen, setAttendanceOpen] = useState(isAttendanceActive)

  useEffect(() => {
    if (isAttendanceActive) {
      setAttendanceOpen(true)
    }
  }, [isAttendanceActive])

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-sm"
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* Toggle Button for Mobile */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="fixed top-4 left-4 z-40 lg:hidden bg-slate-800 text-white p-2 rounded-lg shadow-lg"
      >
        <Menu size={20} />
      </button>

      <aside
        className={`
          fixed top-0 left-0 h-full z-30 flex flex-col
          transition-all duration-300 ease-in-out backdrop-blur-xl shadow-2xl
          ${theme === 'light'
            ? 'bg-gradient-to-b from-white via-slate-50/90 to-indigo-50/80 border-r border-slate-200/90 text-slate-800'
            : 'bg-gradient-to-b from-[#0d0924]/85 to-[#070412]/98 border-r border-violet-500/15 text-slate-100'
          }
          ${collapsed ? '-translate-x-full lg:translate-x-0 lg:w-20' : 'translate-x-0 w-60'}
        `}
      >
        {/* Top Header Logo & Compact Theme Toggle */}
        <div className={`flex items-center justify-between gap-2 px-4 py-4 border-b ${theme === 'light' ? 'border-slate-200' : 'border-violet-500/10'
          }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-md shadow-indigo-500/30 shrink-0">
              HR
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className={`font-bold text-xs leading-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'
                  }`} style={theme === 'dark' ? { textShadow: '0 0 10px rgba(167, 139, 250, 0.5)' } : {}}>
                  HR Management
                </p>
                <p className={`text-[9px] font-medium tracking-wider uppercase ${theme === 'light' ? 'text-indigo-600' : 'text-violet-400/80'
                  }`}>
                  System
                </p>
              </div>
            )}
          </div>

          {/* Compact Top Theme Switcher Button */}
          <button
            onClick={toggleTheme}
            className={`p-1.5 rounded-lg border transition-all duration-300 cursor-pointer shrink-0 ${theme === 'light'
                ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 shadow-sm'
                : 'bg-indigo-950/60 text-amber-300 border-violet-500/30 hover:bg-indigo-900/60 shadow-sm'
              }`}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1.5 scrollbar-thin">
          {navItems.map((item) => {
            const hasSubItems = item.subItems && item.subItems.length > 0
            const Icon = item.icon

            return (
              <div key={item.to} className="space-y-1">
                {hasSubItems ? (
                  <div>
                    <button
                      onClick={() => setAttendanceOpen(!attendanceOpen)}
                      className={`
                        w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-r-lg rounded-l-xs
                        text-sm font-medium transition-all duration-300 cursor-pointer
                        ${isAttendanceActive
                          ? theme === 'light'
                            ? 'bg-indigo-50 text-indigo-700 border-l-[3px] border-indigo-600 shadow-sm'
                            : 'bg-gradient-to-r from-violet-600/20 to-indigo-600/5 text-purple-200 border-l-[3px] border-violet-500 shadow-[inset_0_0_12px_rgba(139,92,246,0.08)]'
                          : theme === 'light'
                            ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            : 'text-slate-400 hover:bg-violet-950/20 hover:text-slate-200'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={18} className={
                          isAttendanceActive
                            ? theme === 'light' ? 'text-indigo-600' : 'text-violet-400 drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]'
                            : theme === 'light' ? 'text-slate-500' : 'text-slate-400'
                        } />
                        {!collapsed && <span>{item.label}</span>}
                      </div>
                      {!collapsed && (
                        attendanceOpen ? (
                          <ChevronDown size={16} className={isAttendanceActive ? (theme === 'light' ? 'text-indigo-600' : 'text-violet-400') : 'text-slate-400'} />
                        ) : (
                          <ChevronRight size={16} className="text-slate-400" />
                        )
                      )}
                    </button>

                    {attendanceOpen && !collapsed && (
                      <div className="pl-8 pr-2 py-1 space-y-1">
                        {item.subItems.map((subItem) => (
                          <NavLink
                            key={subItem.to}
                            to={subItem.to}
                            className={({ isActive }) =>
                              `flex items-center gap-2 px-3 py-2 rounded-r-lg rounded-l-xs text-xs font-medium transition-all duration-300
                              ${isActive
                                ? theme === 'light'
                                  ? 'bg-indigo-100/70 text-indigo-800 border-l-[2px] border-indigo-600 font-semibold'
                                  : 'bg-gradient-to-r from-violet-600/15 to-indigo-600/2 text-purple-200 border-l-[2px] border-violet-500/80 shadow-[inset_0_0_8px_rgba(139,92,246,0.05)]'
                                : theme === 'light'
                                  ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  : 'text-slate-400 hover:bg-violet-950/15 hover:text-slate-200'
                              }`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <span className={`w-1.5 h-1.5 rounded-full ${isActive
                                    ? theme === 'light' ? 'bg-indigo-600' : 'bg-violet-400 shadow-[0_0_6px_rgba(139,92,246,0.6)]'
                                    : theme === 'light' ? 'bg-slate-400' : 'bg-slate-600'
                                  }`} />
                                <span className="truncate">{subItem.label}</span>
                                {isActive && (
                                  <span className={`ml-auto w-1 h-1 rounded-full animate-ping ${theme === 'light' ? 'bg-indigo-600' : 'bg-violet-400'
                                    }`} />
                                )}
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
                      `flex items-center gap-3 px-3 py-2.5 rounded-r-lg rounded-l-xs text-sm font-medium transition-all duration-300
                      ${isActive
                        ? theme === 'light'
                          ? 'bg-indigo-50 text-indigo-700 border-l-[3px] border-indigo-600 shadow-sm'
                          : 'bg-gradient-to-r from-violet-600/20 to-indigo-600/5 text-purple-200 border-l-[3px] border-violet-500 shadow-[inset_0_0_12px_rgba(139,92,246,0.08)]'
                        : theme === 'light'
                          ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          : 'text-slate-400 hover:bg-violet-950/20 hover:text-slate-200'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={18} className={
                          isActive
                            ? theme === 'light' ? 'text-indigo-600' : 'text-violet-400 drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]'
                            : theme === 'light' ? 'text-slate-500' : 'text-slate-400'
                        } />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && isActive && (
                          <span className={`ml-auto w-1.5 h-1.5 rounded-full ${theme === 'light' ? 'bg-indigo-600' : 'bg-violet-400 shadow-[0_0_6px_rgba(139,92,246,0.6)]'
                            }`} />
                        )}
                      </>
                    )}
                  </NavLink>
                )}
              </div>
            )
          })}
        </nav>

        {/* User Profile Section */}
        <div className={`p-4 border-t ${theme === 'light'
            ? 'border-slate-200 bg-slate-100/70'
            : 'border-violet-500/10 bg-indigo-950/15 backdrop-blur-md'
          }`}>
          {collapsed ? (
            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors group cursor-pointer"
              title="Log Out"
            >
              <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-medium group-hover:bg-red-500/20 group-hover:text-red-400 transition-colors ${theme === 'light' ? 'bg-slate-200 border-slate-300 text-slate-700' : 'bg-slate-800 border-violet-500/15 text-slate-300'
                }`}>
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 border border-violet-400/20 flex items-center justify-center text-white text-sm font-semibold shadow-lg shadow-indigo-500/20 shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${theme === 'light' ? 'text-slate-900' : 'text-slate-200'
                    }`} title={user?.name || 'User'}>
                    {user?.name || 'User'}
                  </p>
                  <p className={`text-[10px] truncate font-mono ${theme === 'light' ? 'text-indigo-600' : 'text-violet-400'
                    }`} title={user?.email || ''}>
                    {user?.email || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${theme === 'light'
                    ? 'text-red-600 hover:bg-red-50 border-red-200'
                    : 'text-slate-400 hover:bg-red-500/15 hover:text-red-400 border-red-500/10'
                  }`}
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Collapse Toggle Button (Desktop) */}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className={`hidden lg:flex absolute -right-3 top-20 w-6 h-6 rounded-full items-center justify-center transition-colors shadow-md cursor-pointer z-40 ${theme === 'light'
                ? 'bg-white border border-slate-300 text-slate-600 hover:text-indigo-600 hover:bg-slate-100'
                : 'bg-slate-800 border border-violet-500/20 text-slate-400 hover:text-white hover:bg-indigo-600'
              }`}
          >
            <ChevronRight size={14} />
          </button>
        )}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className={`hidden lg:flex absolute -right-3 top-20 w-6 h-6 rounded-full items-center justify-center transition-colors shadow-md cursor-pointer z-40 ${theme === 'light'
                ? 'bg-white border border-slate-300 text-slate-600 hover:text-indigo-600 hover:bg-slate-100'
                : 'bg-slate-800 border border-violet-500/20 text-slate-400 hover:text-white hover:bg-indigo-600'
              }`}
          >
            <ChevronRight size={14} className="rotate-180" />
          </button>
        )}
      </aside>
    </>
  )
}