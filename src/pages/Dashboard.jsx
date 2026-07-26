import { useState, useEffect } from 'react'
import { Users, UserCheck, Clock, UserX, Briefcase, Calendar, TrendingUp, Award, PieChart, Filter, Search, AlertCircle, Eye } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useTheme } from '../context/ThemeContext'

export default function Dashboard() {
    const { theme } = useTheme()
    // Employee stats
    const [totalEmployee, setTotalEmployee] = useState(0)
    const [activeEmployee, setActiveEmployee] = useState(0)
    const [leftEmployee, setLeftEmployee] = useState(0)
    const [inactiveEmployee, setInactiveEmployee] = useState(0)
    const [leaveThisMonth, setLeaveThisMonth] = useState(0)

    // Attendance stats for today
    const [todayAttendance, setTodayAttendance] = useState({
        present: 0,
        absent: 0,
        late: 0,
        halfDay: 0,
        totalPresent: 0,
        totalAbsent: 0
    })

    const [loading, setLoading] = useState(true)
    const getTodayStr = () => {
        const today = new Date()
        const yyyy = today.getFullYear()
        const mm = String(today.getMonth() + 1).padStart(2, '0')
        const dd = String(today.getDate()).padStart(2, '0')
        return `${yyyy}-${mm}-${dd}`
    }

    const [recentEmployees, setRecentEmployees] = useState([])
    const [statusDistribution, setStatusDistribution] = useState([])
    const [selectedDate, setSelectedDate] = useState(getTodayStr())

    // States for unified detailed employees modal and lists
    const [presentEmployeesList, setPresentEmployeesList] = useState([])
    const [absentEmployeesList, setAbsentEmployeesList] = useState([])
    const [lateEmployeesList, setLateEmployeesList] = useState([])
    const [halfDayEmployeesList, setHalfDayEmployeesList] = useState([])
    const [detailModal, setDetailModal] = useState({
        isOpen: false,
        title: '',
        subtitle: '',
        employees: [],
        type: 'Present'
    })

    // Fetch employees on mount
    useEffect(() => {
        fetchEmployees()
    }, [])

    // Fetch attendance whenever selectedDate changes
    useEffect(() => {
        if (selectedDate) {
            fetchAttendanceForDate(selectedDate)
        }
    }, [selectedDate])

    const fetchEmployees = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('employees')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error

            // Calculate statistics
            const total = data?.length || 0
            const active = data?.filter(emp => emp.status === 'Active').length || 0
            const inactive = data?.filter(emp => emp.status === 'Inactive').length || 0
            const left = data?.filter(emp => emp.status === 'Left').length || 0

            // Calculate left this month
            const currentDate = new Date()
            const currentMonth = currentDate.getMonth()
            const currentYear = currentDate.getFullYear()

            const leftThisMonth = data?.filter(emp => {
                if (emp.status !== 'Left') return false
                const leftDate = new Date(emp.updated_at || emp.created_at)
                return leftDate.getMonth() === currentMonth && leftDate.getFullYear() === currentYear
            }).length || 0

            setTotalEmployee(total)
            setActiveEmployee(active)
            setInactiveEmployee(inactive)
            setLeftEmployee(left)
            setLeaveThisMonth(leftThisMonth)

            // Get recent employees (last 5)
            const recent = data?.slice(0, 5) || []
            setRecentEmployees(recent)

            // Calculate status distribution for pie chart
            const statusData = [
                {
                    name: 'Active',
                    count: active,
                    percentage: total ? Math.round((active / total) * 100) : 0,
                    color: '#06d6a0',
                    gradStart: '#06d6a0',
                    gradEnd: '#0ea5e9',
                    bgColor: 'bg-emerald-100',
                    badgeColor: 'bg-emerald-100 text-emerald-700',
                    textColor: 'text-emerald-400'
                },
                {
                    name: 'Inactive',
                    count: inactive,
                    percentage: total ? Math.round((inactive / total) * 100) : 0,
                    color: '#fbbf24',
                    gradStart: '#fbbf24',
                    gradEnd: '#fb923c',
                    bgColor: 'bg-amber-100',
                    badgeColor: 'bg-amber-100 text-amber-700',
                    textColor: 'text-amber-400'
                },
                {
                    name: 'Left',
                    count: left,
                    percentage: total ? Math.round((left / total) * 100) : 0,
                    color: '#f43f5e',
                    gradStart: '#f43f5e',
                    gradEnd: '#c026d3',
                    bgColor: 'bg-rose-100',
                    badgeColor: 'bg-rose-100 text-rose-700',
                    textColor: 'text-rose-400'
                }
            ]
            setStatusDistribution(statusData)

        } catch (error) {
            console.error('Error fetching employees:', error)
        } finally {
            setLoading(false)
        }
    }

    // Fetch attendance statistics for selected date and categorize employees
    const fetchAttendanceForDate = async (targetDate) => {
        const dateStr = targetDate || selectedDate || getTodayStr()
        try {
            // Fetch all active employees
            const { data: activeEmployees, error: empError } = await supabase
                .from('employees')
                .select('employee_id, name_as_per_aadhar, designation, joining_place')
                .eq('status', 'Active')

            if (empError) throw empError

            // Fetch attendance logs for selected date
            const { data: attendanceLogs, error: attError } = await supabase
                .from('attendance_logs')
                .select('status, employee_id, store_name, in_time, late_minute')
                .eq('attendance_date', dateStr)

            if (attError) throw attError

            const logsMap = new Map()
            attendanceLogs?.forEach(log => {
                logsMap.set(log.employee_id, log)
            })

            const presentList = []
            const lateList = []
            const absentList = []
            const halfDayList = []

            activeEmployees?.forEach(emp => {
                const log = logsMap.get(emp.employee_id)
                if (log) {
                    const empWithStore = {
                        ...emp,
                        joining_place: log.store_name || emp.joining_place,
                        in_time: log.in_time,
                        late_minute: log.late_minute,
                        status: log.status
                    }
                    if (log.status === 'Present') {
                        presentList.push(empWithStore)
                    } else if (log.status === 'Late') {
                        lateList.push(empWithStore)
                    } else if (log.status === 'Half Day') {
                        halfDayList.push(empWithStore)
                    } else if (log.status === 'Absent') {
                        absentList.push(empWithStore)
                    } else {
                        presentList.push(empWithStore)
                    }
                } else {
                    const empAbsent = {
                        ...emp,
                        status: 'Absent',
                        in_time: null,
                        late_minute: null
                    }
                    absentList.push(empAbsent)
                }
            })

            setPresentEmployeesList(presentList)
            setLateEmployeesList(lateList)
            setAbsentEmployeesList(absentList)
            setHalfDayEmployeesList(halfDayList)

            setTodayAttendance({
                present: presentList.length + lateList.length,
                late: lateList.length,
                absent: absentList.length,
                halfDay: halfDayList.length,
                totalPresent: presentList.length + lateList.length,
                totalAbsent: absentList.length
            })

        } catch (error) {
            console.error('Error fetching attendance for date:', error)
        }
    }

    const handleCardClick = (type) => {
        let title = ''
        let subtitle = ''
        let employeesList = []

        const dateDisplay = selectedDate === getTodayStr() ? 'today' : selectedDate

        switch (type) {
            case 'Present':
                title = 'Present Employees'
                subtitle = `Employees who marked attendance for ${dateDisplay}`
                employeesList = [...presentEmployeesList, ...lateEmployeesList]
                break
            case 'Late':
                title = 'Late Arrivals'
                subtitle = `Employees who clocked in after 10:10 AM IST for ${dateDisplay}`
                employeesList = lateEmployeesList
                break
            case 'Absent':
                title = 'Absent Employees'
                subtitle = `Active employees who have no attendance record or are marked absent for ${dateDisplay}`
                employeesList = absentEmployeesList
                break
            case 'Half Day':
                title = 'Half Day Employees'
                subtitle = `Employees marked on half day for ${dateDisplay}`
                employeesList = halfDayEmployeesList
                break
            default:
                return
        }

        setDetailModal({
            isOpen: true,
            title,
            subtitle,
            employees: employeesList,
            type
        })
    }

    // Refresh attendance data
    const refreshAttendance = async () => {
        await fetchAttendanceForDate(selectedDate)
        await fetchEmployees()
    }

    const formatTimeIST = (timeStr) => {
        if (!timeStr) return '-'
        try {
            let formatted = timeStr.trim();
            if (formatted.includes('T')) {
                const date = new Date(formatted);
                if (!isNaN(date.getTime())) {
                    return new Intl.DateTimeFormat('en-US', {
                        timeZone: 'Asia/Kolkata',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    }).format(date);
                }
            } else if (formatted.match(/^\d{1,2}:\d{2}(:\d{2})?$/)) {
                const [hStr, mStr] = formatted.split(':');
                const h = parseInt(hStr, 10);
                const ampm = h >= 12 ? 'PM' : 'AM';
                const displayH = h % 12 === 0 ? 12 : h % 12;
                return `${displayH}:${mStr} ${ampm}`;
            }
            return timeStr;
        } catch (e) {
            return timeStr;
        }
    }

    const formatDate = (dateString) => {
        const date = new Date(dateString)
        const now = new Date()
        const diffTime = Math.abs(now - date)
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

        if (diffDays === 0) return 'Today'
        if (diffDays === 1) return 'Yesterday'
        if (diffDays < 7) return `${diffDays} days ago`
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} week ago`
        return `${Math.floor(diffDays / 30)} months ago`
    }

    // Calculate pie chart segments
    const getPieChartGradient = () => {
        const activePercent = statusDistribution[0]?.percentage || 0
        const inactivePercent = statusDistribution[1]?.percentage || 0
        const leftPercent = statusDistribution[2]?.percentage || 0

        if (activePercent === 0 && inactivePercent === 0 && leftPercent === 0) {
            return 'conic-gradient(#e5e7eb 0deg 360deg)'
        }

        let currentAngle = 0
        const segments = []

        if (activePercent > 0) {
            const activeDeg = (activePercent / 100) * 360
            segments.push(`#10b981 ${currentAngle}deg ${currentAngle + activeDeg}deg`)
            currentAngle += activeDeg
        }

        if (inactivePercent > 0) {
            const inactiveDeg = (inactivePercent / 100) * 360
            segments.push(`#f59e0b ${currentAngle}deg ${currentAngle + inactiveDeg}deg`)
            currentAngle += inactiveDeg
        }

        if (leftPercent > 0) {
            const leftDeg = (leftPercent / 100) * 360
            segments.push(`#ef4444 ${currentAngle}deg ${currentAngle + leftDeg}deg`)
            currentAngle += leftDeg
        }

        return `conic-gradient(${segments.join(', ')})`
    }

    // SVG Donut chart helper
    const DonutChart = ({ data, total }) => {
        const size = 220
        const cx = size / 2
        const cy = size / 2
        const outerR = 88
        const innerR = 56
        const gap = 3

        let cumulative = 0
        const segments = data.filter(d => d.count > 0).map(d => {
            const startAngle = (cumulative / total) * 360
            const sliceAngle = (d.count / total) * 360 - gap
            cumulative += (d.count / total) * 360
            return { ...d, startAngle, sliceAngle }
        })

        const polarToXY = (angle, r) => {
            const rad = ((angle - 90) * Math.PI) / 180
            return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
        }

        const describeArc = (startAngle, sliceAngle) => {
            if (sliceAngle >= 359.9) {
                return `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx - 0.001} ${cy - outerR} Z
                        M ${cx} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx - 0.001} ${cy - innerR} Z`
            }
            const s = polarToXY(startAngle, outerR)
            const e = polarToXY(startAngle + sliceAngle, outerR)
            const is = polarToXY(startAngle, innerR)
            const ie = polarToXY(startAngle + sliceAngle, innerR)
            const large = sliceAngle > 180 ? 1 : 0
            return [
                `M ${s.x} ${s.y}`,
                `A ${outerR} ${outerR} 0 ${large} 1 ${e.x} ${e.y}`,
                `L ${ie.x} ${ie.y}`,
                `A ${innerR} ${innerR} 0 ${large} 0 ${is.x} ${is.y}`,
                'Z'
            ].join(' ')
        }

        return (
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <defs>
                    {data.map(d => (
                        <radialGradient key={`grad-${d.name}`} id={`grad-${d.name}`} cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor={d.gradStart || d.color} stopOpacity="1" />
                            <stop offset="100%" stopColor={d.gradEnd || d.color} stopOpacity="0.8" />
                        </radialGradient>
                    ))}
                    <filter id="seg-glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                    <filter id="center-glow" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="8" result="blur" />
                        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                </defs>

                {/* Outer ambient glow ring */}
                <circle cx={cx} cy={cy} r={outerR + 6} fill="none" stroke={theme === 'light' ? 'rgba(99,102,241,0.1)' : 'rgba(139,92,246,0.08)'} strokeWidth="12" />
                <circle cx={cx} cy={cy} r={outerR + 1} fill="none" stroke={theme === 'light' ? 'rgba(99,102,241,0.15)' : 'rgba(139,92,246,0.12)'} strokeWidth="2" />

                {/* Track ring */}
                <circle cx={cx} cy={cy} r={(outerR + innerR) / 2} fill="none" stroke={theme === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.03)'} strokeWidth={outerR - innerR} />

                {segments.length === 0 ? (
                    <circle cx={cx} cy={cy} r={(outerR + innerR) / 2} fill="none" stroke="rgba(139,92,246,0.1)" strokeWidth={outerR - innerR} />
                ) : (
                    segments.map((seg) => (
                        <path
                            key={seg.name}
                            d={describeArc(seg.startAngle, seg.sliceAngle)}
                            fill={`url(#grad-${seg.name})`}
                            filter="url(#seg-glow)"
                            style={{ transition: 'opacity 0.4s' }}
                            className="hover:opacity-80 cursor-pointer"
                        />
                    ))
                )}

                {/* Center disc */}
                <circle cx={cx} cy={cy} r={innerR - 3} fill={theme === 'light' ? '#ffffff' : '#070412'} />
                <circle cx={cx} cy={cy} r={innerR - 3} fill={theme === 'light' ? 'rgba(99,102,241,0.04)' : 'rgba(139,92,246,0.06)'} />

                {/* Center text */}
                <text x={cx} y={cy - 10} textAnchor="middle" fill={theme === 'light' ? '#0f172a' : 'white'} fontSize="28" fontWeight="900" fontFamily="system-ui, sans-serif">{total}</text>
                <text x={cx} y={cy + 8} textAnchor="middle" fill={theme === 'light' ? '#4f46e5' : 'rgba(167,139,250,0.6)'} fontSize="8" fontFamily="system-ui" letterSpacing="3" fontWeight="600">EMPLOYEES</text>
            </svg>
        )
    }

    const StatCard = ({ icon: Icon, title, value, accentColor, glowClass, subtext, onClick, delay = '' }) => (
        <div
            onClick={onClick}
            className={`relative glass-card p-5 border ${delay} group ${onClick ? 'cursor-pointer' : ''
                } overflow-hidden transition-all duration-300 ${theme === 'light' ? 'bg-white/90 border-slate-200/90 shadow-sm' : 'border-white/8'
                }`}
            style={{
                background: theme === 'light' ? 'linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)' : `linear-gradient(145deg, rgba(15,10,40,0.9) 0%, rgba(13,9,36,0.6) 100%)`,
                boxShadow: theme === 'light' ? `0 0 0 1px ${accentColor}30, 0 4px 20px rgba(148,163,184,0.12)` : `0 0 0 1px ${accentColor}22, 0 4px 24px rgba(0,0,0,0.5)`
            }}
        >
            {/* Ambient glow blob */}
            <div
                className="absolute -top-4 -right-4 w-20 h-20 rounded-full blur-2xl pointer-events-none"
                style={{ background: accentColor, opacity: theme === 'light' ? 0.12 : 0.18 }}
            />
            {/* Top accent bar */}
            <div
                className="absolute top-0 left-0 right-0 h-[2px] rounded-t-2xl"
                style={{ background: `linear-gradient(90deg, ${accentColor}, transparent)` }}
            />

            <div className="flex items-start justify-between mb-4">
                <div
                    className="p-2.5 rounded-xl"
                    style={{
                        background: accentColor + '18',
                        border: `1px solid ${accentColor}30`,
                        color: accentColor,
                        boxShadow: `0 0 12px ${accentColor}25`
                    }}
                >
                    <Icon size={20} />
                </div>
                {onClick && (
                    <span
                        className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full group-hover:opacity-100 opacity-60 transition-opacity"
                        style={{ background: accentColor + '15', color: accentColor, border: `1px solid ${accentColor}25` }}
                    >
                        View
                    </span>
                )}
            </div>
            <div>
                <h3
                    className="text-4xl font-black tracking-tight mb-1"
                    style={{ color: theme === 'light' ? '#0f172a' : '#ffffff', fontVariantNumeric: 'tabular-nums', textShadow: theme === 'dark' ? `0 0 20px ${accentColor}40` : 'none' }}
                >
                    {value}
                </h3>
                <p className="text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: accentColor }}>
                    {title}
                </p>
                {subtext && (
                    <p className="text-[11px] font-medium leading-relaxed" style={{ color: theme === 'light' ? '#475569' : '#cbd5e1' }}>{subtext}</p>
                )}
            </div>
            {/* Hover bottom glow line */}
            <div
                className="absolute bottom-0 left-0 h-[2px] w-0 group-hover:w-full transition-all duration-500 rounded-b-2xl"
                style={{ background: `linear-gradient(90deg, ${accentColor}, transparent)` }}
            />
        </div>
    )

    return (
        <div className="px-8 py-6 mesh-surface min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div className="animate-fade-in-up">
                    <div className="flex items-center gap-3 mb-1">
                        <div className={`p-2 rounded-xl border ${theme === 'light' ? 'bg-indigo-50 border-indigo-200 text-indigo-600 shadow-sm' : 'glow-icon-violet text-violet-400'
                            }`}>
                            <PieChart size={18} className={theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} />
                        </div>
                        <h1 className={`text-2xl font-black tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'
                            }`} style={theme === 'dark' ? { color: '#ffffff', textShadow: '0 0 20px rgba(167, 139, 250, 0.6)' } : {}}>Dashboard</h1>
                    </div>
                    <p className={`text-xs font-semibold ml-11 tracking-wide ${theme === 'light' ? 'text-slate-600' : 'text-slate-200'
                        }`} style={theme === 'dark' ? { color: '#e2e8f0' } : {}}>Live HR intelligence — updated in real time</p>
                </div>
                <div className="text-right animate-fade-in-up stagger-2 flex items-center gap-2">
                    <div className={`relative flex items-center glass-card px-3 py-1.5 rounded-xl border transition-all shadow-sm ${theme === 'light' ? 'bg-white border-slate-300 text-slate-900' : 'border-violet-500/30 hover:border-violet-500/50'
                        }`}>
                        <Calendar size={15} className={`${theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} mr-2 shrink-0 pointer-events-none`} />
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className={`bg-transparent text-xs font-bold outline-none cursor-pointer ${theme === 'light' ? 'text-slate-900' : 'text-white scheme-dark'
                                }`}
                        />
                        {selectedDate !== getTodayStr() && (
                            <button
                                type="button"
                                onClick={() => setSelectedDate(getTodayStr())}
                                className={`ml-2 text-[10px] px-1.5 py-0.5 rounded font-semibold transition-colors cursor-pointer ${theme === 'light' ? 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700' : 'bg-violet-500/20 hover:bg-violet-500/30 text-violet-300'
                                    }`}
                                title="Reset to Today"
                            >
                                Today
                            </button>
                        )}
                    </div>
                    <button
                        onClick={refreshAttendance}
                        className={`text-xs px-3 py-2 rounded-xl cursor-pointer font-semibold flex items-center gap-1.5 transition-all shadow-sm ${theme === 'light'
                                ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm'
                                : 'btn-secondary text-slate-200'
                            }`}
                    >
                        <span className="text-sm">↻</span> Refresh
                    </button>
                </div>
            </div>

            {/* Loading State */}
            {loading ? (
                <div className="flex justify-center items-center py-24">
                    <div className="flex flex-col items-center gap-4">
                        <div className={`w-12 h-12 rounded-full border-2 border-t-indigo-500 animate-spin ${theme === 'light' ? 'border-indigo-200' : 'border-violet-500/20 border-t-violet-500'
                            }`} />
                        <p className={`text-sm ${theme === 'light' ? 'text-slate-600' : 'text-slate-500'}`}>Loading dashboard data...</p>
                    </div>
                </div>
            ) : (
                <>
                    {/* Attendance stats section */}
                    <div className="mb-7">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="live-dot" />
                            <span className={`text-[11px] font-black uppercase tracking-widest ${theme === 'light' ? 'text-indigo-900' : 'text-violet-300'
                                }`}>
                                {selectedDate === getTodayStr() ? "Today's Attendance" : `Attendance for ${selectedDate}`}
                            </span>
                            <div className={`flex-1 h-px ${theme === 'light' ? 'bg-slate-200' : 'bg-gradient-to-r from-violet-500/30 to-transparent'
                                }`} />
                            <span className={`text-[11px] font-bold font-mono ${theme === 'light' ? 'text-slate-600' : 'text-white'
                                }`}>
                                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard
                                icon={UserCheck}
                                title="Present"
                                value={todayAttendance.present}
                                accentColor={theme === 'light' ? '#059669' : '#06d6a0'}
                                glowClass="glow-icon-green"
                                subtext={`${presentEmployeesList.length} on-time · ${lateEmployeesList.length} late arrivals`}
                                onClick={() => handleCardClick('Present')}
                                delay="stagger-1"
                            />
                            <StatCard
                                icon={Clock}
                                title="Late Arrivals"
                                value={todayAttendance.late}
                                accentColor={theme === 'light' ? '#ea580c' : '#fb923c'}
                                glowClass="glow-icon-orange"
                                subtext="Clocked in after 10:10 AM"
                                onClick={() => handleCardClick('Late')}
                                delay="stagger-2"
                            />
                            <StatCard
                                icon={UserX}
                                title="Absent"
                                value={todayAttendance.absent}
                                accentColor={theme === 'light' ? '#e11d48' : '#f43f5e'}
                                glowClass="glow-icon-red"
                                subtext={selectedDate === getTodayStr() ? "No attendance log for today" : `No attendance log for ${selectedDate}`}
                                onClick={() => handleCardClick('Absent')}
                                delay="stagger-3"
                            />
                            <StatCard
                                icon={AlertCircle}
                                title="Half Day"
                                value={todayAttendance.halfDay}
                                accentColor={theme === 'light' ? '#d97706' : '#fbbf24'}
                                glowClass="glow-icon-yellow"
                                subtext="Marked on half-day status"
                                onClick={() => handleCardClick('Half Day')}
                                delay="stagger-4"
                            />
                        </div>
                    </div>

                    {/* Donut Chart + Recent Joiners */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-7">
                        {/* Donut Chart Card */}
                        <div className={`lg:col-span-2 glass-card p-6 rounded-2xl border animate-fade-in-up stagger-1 ${theme === 'light' ? 'bg-white/90 border-slate-200/90 shadow-sm text-slate-800' : 'border-violet-500/20'
                            }`}>
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2.5">
                                    <div className={`p-1.5 rounded-lg ${theme === 'light' ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'glow-icon-violet text-violet-400'
                                        }`}>
                                        <PieChart size={15} />
                                    </div>
                                    <div>
                                        <h2 className={`text-sm font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-900' : 'text-white'
                                            }`}>Workforce Status</h2>
                                        <p className={`text-[11px] font-medium ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'
                                            }`}>Employee distribution overview</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {statusDistribution.map(s => (
                                        <span
                                            key={s.name}
                                            className="text-[10px] px-2.5 py-1 rounded-full font-bold"
                                            style={{
                                                background: s.color + (theme === 'light' ? '20' : '18'),
                                                color: s.color,
                                                border: `1px solid ${s.color}35`,
                                                textShadow: theme === 'dark' ? `0 0 8px ${s.color}80` : 'none'
                                            }}
                                        >
                                            {s.name}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {totalEmployee > 0 ? (
                                <div className="flex flex-col lg:flex-row items-center gap-8">
                                    {/* SVG Donut */}
                                    <div className="relative shrink-0 flex items-center justify-center">
                                        <DonutChart data={statusDistribution} total={totalEmployee} />
                                    </div>

                                    {/* Legend with progress bars */}
                                    <div className="flex-1 space-y-5 w-full">
                                        {statusDistribution.map((status) => (
                                            <div key={status.name}>
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <div
                                                            className="w-2.5 h-2.5 rounded-full"
                                                            style={{
                                                                background: `linear-gradient(135deg, ${status.gradStart || status.color}, ${status.gradEnd || status.color})`,
                                                                boxShadow: theme === 'dark' ? `0 0 10px ${status.color}99` : 'none'
                                                            }}
                                                        />
                                                        <span className={`text-xs font-black uppercase tracking-widest ${theme === 'light' ? 'text-slate-800' : 'text-slate-100'
                                                            }`}>{status.name}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            className="text-xl font-black"
                                                            style={{ color: status.color, fontVariantNumeric: 'tabular-nums', textShadow: theme === 'dark' ? `0 0 15px ${status.color}60` : 'none' }}
                                                        >
                                                            {status.count}
                                                        </span>
                                                        <span
                                                            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                                            style={{ background: status.color + '18', color: status.color, border: `1px solid ${status.color}30` }}
                                                        >
                                                            {status.percentage}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className={`h-2 rounded-full overflow-hidden ${theme === 'light' ? 'bg-slate-100' : 'bg-white/5'
                                                    }`}>
                                                    <div
                                                        className="h-full rounded-full transition-all duration-1000"
                                                        style={{
                                                            width: `${status.percentage}%`,
                                                            background: `linear-gradient(90deg, ${status.gradStart || status.color}, ${status.gradEnd || status.color})`,
                                                            boxShadow: theme === 'dark' ? `0 0 10px ${status.color}80` : 'none'
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}

                                        {/* Mini stat strip */}
                                        <div className={`mt-4 pt-4 border-t grid grid-cols-3 gap-3 ${theme === 'light' ? 'border-slate-200' : 'border-violet-500/10'
                                            }`}>
                                            {[
                                                { label: 'Active Rate', value: `${totalEmployee ? Math.round((activeEmployee / totalEmployee) * 100) : 0}%`, color: theme === 'light' ? '#059669' : '#06d6a0' },
                                                { label: 'Inactive', value: `${totalEmployee ? Math.round((inactiveEmployee / totalEmployee) * 100) : 0}%`, color: theme === 'light' ? '#d97706' : '#fbbf24' },
                                                { label: 'Retention', value: `${totalEmployee ? Math.round(((totalEmployee - leftEmployee) / totalEmployee) * 100) : 0}%`, color: theme === 'light' ? '#4f46e5' : '#818cf8' },
                                            ].map(item => (
                                                <div
                                                    key={item.label}
                                                    className="p-3 text-center rounded-xl"
                                                    style={{
                                                        background: item.color + (theme === 'light' ? '12' : '0d'),
                                                        border: `1px solid ${item.color}25`
                                                    }}
                                                >
                                                    <p className={`text-[10px] uppercase tracking-widest mb-1.5 font-bold ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'
                                                        }`}>{item.label}</p>
                                                    <p className="text-xl font-black" style={{ color: item.color, textShadow: theme === 'dark' ? `0 0 12px ${item.color}60` : 'none' }}>{item.value}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-16">
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${theme === 'light' ? 'bg-indigo-50 text-indigo-600' : 'glow-icon-violet text-violet-400'
                                        }`}>
                                        <PieChart size={28} className={theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} />
                                    </div>
                                    <p className={`font-medium ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>No employee data available</p>
                                    <p className="text-slate-400 text-xs mt-1">Add employees to see distribution</p>
                                </div>
                            )}
                        </div>

                        {/* Recent Joiners */}
                        <div className={`glass-card p-5 rounded-2xl border animate-fade-in-up stagger-2 flex flex-col ${theme === 'light' ? 'bg-white/90 border-slate-200/90 shadow-sm' : 'border-violet-500/20'
                            }`}>
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-2">
                                    <div className={`p-1.5 rounded-lg ${theme === 'light' ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'glow-icon-violet text-violet-400'
                                        }`}>
                                        <Calendar size={15} />
                                    </div>
                                    <div>
                                        <h2 className={`text-sm font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-900' : 'text-white'
                                            }`}>Recent Joiners</h2>
                                        <p className={`text-[10px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Latest 5 employees</p>
                                    </div>
                                </div>
                                <span className={`text-[10px] px-2 py-1 rounded-full font-semibold border ${theme === 'light' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                                    }`}>
                                    {recentEmployees.length} shown
                                </span>
                            </div>
                            <div className="space-y-2.5 flex-1">
                                {recentEmployees.length > 0 ? (
                                    recentEmployees.map((emp, i) => (
                                        <div
                                            key={emp.id}
                                            className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all group ${theme === 'light'
                                                    ? 'bg-slate-50/80 border-slate-200/80 hover:bg-indigo-50/70 hover:border-indigo-200'
                                                    : 'bg-white/3 border-white/5 hover:border-violet-500/25 hover:bg-violet-500/5'
                                                }`}
                                            style={{ animationDelay: `${i * 0.07}s` }}
                                        >
                                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-black shrink-0 avatar-ring group-hover:scale-105 transition-transform">
                                                {emp.name_as_per_aadhar?.charAt(0) || '?'}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className={`text-xs font-black truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'
                                                    }`}>{emp.name_as_per_aadhar}</p>
                                                <p className={`text-[10px] font-semibold truncate ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'
                                                    }`}>{emp.designation || 'Employee'}</p>
                                            </div>
                                            <span className={`badge-chip shrink-0 ${emp.status === 'Active' ? 'badge-active' :
                                                    emp.status === 'Inactive' ? 'badge-inactive' : 'badge-left'
                                                }`}>
                                                {emp.status}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 text-slate-500">
                                        <Calendar size={24} className="mb-2 text-slate-400" />
                                        <p className="text-sm">No recent joiners</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Workforce Summary — bottom cards */}
                    <div className="flex items-center gap-3 mb-4">
                        <span className={`text-[11px] font-black uppercase tracking-widest ${theme === 'light' ? 'text-indigo-900' : 'text-violet-300'
                            }`}>Workforce Summary</span>
                        <div className={`flex-1 h-px ${theme === 'light' ? 'bg-slate-200' : 'bg-gradient-to-r from-violet-500/30 to-transparent'
                            }`} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-6">
                        {[
                            {
                                icon: TrendingUp,
                                label: 'Total Employees',
                                value: totalEmployee,
                                note: `${activeEmployee} currently active`,
                                tag: 'This Year',
                                color: theme === 'light' ? '#4f46e5' : '#818cf8',
                                grad: 'linear-gradient(135deg, #818cf8, #6366f1)',
                            },
                            {
                                icon: Award,
                                label: 'Active Employees',
                                value: activeEmployee,
                                note: `${totalEmployee ? Math.round((activeEmployee / totalEmployee) * 100) : 0}% of total workforce`,
                                tag: 'Current',
                                color: theme === 'light' ? '#059669' : '#06d6a0',
                                grad: 'linear-gradient(135deg, #06d6a0, #0ea5e9)',
                            },
                            {
                                icon: UserX,
                                label: 'Absent Today',
                                value: todayAttendance.absent,
                                note: `${Math.round((todayAttendance.absent / (activeEmployee || 1)) * 100)}% of active workforce`,
                                tag: 'Today',
                                color: theme === 'light' ? '#e11d48' : '#f43f5e',
                                grad: 'linear-gradient(135deg, #f43f5e, #c026d3)',
                            },
                        ].map((item, i) => (
                            <div
                                key={item.label}
                                className={`relative p-5 overflow-hidden group transition-all duration-300 rounded-2xl border ${theme === 'light' ? 'bg-white/90 border-slate-200/90 shadow-sm' : 'border-white/8'
                                    }`}
                                style={{
                                    background: theme === 'light' ? 'linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)' : 'linear-gradient(145deg, rgba(15,10,40,0.95) 0%, rgba(13,9,36,0.7) 100%)',
                                    border: `1px solid ${item.color}${theme === 'light' ? '30' : '25'}`,
                                    boxShadow: theme === 'light' ? `0 4px 20px rgba(148,163,184,0.12)` : `0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)`
                                }}
                            >
                                {/* Ambient blob */}
                                <div
                                    className="absolute -bottom-6 -right-6 w-28 h-28 rounded-full blur-3xl pointer-events-none"
                                    style={{ background: item.color, opacity: theme === 'light' ? 0.1 : 0.12 }}
                                />
                                {/* Top gradient bar */}
                                <div
                                    className="absolute top-0 left-0 right-0 h-[2px] rounded-t-2xl"
                                    style={{ background: item.grad }}
                                />

                                <div className="flex items-start justify-between mb-5">
                                    <div
                                        className="p-2.5 rounded-xl"
                                        style={{
                                            background: item.color + '18',
                                            border: `1px solid ${item.color}30`,
                                            color: item.color,
                                            boxShadow: `0 0 12px ${item.color}25`
                                        }}
                                    >
                                        <item.icon size={20} />
                                    </div>
                                    <span
                                        className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                                        style={{ background: item.color + '18', color: item.color, border: `1px solid ${item.color}30` }}
                                    >
                                        {item.tag}
                                    </span>
                                </div>
                                <p
                                    className="text-5xl font-black mb-1"
                                    style={{ color: theme === 'light' ? '#0f172a' : '#fff', fontVariantNumeric: 'tabular-nums', textShadow: theme === 'dark' ? `0 0 25px ${item.color}50` : 'none' }}
                                >
                                    {item.value}
                                </p>
                                <p className="text-[11px] font-black uppercase tracking-widest mb-3" style={{ background: item.grad, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                    {item.label}
                                </p>
                                <div className={`pt-3 border-t ${theme === 'light' ? 'border-slate-200' : 'border-white/10'}`}>
                                    <p className={`text-[11px] font-semibold ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'}`}>{item.note}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* Detailed Employees Modal */}
            {detailModal.isOpen && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDetailModal({ ...detailModal, isOpen: false })}>
                    <div className={`glass-card max-w-4xl w-full max-h-[80vh] shadow-2xl rounded-2xl overflow-hidden flex flex-col ${theme === 'light' ? 'bg-white border border-slate-200 text-slate-900' : 'bg-gradient-to-b from-[#0a0620] to-[#070412] border border-violet-500/20 text-white'
                        }`}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className={`flex justify-between items-center p-5 border-b ${theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-[#0a0620]/80 border-violet-500/15'
                            }`}>
                            <div>
                                <h3 className={`text-lg font-black flex items-center gap-2 ${theme === 'light' ? 'text-slate-900' : 'text-white'
                                    }`}>
                                    {(() => {
                                        switch (detailModal.type) {
                                            case 'Present': return <UserCheck size={20} className={theme === 'light' ? 'text-emerald-600' : 'text-emerald-400'} />;
                                            case 'Late': return <Clock size={20} className={theme === 'light' ? 'text-amber-600' : 'text-orange-400'} />;
                                            case 'Absent': return <UserX size={20} className={theme === 'light' ? 'text-rose-600' : 'text-rose-400'} />;
                                            case 'Half Day': return <AlertCircle size={20} className={theme === 'light' ? 'text-amber-600' : 'text-yellow-400'} />;
                                            default: return <UserCheck size={20} className={theme === 'light' ? 'text-indigo-600' : 'text-violet-400'} />;
                                        }
                                    })()}
                                    {detailModal.title}
                                    <span className={`text-xs font-semibold ml-2 font-mono ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'
                                        }`}>
                                        ({detailModal.employees.length} employees)
                                    </span>
                                </h3>
                                <p className={`text-xs mt-1 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {detailModal.subtitle}
                                </p>
                            </div>
                            <button
                                onClick={() => setDetailModal({ ...detailModal, isOpen: false })}
                                className={`p-2 rounded-lg transition-colors cursor-pointer ${theme === 'light' ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-white/10 text-slate-400 hover:text-white'
                                    }`}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 overflow-y-auto max-h-[60vh] flex-1">
                            {detailModal.employees.length === 0 ? (
                                <div className="text-center py-12">
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border ${theme === 'light' ? 'bg-slate-100 border-slate-200' : 'bg-white/5 border-white/10'
                                        }`}>
                                        <Users size={32} className={theme === 'light' ? 'text-slate-400' : 'text-slate-500'} />
                                    </div>
                                    <p className={`text-base font-bold ${theme === 'light' ? 'text-slate-800' : 'text-slate-300'}`}>No employees to show</p>
                                    <p className={`text-xs mt-1 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>There are no records matching this category today.</p>
                                </div>
                            ) : (
                                <div className={`overflow-x-auto border rounded-xl ${theme === 'light' ? 'border-slate-200' : 'border-white/5'
                                    }`}>
                                    <table className="w-full text-xs">
                                        <thead>
                                            <tr className={`border-b ${theme === 'light' ? 'bg-slate-100 border-slate-200 text-indigo-900' : 'bg-[#0f1028]/95 border-white/10'
                                                }`}>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">#</th>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Employee ID</th>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Employee Name</th>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Designation</th>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Store</th>
                                                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Attendance Details</th>
                                            </tr>
                                        </thead>
                                        <tbody className={theme === 'light' ? 'divide-y divide-slate-200' : 'divide-y divide-white/5'}>
                                            {detailModal.employees.map((emp, index) => (
                                                <tr
                                                    key={emp.employee_id}
                                                    className={`transition-colors border-b ${theme === 'light' ? 'hover:bg-indigo-50/70 border-slate-200' : 'hover:bg-violet-500/10 border-white/5'
                                                        }`}
                                                >
                                                    <td className="px-4 py-3 text-slate-500 font-mono text-[10px]">{index + 1}</td>
                                                    <td className={`px-4 py-3 font-mono text-xs font-semibold ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'
                                                        }`}>{emp.employee_id}</td>
                                                    <td className={`px-4 py-3 font-bold ${theme === 'light' ? 'text-slate-900' : 'text-white'
                                                        }`}>{emp.name_as_per_aadhar}</td>
                                                    <td className={theme === 'light' ? 'px-4 py-3 text-slate-600' : 'px-4 py-3 text-slate-400'}>{emp.designation || '-'}</td>
                                                    <td className={theme === 'light' ? 'px-4 py-3 text-slate-600' : 'px-4 py-3 text-slate-400'}>{emp.joining_place || '-'}</td>
                                                    <td className="px-4 py-3">
                                                        {(() => {
                                                            const currentStatus = emp.status || detailModal.type;
                                                            if (currentStatus === 'Late') {
                                                                return (
                                                                    <div className="flex flex-col">
                                                                        <span className="text-xs text-orange-300 font-bold flex items-center gap-1">
                                                                            <Clock size={12} />
                                                                            Late ({emp.late_minute || 0} mins)
                                                                        </span>
                                                                        {emp.in_time && (
                                                                            <span className="text-[10px] text-slate-500 font-mono">
                                                                                In: {formatTimeIST(emp.in_time)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            } else if (currentStatus === 'Present') {
                                                                return (
                                                                    <div className="flex flex-col">
                                                                        <span className="text-xs text-emerald-300 font-bold flex items-center gap-1">
                                                                            <UserCheck size={12} />
                                                                            Present
                                                                        </span>
                                                                        {emp.in_time && (
                                                                            <span className="text-[10px] text-slate-500 font-mono">
                                                                                In: {formatTimeIST(emp.in_time)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            } else if (currentStatus === 'Half Day') {
                                                                return (
                                                                    <span className="text-xs text-yellow-300 font-bold flex items-center gap-1">
                                                                        <AlertCircle size={12} />
                                                                        Half Day
                                                                    </span>
                                                                );
                                                            } else {
                                                                return (
                                                                    <span className="text-xs text-rose-300 font-bold flex items-center gap-1">
                                                                        <UserX size={12} />
                                                                        Absent
                                                                    </span>
                                                                );
                                                            }
                                                        })()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className={`p-4 border-t flex justify-end ${theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-[#0a0620]/80 border-violet-500/15'
                            }`}>
                            <button
                                onClick={() => setDetailModal({ ...detailModal, isOpen: false })}
                                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${theme === 'light' ? 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300' : 'btn-secondary text-slate-200'
                                    }`}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}