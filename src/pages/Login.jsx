import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Mail, Lock, Eye, EyeOff, User, Shield, ChevronDown, Sparkles, LogIn, UserPlus } from 'lucide-react'
import { toast } from 'react-hot-toast'

export default function Login({ onLogin }) {
    const [activeTab, setActiveTab] = useState('login')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)

    // Form states
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [role, setRole] = useState('user')

    const handleLoginSubmit = async (e) => {
        e.preventDefault()
        if (!email || !password) {
            toast.error('Please fill in all fields')
            return
        }

        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('email', email.trim().toLowerCase())
                .maybeSingle()

            if (error) throw error

            if (!data) {
                toast.error('Account not found. Please register.')
                setLoading(false)
                return
            }

            if (data.password !== password) {
                toast.error('Incorrect password')
                setLoading(false)
                return
            }

            toast.success(`Welcome back, ${data.name}!`)
            onLogin(data)
        } catch (err) {
            console.error('Login error:', err)
            toast.error(err.message || 'Failed to sign in. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleRegisterSubmit = async (e) => {
        e.preventDefault()
        if (!name || !email || !password) {
            toast.error('Please fill in all fields')
            return
        }

        if (password.length < 6) {
            toast.error('Password must be at least 6 characters')
            return
        }

        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('users')
                .insert([
                    {
                        name: name.trim(),
                        email: email.trim().toLowerCase(),
                        password: password,
                        role: role
                    }
                ])
                .select()
                .single()

            if (error) {
                if (error.code === '23505') {
                    toast.error('Email is already registered')
                } else {
                    throw error
                }
                setLoading(false)
                return
            }

            toast.success('Registration successful! You can now log in.')
            setName('')
            setPassword('')
            setActiveTab('login')
        } catch (err) {
            console.error('Registration error:', err)
            toast.error(err.message || 'Failed to register. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#070412] p-4 relative overflow-hidden text-slate-200">
            {/* Ambient Background Glows */}
            <div className="absolute top-[-20%] left-[-20%] w-[60vw] h-[60vw] rounded-full bg-gradient-to-br from-indigo-500/10 to-purple-600/10 blur-[130px] pointer-events-none z-0" />
            <div className="absolute bottom-[-20%] right-[-20%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-fuchsia-500/10 to-pink-500/10 blur-[110px] pointer-events-none z-0" />
            
            <div className="w-full max-w-md relative z-10">
                {/* Logo/Brand Section */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30 mb-4 animate-pulse">
                        <Sparkles size={32} />
                    </div>
                    <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-100 to-indigo-200 tracking-tight">
                        HR Management System
                    </h1>
                    <p className="text-violet-400/80 text-sm mt-2">Manage attendance, payroll & operations</p>
                </div>

                {/* Auth Card */}
                <div className="glass-card rounded-2xl overflow-hidden">
                    {/* Tab Navigation */}
                    <div className="flex border-b border-violet-500/15 bg-[#0d0924]/40">
                        <button
                            onClick={() => {
                                setActiveTab('login')
                                setPassword('')
                            }}
                            className={`flex-1 py-3.5 text-sm font-medium transition-all duration-300 cursor-pointer ${activeTab === 'login'
                                ? 'text-violet-400 border-b-2 border-violet-500 bg-violet-500/5'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-violet-500/2'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-2">
                                <LogIn size={16} />
                                Sign In
                            </div>
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('register')
                                setPassword('')
                            }}
                            className={`flex-1 py-3.5 text-sm font-medium transition-all duration-300 cursor-pointer ${activeTab === 'register'
                                ? 'text-violet-400 border-b-2 border-violet-500 bg-violet-500/5'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-violet-500/2'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-2">
                                <UserPlus size={16} />
                                Register
                            </div>
                        </button>
                    </div>

                    {/* Form Content */}
                    <div className="p-6 md:p-8">
                        {activeTab === 'login' ? (
                            <form onSubmit={handleLoginSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm bg-slate-900/30 text-white placeholder-slate-500 transition-all duration-300"
                                            placeholder="name@company.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-9 pr-9 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm bg-slate-900/30 text-white placeholder-slate-500 transition-all duration-300"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full btn-primary py-2.5 rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6 cursor-pointer"
                                >
                                    {loading ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        'Sign In'
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setEmail('admin@gmail.com')
                                        setPassword('123456')
                                        toast.success('Demo admin credentials filled!')
                                    }}
                                    className="w-full py-2 px-3 rounded-lg border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer mt-3"
                                >
                                    <Sparkles size={14} className="text-violet-400" />
                                    Fill Demo Admin (admin@gmail.com)
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleRegisterSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        Full Name
                                    </label>
                                    <div className="relative">
                                        <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <input
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm bg-slate-900/30 text-white placeholder-slate-500 transition-all duration-300"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm bg-slate-900/30 text-white placeholder-slate-500 transition-all duration-300"
                                            placeholder="name@company.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-9 pr-9 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm bg-slate-900/30 text-white placeholder-slate-500 transition-all duration-300"
                                            placeholder="Min. 6 characters"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                        System Role
                                    </label>
                                    <div className="relative">
                                        <Shield size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-400/70" />
                                        <select
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                            className="w-full pl-9 pr-8 py-2 border border-violet-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 text-sm appearance-none bg-slate-900/40 text-white transition-all duration-300"
                                        >
                                            <option value="user" className="bg-[#0f0b29] text-slate-200">Employee (User)</option>
                                            <option value="admin" className="bg-[#0f0b29] text-slate-200">HR Manager (Admin)</option>
                                        </select>
                                        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full btn-primary py-2.5 rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6 cursor-pointer"
                                >
                                    {loading ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        'Create Account'
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center mt-6">
                    <p className="text-xs text-violet-400/50 font-mono tracking-wider">
                        Secure Access Portal &bull; HR Management System
                    </p>
                </div>
            </div>
        </div>
    )
}