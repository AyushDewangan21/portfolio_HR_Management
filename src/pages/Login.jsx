import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Mail, Lock, Eye, EyeOff, User, Shield, ChevronDown, Sparkles, LogIn, UserPlus, ArrowRight, Fingerprint } from 'lucide-react'
import { toast } from 'react-hot-toast'

export default function Login({ onLogin }) {
    const [activeTab, setActiveTab] = useState('login')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [mounted, setMounted] = useState(false)

    // Form states
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [role, setRole] = useState('user')

    useEffect(() => {
        setMounted(true)
    }, [])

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
            const { error } = await supabase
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
        <div className="min-h-screen w-full flex items-center justify-center bg-white p-6 relative overflow-hidden text-neutral-900 font-sans">
            {/* Main Content */}
            <div className="w-full max-w-sm relative z-10">
                {/* Logo/Brand Section */}
                <div className="text-center mb-8 animate-card-1">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-neutral-900 text-white mb-3.5 font-bold text-xs tracking-tight animate-login-float">
                        HRFM
                    </div>
                    <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight mb-1">
                        HRFMS
                    </h1>
                    <p className="text-neutral-500 text-xs font-medium">
                        Human Resource & Financial Management System
                    </p>
                    <div className="inline-flex items-center gap-3 mt-3 animate-card-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 text-[10px] font-medium text-neutral-600 transition-transform hover:-translate-y-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
                            HRMS
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 text-[10px] font-medium text-neutral-600 transition-transform hover:-translate-y-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            FMS
                        </span>
                    </div>
                </div>

                {/* Borderless Auth Section */}
                <div className="animate-card-3">
                    {/* Tab Navigation with Sliding Indicator */}
                    <div className="flex relative mb-6 bg-neutral-100/80 p-1 rounded-full">
                        <button
                            onClick={() => {
                                setActiveTab('login')
                                setPassword('')
                            }}
                            className={`flex-1 py-2 text-xs font-semibold transition-colors cursor-pointer relative z-10 rounded-full ${activeTab === 'login'
                                ? 'text-neutral-900'
                                : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-1.5">
                                <LogIn size={14} />
                                Sign In
                            </div>
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('register')
                                setPassword('')
                            }}
                            className={`flex-1 py-2 text-xs font-semibold transition-colors cursor-pointer relative z-10 rounded-full ${activeTab === 'register'
                                ? 'text-neutral-900'
                                : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-1.5">
                                <UserPlus size={14} />
                                Register
                            </div>
                        </button>
                        <div
                            className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white rounded-full transition-transform duration-300 ease-out"
                            style={{ transform: activeTab === 'register' ? 'translateX(100%)' : 'translateX(0%)' }}
                        />
                    </div>

                    {/* Form Content */}
                    <div>
                        {activeTab === 'login' ? (
                            <form key="login-form" onSubmit={handleLoginSubmit} className="space-y-4 animate-tab-enter">
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 placeholder-neutral-400 transition-colors"
                                            placeholder="name@company.com"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-9 pr-10 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 placeholder-neutral-400 transition-colors"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer z-10"
                                        >
                                            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-2.5 rounded-full font-semibold text-xs transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mt-5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white group"
                                >
                                    {loading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            Sign In to HRFMS
                                            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setEmail('admin@gmail.com')
                                        setPassword('123456')
                                        toast.success('Demo admin credentials filled!')
                                    }}
                                    className="w-full py-2.5 px-3 rounded-full border-0 bg-neutral-100/80 hover:bg-neutral-200/70 active:scale-[0.98] text-neutral-700 text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                                >
                                    <Sparkles size={12} className="text-emerald-600" />
                                    Quick Demo Access
                                </button>
                            </form>
                        ) : (
                            <form key="register-form" onSubmit={handleRegisterSubmit} className="space-y-4 animate-tab-enter">
                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        Full Name
                                    </label>
                                    <div className="relative">
                                        <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <input
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 placeholder-neutral-400 transition-colors"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 placeholder-neutral-400 transition-colors"
                                            placeholder="name@company.com"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-9 pr-10 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 placeholder-neutral-400 transition-colors"
                                            placeholder="Min. 6 characters"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer z-10"
                                        >
                                            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        System Role
                                    </label>
                                    <div className="relative">
                                        <Shield size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                                        <select
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                            className="w-full pl-9 pr-8 py-2.5 border-0 rounded-xl focus:outline-none focus:ring-0 text-xs appearance-none bg-neutral-100/80 focus:bg-neutral-100 text-neutral-900 cursor-pointer transition-colors"
                                        >
                                            <option value="user">Employee / Staff (User)</option>
                                            <option value="finance">Finance Analyst (FMS)</option>
                                            <option value="admin">HR & Finance Manager (Admin)</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-2.5 rounded-full font-semibold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mt-5 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white"
                                >
                                    {loading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            Create Account
                                            <ArrowRight size={14} />
                                        </>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center mt-6 animate-card-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-100/70">
                        <Fingerprint size={12} className="text-slate-400" />
                        <p className="text-[11px] text-neutral-500 font-medium">
                            HRFMS Secure Access Portal
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
