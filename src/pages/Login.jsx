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
        <div className="min-h-screen w-full flex items-center justify-center bg-white p-4 relative overflow-hidden text-slate-900 font-sans">
            {/* Main Content */}
            <div className={`w-full max-w-md relative z-10 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                {/* Logo/Brand Section */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-600 text-white mb-4 font-bold text-base">
                        HR
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1">
                        HR Management
                    </h1>
                    <p className="text-slate-500 text-xs font-medium">
                        Streamline your workforce operations
                    </p>
                </div>

                {/* Auth Card */}
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                    {/* Tab Navigation */}
                    <div className="flex border-b border-slate-200 bg-white">
                        <button
                            onClick={() => {
                                setActiveTab('login')
                                setPassword('')
                            }}
                            className={`flex-1 py-3.5 text-xs font-semibold transition-colors cursor-pointer relative ${activeTab === 'login'
                                ? 'text-indigo-600 bg-white'
                                : 'text-slate-500 hover:text-slate-800 bg-slate-50/50'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-1.5">
                                <LogIn size={14} />
                                Sign In
                            </div>
                            {activeTab === 'login' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />
                            )}
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('register')
                                setPassword('')
                            }}
                            className={`flex-1 py-3.5 text-xs font-semibold transition-colors cursor-pointer relative ${activeTab === 'register'
                                ? 'text-indigo-600 bg-white'
                                : 'text-slate-500 hover:text-slate-800 bg-slate-50/50'
                                }`}
                        >
                            <div className="flex items-center justify-center gap-1.5">
                                <UserPlus size={14} />
                                Register
                            </div>
                            {activeTab === 'register' && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />
                            )}
                        </button>
                    </div>

                    {/* Form Content */}
                    <div className="p-6">
                        {activeTab === 'login' ? (
                            <form onSubmit={handleLoginSubmit} className="space-y-4">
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
                                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs bg-white text-slate-900 placeholder-slate-400"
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
                                            className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs bg-white text-slate-900 placeholder-slate-400"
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
                                    className="w-full py-2.5 rounded-lg font-semibold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mt-5 cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white"
                                >
                                    {loading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            Sign In
                                            <ArrowRight size={14} />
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
                                    className="w-full py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                                >
                                    <Sparkles size={12} className="text-indigo-600" />
                                    Quick Demo Access
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleRegisterSubmit} className="space-y-4">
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
                                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs bg-white text-slate-900 placeholder-slate-400"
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
                                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs bg-white text-slate-900 placeholder-slate-400"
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
                                            className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs bg-white text-slate-900 placeholder-slate-400"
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
                                            className="w-full pl-9 pr-8 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 text-xs appearance-none bg-white text-slate-900 cursor-pointer"
                                        >
                                            <option value="user">Employee (User)</option>
                                            <option value="admin">HR Manager (Admin)</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-2.5 rounded-lg font-semibold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mt-5 cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white"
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
                <div className="text-center mt-6">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200">
                        <Fingerprint size={12} className="text-slate-400" />
                        <p className="text-[11px] text-slate-500 font-medium">
                            Secure Access Portal
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
