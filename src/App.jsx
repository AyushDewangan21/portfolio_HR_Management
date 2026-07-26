import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Employees from './pages/Employees'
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
import { ThemeProvider, useTheme } from './context/ThemeContext'

function MainContent({ collapsed, setCollapsed, user, handleLogout }) {
  const { theme } = useTheme()

  return (
    <div className={`min-h-screen flex relative overflow-hidden transition-colors duration-300 ${
      theme === 'light' ? 'bg-slate-50 text-slate-900' : 'bg-[#070412] text-slate-100'
    }`}>
      {/* Ambient glowing background spheres */}
      {theme === 'light' ? (
        <>
          <div className="absolute top-[-10%] left-[20%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-indigo-200/40 to-purple-200/30 blur-[120px] pointer-events-none z-0" />
          <div className="absolute bottom-[-10%] right-[10%] w-[40vw] h-[40vw] rounded-full bg-gradient-to-br from-sky-200/40 to-indigo-200/30 blur-[100px] pointer-events-none z-0" />
          <div className="absolute top-[40%] left-[-10%] w-[30vw] h-[30vw] rounded-full bg-gradient-to-br from-violet-200/25 to-blue-200/25 blur-[90px] pointer-events-none z-0" />
        </>
      ) : (
        <>
          <div className="absolute top-[-10%] left-[20%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-indigo-500/10 to-purple-600/10 blur-[120px] pointer-events-none z-0" />
          <div className="absolute bottom-[-10%] right-[10%] w-[40vw] h-[40vw] rounded-full bg-gradient-to-br from-fuchsia-500/10 to-pink-500/10 blur-[100px] pointer-events-none z-0" />
          <div className="absolute top-[40%] left-[-10%] w-[30vw] h-[30vw] rounded-full bg-gradient-to-br from-violet-500/5 to-purple-500/5 blur-[90px] pointer-events-none z-0" />
        </>
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main page router container */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out min-w-0 relative z-10 ${
          collapsed ? 'lg:ml-20' : 'lg:ml-60'
        }`}
      >
        <main className="flex-1 overflow-auto min-w-0 scrollbar-thin">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/employees" element={<Employees />} />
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
          </Routes>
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

  if (isPublicRoute) {
    return (
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/register" element={<PublicRegister />} />
          </Routes>
          <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        </BrowserRouter>
      </ThemeProvider>
    )
  }

  if (!user) {
    return (
      <ThemeProvider>
        <Login onLogin={handleLogin} />
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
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
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App