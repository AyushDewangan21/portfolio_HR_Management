import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Employees from './pages/Employees'
import Notifications from './pages/Notifications'
import Performance from './pages/Performance'
import ReportsAnalytics from './pages/ReportsAnalytics'
import RolesPermissions from './pages/RolesPermissions'
import Attendance from './pages/Attendance'
import LeaveManagement from './pages/LeaveManagement'
import Payroll from './pages/Payroll'
import MisReport from './pages/MisReport'
import AdminAdvance from './pages/AdminAdvance'
import Login from './pages/Login'
import { Recruitment, Reports, Settings } from './pages/StubPages'
import { Toaster } from 'react-hot-toast'
import PublicRegister from './pages/PublicRegister'
import JoiningCompany from './pages/JoiningCompany'
import Roaster from './pages/Roaster'
import { ThemeProvider } from './context/ThemeContext'
import FMSDashboard from './pages/fms/FMSDashboard'
import FMSAccounts from './pages/fms/FMSAccounts'
import FMSLedger from './pages/fms/FMSLedger'
import FMSJournal from './pages/fms/FMSJournal'
import FMSInvoices from './pages/fms/FMSInvoices'
import FMSCustomers from './pages/fms/FMSCustomers'
import FMSExpenses from './pages/fms/FMSExpenses'
import FMSVendors from './pages/fms/FMSVendors'
import FMSBanking from './pages/fms/FMSBanking'
import FMSReconciliation from './pages/fms/FMSReconciliation'
import FMSCashManagement from './pages/fms/FMSCashManagement'
import FMSBudgets from './pages/fms/FMSBudgets'
import FMSTaxManagement from './pages/fms/FMSTaxManagement'
import FMSReports from './pages/fms/FMSReports'
import FMSSettings from './pages/fms/FMSSettings'

function MainContent({ collapsed, setCollapsed, user, handleLogout }) {
  const location = useLocation()

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-white text-slate-900">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main page router container */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out min-w-0 relative bg-white ${
          collapsed ? 'lg:ml-20' : 'lg:ml-56'
        }`}
      >
        <main className="flex-1 overflow-auto min-w-0 scrollbar-thin bg-[#f8f9fa]">
          <div key={location.pathname} className="animate-page-enter min-h-full">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/performance" element={<Performance />} />
              <Route path="/reports-analytics" element={<ReportsAnalytics />} />
              <Route path="/roles-permissions" element={<RolesPermissions />} />
              <Route path="/joining-shop" element={<JoiningCompany />} />
              <Route path="/attendance" element={<Navigate to="/attendance/daily" replace />} />
              <Route path="/attendance/daily" element={<Attendance />} />
              <Route path="/attendance/monthly" element={<Attendance />} />
              <Route path="/payroll" element={<Payroll />} />
              <Route path="/leave" element={<LeaveManagement />} />
              <Route path="/recruitment" element={<Recruitment />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/misreport" element={<MisReport />} />
              <Route path="/admin-advance" element={<AdminAdvance />} />
              <Route path="/roaster" element={<Roaster />} />
              <Route path="/fms" element={<Navigate to="/fms/dashboard" replace />} />
              <Route path="/fms/dashboard" element={<FMSDashboard />} />
              <Route path="/fms/accounts" element={<FMSAccounts />} />
              <Route path="/fms/ledger" element={<FMSLedger />} />
              <Route path="/fms/journal" element={<FMSJournal />} />
              <Route path="/fms/invoices" element={<FMSInvoices />} />
              <Route path="/fms/customers" element={<FMSCustomers />} />
              <Route path="/fms/expenses" element={<FMSExpenses />} />
              <Route path="/fms/vendors" element={<FMSVendors />} />
              <Route path="/fms/banking" element={<FMSBanking />} />
              <Route path="/fms/reconciliation" element={<FMSReconciliation />} />
              <Route path="/fms/cash" element={<FMSCashManagement />} />
              <Route path="/fms/budgets" element={<FMSBudgets />} />
              <Route path="/fms/tax" element={<FMSTaxManagement />} />
              <Route path="/fms/reports" element={<FMSReports />} />
              <Route path="/fms/settings" element={<FMSSettings />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  )
}

function App() {
  const [collapsed, setCollapsed] = useState(false)
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('hr_user')
      return savedUser ? JSON.parse(savedUser) : null
    } catch (e) {
      console.error('Error parsing cached user:', e)
      return null
    }
  })

  const handleLogin = (userData) => {
    localStorage.setItem('hr_user', JSON.stringify(userData))
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('hr_user')
    setUser(null)
  }

  const isPublicRoute = window.location.pathname === '/register'

  const toastOptions = {
    duration: 4000,
    style: {
      background: '#ffffff',
      color: '#0f172a',
      border: '1px solid #e2e8f0',
      boxShadow: 'none',
      borderRadius: '10px',
      fontSize: '13px',
    },
  }

  if (isPublicRoute) {
    return (
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/register" element={<PublicRegister />} />
          </Routes>
          <Toaster position="top-right" toastOptions={toastOptions} />
        </BrowserRouter>
      </ThemeProvider>
    )
  }

  if (!user) {
    return (
      <ThemeProvider>
        <Login onLogin={handleLogin} />
        <Toaster position="top-right" toastOptions={toastOptions} />
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider>
      <BrowserRouter>
        <MainContent
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          user={user}
          handleLogout={handleLogout}
        />
        <Toaster position="top-right" toastOptions={toastOptions} />
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
