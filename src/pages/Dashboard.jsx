import { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import {
    Users, UserCheck, Clock, UserX, Calendar, AlertCircle,
    Search, MoreVertical, TrendingUp, BarChart2, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
    // Employee stats
    const [totalEmployee, setTotalEmployee] = useState(0)
    const [activeEmployee, setActiveEmployee] = useState(0)
    const [leftEmployee, setLeftEmployee] = useState(0)
    const [inactiveEmployee, setInactiveEmployee] = useState(0)

    // Attendance stats for selected date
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

    // Lists for detail modal & right-hand directory table
    const [presentEmployeesList, setPresentEmployeesList] = useState([])
    const [absentEmployeesList, setAbsentEmployeesList] = useState([])
    const [lateEmployeesList, setLateEmployeesList] = useState([])
    const [halfDayEmployeesList, setHalfDayEmployeesList] = useState([])

    // 14-day trend data
    const [trendData, setTrendData] = useState([])
    const [chartType, setChartType] = useState('line') // 'line' | 'bar'
    const [hoveredTrendIdx, setHoveredTrendIdx] = useState(null)

    // Right panel table controls
    const [directoryTab, setDirectoryTab] = useState('All') // 'All' | 'Present' | 'Late' | 'Absent' | 'Recent'
    const [directorySearch, setDirectorySearch] = useState('')
    const [directoryPage, setDirectoryPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const [detailModal, setDetailModal] = useState({
        isOpen: false,
        title: '',
        subtitle: '',
        employees: [],
        type: 'Present',
        originDx: 0,
        originDy: 0
    })
    const [pieFilter, setPieFilter] = useState('ALL')
    const [hoveredPieSlice, setHoveredPieSlice] = useState(null)

    useEffect(() => {
        if (!detailModal.isOpen) return
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = prevOverflow
        }
    }, [detailModal.isOpen])

    useEffect(() => {
        fetchEmployees()
    }, [])

    useEffect(() => {
        if (selectedDate) {
            fetchAttendanceForDate(selectedDate)
            fetchAttendanceTrend(selectedDate)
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

            const total = data?.length || 0
            const active = data?.filter(emp => emp.status === 'Active').length || 0
            const inactive = data?.filter(emp => emp.status === 'Inactive').length || 0
            const left = data?.filter(emp => emp.status === 'Left').length || 0

            setTotalEmployee(total)
            setActiveEmployee(active)
            setInactiveEmployee(inactive)
            setLeftEmployee(left)
            setRecentEmployees(data?.slice(0, 10) || [])

            const statusData = [
                {
                    name: 'Active',
                    count: active,
                    percentage: total ? Math.round((active / total) * 100) : 0,
                    color: '#22c55e',
                },
                {
                    name: 'Inactive',
                    count: inactive,
                    percentage: total ? Math.round((inactive / total) * 100) : 0,
                    color: '#bef264',
                },
                {
                    name: 'Left',
                    count: left,
                    percentage: total ? Math.round((left / total) * 100) : 0,
                    color: '#e11d48',
                }
            ]
            setStatusDistribution(statusData)
        } catch (error) {
            console.error('Error fetching employees:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchAttendanceForDate = async (targetDate) => {
        const dateStr = targetDate || selectedDate || getTodayStr()
        try {
            const { data: activeEmployees, error: empError } = await supabase
                .from('employees')
                .select('employee_id, name_as_per_aadhar, designation, joining_place')
                .eq('status', 'Active')

            if (empError) throw empError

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
                    absentList.push({
                        ...emp,
                        status: 'Absent',
                        in_time: null,
                        late_minute: null
                    })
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

    const fetchAttendanceTrend = async (endDateStr) => {
        try {
            const end = new Date((endDateStr || getTodayStr()) + 'T00:00:00')
            const dates = []
            for (let i = 13; i >= 0; i--) {
                const d = new Date(end)
                d.setDate(end.getDate() - i)
                const yyyy = d.getFullYear()
                const mm = String(d.getMonth() + 1).padStart(2, '0')
                const dd = String(d.getDate()).padStart(2, '0')
                dates.push({
                    dateStr: `${yyyy}-${mm}-${dd}`,
                    label: d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })
                })
            }

            const startDate = dates[0].dateStr
            const endDate = dates[dates.length - 1].dateStr

            const { data: logs, error } = await supabase
                .from('attendance_logs')
                .select('attendance_date, status')
                .gte('attendance_date', startDate)
                .lte('attendance_date', endDate)

            if (error) throw error

            const byDate = new Map()
            dates.forEach(d => byDate.set(d.dateStr, { present: 0, late: 0, absent: 0, label: d.label, dateStr: d.dateStr }))

            logs?.forEach(log => {
                const entry = byDate.get(log.attendance_date)
                if (!entry) return
                if (log.status === 'Present') entry.present += 1
                else if (log.status === 'Late') {
                    entry.late += 1
                    entry.present += 1
                } else if (log.status === 'Absent') entry.absent += 1
            })

            setTrendData(Array.from(byDate.values()))
        } catch (err) {
            console.error('Error fetching attendance trend:', err)
        }
    }

    const handleCardClick = (type, event) => {
        let originDx = 0
        let originDy = 0
        if (event?.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect()
            originDx = Math.round((rect.left + rect.width / 2) - window.innerWidth / 2)
            originDy = Math.round((rect.top + rect.height / 2) - window.innerHeight / 2)
        }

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
            case 'TotalPresent':
                title = 'Attendance Overview'
                subtitle = ``
                employeesList = [...presentEmployeesList, ...lateEmployeesList, ...absentEmployeesList]
                break
            default:
                return
        }

        setPieFilter('ALL')
        setHoveredPieSlice(null)
        setDetailModal({
            isOpen: true,
            title,
            subtitle,
            employees: employeesList,
            type,
            originDx,
            originDy
        })
    }

    const refreshAttendance = async () => {
        await Promise.all([
            fetchAttendanceForDate(selectedDate),
            fetchAttendanceTrend(selectedDate),
            fetchEmployees()
        ])
    }

    const formatTimeIST = (timeStr) => {
        if (!timeStr) return '-'
        try {
            let formatted = timeStr.trim()
            if (formatted.includes('T')) {
                const date = new Date(formatted)
                if (!isNaN(date.getTime())) {
                    return new Intl.DateTimeFormat('en-US', {
                        timeZone: 'Asia/Kolkata',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    }).format(date)
                }
            } else if (formatted.match(/^\d{1,2}:\d{2}(:\d{2})?$/)) {
                const [hStr, mStr] = formatted.split(':')
                const h = parseInt(hStr, 10)
                const ampm = h >= 12 ? 'PM' : 'AM'
                const displayH = h % 12 === 0 ? 12 : h % 12
                return `${displayH}:${mStr} ${ampm}`
            }
            return timeStr
        } catch {
            return timeStr
        }
    }

    // Derived metrics for Bento cards
    const totalActiveScope = activeEmployee || (todayAttendance.present + todayAttendance.absent + todayAttendance.halfDay) || 1
    const presentRate = Math.round((todayAttendance.present / totalActiveScope) * 100)
    const onTimeCount = presentEmployeesList.length
    const onTimeRate = todayAttendance.present > 0 ? Math.round((onTimeCount / todayAttendance.present) * 100) : 0
    const lateHalfCount = todayAttendance.late + todayAttendance.halfDay
    const totalStatusCount = todayAttendance.present + todayAttendance.absent + todayAttendance.halfDay
    const presentPct = totalStatusCount ? ((todayAttendance.present / totalStatusCount) * 100).toFixed(1) : '0.0'
    const latePct = totalStatusCount ? ((lateHalfCount / totalStatusCount) * 100).toFixed(1) : '0.0'
    const absentPct = totalStatusCount ? ((todayAttendance.absent / totalStatusCount) * 100).toFixed(1) : '0.0'

    // Right panel directory rows
    const directoryRows = useMemo(() => {
        let base = []
        if (directoryTab === 'Present') {
            base = [...presentEmployeesList, ...lateEmployeesList]
        } else if (directoryTab === 'Late') {
            base = [...lateEmployeesList, ...halfDayEmployeesList]
        } else if (directoryTab === 'Absent') {
            base = absentEmployeesList
        } else if (directoryTab === 'Recent') {
            base = recentEmployees.map(e => ({
                ...e,
                status: e.status || 'Active',
                in_time: null
            }))
        } else {
            base = [
                ...presentEmployeesList,
                ...lateEmployeesList,
                ...halfDayEmployeesList,
                ...absentEmployeesList
            ]
        }

        if (directorySearch.trim()) {
            const q = directorySearch.toLowerCase()
            base = base.filter(emp =>
                (emp.name_as_per_aadhar || '').toLowerCase().includes(q) ||
                (emp.employee_id || '').toLowerCase().includes(q) ||
                (emp.designation || '').toLowerCase().includes(q) ||
                (emp.joining_place || '').toLowerCase().includes(q)
            )
        }
        return base
    }, [directoryTab, directorySearch, presentEmployeesList, lateEmployeesList, halfDayEmployeesList, absentEmployeesList, recentEmployees])

    const totalPages = Math.max(1, Math.ceil(directoryRows.length / pageSize))
    const safePage = Math.min(directoryPage, totalPages)
    const paginatedRows = directoryRows.slice((safePage - 1) * pageSize, safePage * pageSize)

    useEffect(() => {
        setDirectoryPage(1)
    }, [directoryTab, directorySearch, pageSize])

    // Multi-series SVG Trend Chart
    const TrendChart = () => {
        const w = 640
        const h = 210
        const padL = 36
        const padR = 20
        const padT = 16
        const padB = 28
        const chartW = w - padL - padR
        const chartH = h - padT - padB

        const points = trendData.length > 0 ? trendData : [{ label: 'Today', present: todayAttendance.present, absent: todayAttendance.absent, late: todayAttendance.late }]
        const maxVal = Math.max(10, ...points.map(p => Math.max(p.present, p.absent, p.late)))
        const yTicks = [0, Math.round(maxVal * 0.33), Math.round(maxVal * 0.66), maxVal]

        const xFor = (i) => points.length === 1 ? padL + chartW / 2 : padL + (i / (points.length - 1)) * chartW
        const yFor = (v) => padT + chartH - (v / maxVal) * chartH

        const buildPath = (key) =>
            points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p[key]).toFixed(1)}`).join(' ')

        return (
            <div key={chartType} className="relative animate-tab-enter">
                <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[210px] overflow-visible" onMouseLeave={() => setHoveredTrendIdx(null)}>
                    {/* Horizontal gridlines */}
                    {yTicks.map((tick, idx) => {
                        const y = yFor(tick)
                        return (
                            <g key={idx}>
                                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                                <text x={padL - 8} y={y + 3} textAnchor="end" fill="#9ca3af" fontSize="10" fontFamily="Inter, sans-serif">
                                    {tick}
                                </text>
                            </g>
                        )
                    })}

                    {/* Hover vertical guide line */}
                    {hoveredTrendIdx !== null && points[hoveredTrendIdx] && (
                        <line
                            x1={xFor(hoveredTrendIdx)}
                            y1={padT}
                            x2={xFor(hoveredTrendIdx)}
                            y2={padT + chartH}
                            stroke="#e5e7eb"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                        />
                    )}

                    {chartType === 'line' ? (
                        <>
                            <path d={buildPath('present')} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d={buildPath('absent')} fill="none" stroke="#e11d48" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                            <path d={buildPath('late')} fill="none" stroke="#111827" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                            {points.map((p, i) => (
                                <g key={p.dateStr || i}>
                                    <circle
                                        cx={xFor(i)}
                                        cy={yFor(p.present)}
                                        r={hoveredTrendIdx === i ? 4.5 : 2.5}
                                        fill="#22c55e"
                                        className="transition-all duration-150"
                                    />
                                    <circle
                                        cx={xFor(i)}
                                        cy={yFor(p.absent)}
                                        r={hoveredTrendIdx === i ? 4 : 2}
                                        fill="#e11d48"
                                        className="transition-all duration-150"
                                    />
                                    <circle
                                        cx={xFor(i)}
                                        cy={yFor(p.late)}
                                        r={hoveredTrendIdx === i ? 4 : 2}
                                        fill="#111827"
                                        className="transition-all duration-150"
                                    />
                                    <rect
                                        x={xFor(i) - (chartW / Math.max(1, points.length)) / 2}
                                        y={padT}
                                        width={Math.max(16, chartW / Math.max(1, points.length))}
                                        height={chartH}
                                        fill="transparent"
                                        className="cursor-pointer"
                                        onMouseEnter={() => setHoveredTrendIdx(i)}
                                    />
                                </g>
                            ))}
                        </>
                    ) : (
                        points.map((p, i) => {
                            const cx = xFor(i)
                            const barW = Math.max(4, Math.min(10, chartW / points.length / 3.5))
                            return (
                                <g
                                    key={p.dateStr || i}
                                    onMouseEnter={() => setHoveredTrendIdx(i)}
                                    className="cursor-pointer"
                                >
                                    <rect x={cx - barW * 1.2} y={yFor(p.present)} width={barW} height={Math.max(2, padT + chartH - yFor(p.present))} rx="2" fill="#22c55e" opacity={hoveredTrendIdx === null || hoveredTrendIdx === i ? 1 : 0.45} className="transition-opacity duration-150" />
                                    <rect x={cx} y={yFor(p.absent)} width={barW} height={Math.max(2, padT + chartH - yFor(p.absent))} rx="2" fill="#e11d48" opacity={hoveredTrendIdx === null || hoveredTrendIdx === i ? 1 : 0.45} className="transition-opacity duration-150" />
                                    <rect x={cx + barW * 1.2} y={yFor(p.late)} width={barW} height={Math.max(2, padT + chartH - yFor(p.late))} rx="2" fill="#111827" opacity={hoveredTrendIdx === null || hoveredTrendIdx === i ? 1 : 0.45} className="transition-opacity duration-150" />
                                </g>
                            )
                        })
                    )}

                    {/* X-axis labels (every 4th day + last) */}
                    {points.map((p, i) => {
                        if (i !== 0 && i !== points.length - 1 && i % 4 !== 0) return null
                        return (
                            <text key={p.dateStr || i} x={xFor(i)} y={h - 6} textAnchor="middle" fill="#9ca3af" fontSize="10" fontFamily="Inter, sans-serif">
                                {p.label}
                            </text>
                        )
                    })}
                </svg>

                {/* Interactive Hover Tooltip */}
                {hoveredTrendIdx !== null && points[hoveredTrendIdx] && (
                    <div
                        className="absolute top-1 right-2 bg-white border border-neutral-200 rounded-lg px-3 py-2 text-[11px] pointer-events-none animate-tab-enter"
                    >
                        <p className="font-semibold text-neutral-900 mb-1">{points[hoveredTrendIdx].label}</p>
                        <div className="flex items-center gap-3 tabular-nums">
                            <span className="text-emerald-600 font-medium">Present: {points[hoveredTrendIdx].present}</span>
                            <span className="text-rose-600 font-medium">Absent: {points[hoveredTrendIdx].absent}</span>
                            <span className="text-neutral-700 font-medium">Late: {points[hoveredTrendIdx].late}</span>
                        </div>
                    </div>
                )}
            </div>
        )
    }

    // Sparkline SVG for top-right mini-KPI
    const MiniSparkline = () => {
        const pts = trendData.length > 1 ? trendData.map(d => d.present) : [todayAttendance.present, todayAttendance.present]
        const max = Math.max(1, ...pts)
        const w = 130
        const h = 34
        const coords = pts.map((v, i) => {
            const x = (i / Math.max(1, pts.length - 1)) * w
            const y = h - 4 - (v / max) * (h - 8)
            return `${x.toFixed(1)},${y.toFixed(1)}`
        })
        const linePath = `M ${coords.join(' L ')}`
        const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`
        return (
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-9">
                <path d={areaPath} fill="rgba(34, 197, 94, 0.12)" />
                <path d={linePath} fill="none" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    }

    return (
        <div className="min-h-screen bg-[#f8f9fa] text-neutral-900">
            {/* Top Sub-header Bar (Open, borderless editorial bar) */}
          

            {/* Loading State */}
            {loading ? (
                <div className="flex justify-center items-center py-28">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 rounded-full border-2 border-neutral-200 border-t-neutral-900 animate-spin" />
                        <p className="text-xs font-medium text-neutral-500">Loading dashboard...</p>
                    </div>
                </div>
            ) : (
                <div className="p-4">
                    {/* Main 12-col Asymmetric Bento Grid */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">

                        {/* LEFT COLUMN (7 cols) */}
                        <div className="xl:col-span-7 space-y-3.5">

                            {/* Card 1: Attendance Overview (matches "Deliveries") */}
                            <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-1">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Attendance</h2>
                                    <button
                                        onClick={(e) => handleCardClick('Present', e)}
                                        className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                                        title="View Attendance Details"
                                    >
                                        <MoreVertical size={15} />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                    {/* Mini-KPI 1: Present Rate + 20 segmented bars */}
                                    <div
                                        onClick={(e) => handleCardClick('Present', e)}
                                        className="cursor-pointer group rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 active:scale-[0.98] transition-all duration-150"
                                    >
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                                            Present Rate
                                        </p>
                                        <div className="flex items-baseline gap-2 mb-3">
                                            <span className="text-xl font-semibold text-neutral-900 tabular-nums">
                                                {presentRate}%
                                            </span>
                                            <span className="text-xs text-neutral-500 tabular-nums">
                                                ({todayAttendance.present} emp)
                                            </span>
                                        </div>
                                        <div className="flex items-end gap-[3px] h-7">
                                            {Array.from({ length: 18 }).map((_, idx) => {
                                                const filledBars = Math.round((presentRate / 100) * 18)
                                                const isFilled = idx < filledBars
                                                return (
                                                    <div
                                                        key={idx}
                                                        className={`flex-1 rounded-[2px] transition-colors ${
                                                            isFilled ? 'bg-emerald-500 h-6' : 'bg-neutral-200 h-5'
                                                        }`}
                                                    />
                                                )
                                            })}
                                        </div>
                                    </div>

                                    {/* Mini-KPI 2: On-Time Rate + gradient bar */}
                                    <div
                                        onClick={(e) => handleCardClick('Late', e)}
                                        className="cursor-pointer group rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 active:scale-[0.98] transition-all duration-150"
                                    >
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                                            On-Time Rate
                                        </p>
                                        <div className="flex items-baseline gap-2 mb-3">
                                            <span className="text-xl font-semibold text-neutral-900 tabular-nums">
                                                {onTimeRate}%
                                            </span>
                                            <span className="text-xs text-amber-600 font-medium tabular-nums">
                                                {todayAttendance.late} late
                                            </span>
                                        </div>
                                        <div className="pt-2.5">
                                            <div className="relative h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full animate-grow-x"
                                                    style={{
                                                        width: `${Math.max(8, onTimeRate)}%`,
                                                        background: 'linear-gradient(90deg, #f59e0b 0%, #a3e635 55%, #22c55e 100%)'
                                                    }}
                                                />
                                            </div>
                                            <div className="flex justify-between text-[10px] text-neutral-400 mt-1.5">
                                                <span>{onTimeCount} on-time</span>
                                                <span>{todayAttendance.halfDay} half-day</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Mini-KPI 3: Total Present + Sparkline */}
                                    <div
                                        onClick={(e) => handleCardClick('TotalPresent', e)}
                                        className="cursor-pointer group rounded-lg p-1.5 -m-1.5 hover:bg-neutral-50 active:scale-[0.98] transition-all duration-150"
                                    >
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                                            Total Present
                                        </p>
                                        <div className="flex items-baseline gap-2 mb-1.5">
                                            <span className="text-xl font-semibold text-neutral-900 tabular-nums">
                                                {todayAttendance.present}
                                            </span>
                                            <span className="text-[11px] font-medium text-emerald-600">
                                                / {activeEmployee} active
                                            </span>
                                        </div>
                                        <MiniSparkline />
                                    </div>
                                </div>
                            </div>

                            {/* Card 2: Attendance & Workforce Trend (matches "Revenue and costs") */}
                            <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-2">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Attendance trend</h2>
                                    <div className="flex items-center gap-1.5">
                                        <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200">
                                            <button
                                                onClick={() => setChartType('line')}
                                                className={`p-1 rounded-md cursor-pointer transition-colors ${chartType === 'line' ? 'bg-white text-neutral-900' : 'text-neutral-400 hover:text-neutral-700'}`}
                                                title="Line Chart"
                                            >
                                                <TrendingUp size={13} />
                                            </button>
                                            <button
                                                onClick={() => setChartType('bar')}
                                                className={`p-1 rounded-md cursor-pointer transition-colors ${chartType === 'bar' ? 'bg-white text-neutral-900' : 'text-neutral-400 hover:text-neutral-700'}`}
                                                title="Bar Chart"
                                            >
                                                <BarChart2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <TrendChart />

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-2 border-t border-neutral-100">
                                    <div className="flex items-center gap-5 text-xs text-neutral-600">
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500 inline-block" />
                                            Present
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-[3px] bg-rose-600 inline-block" />
                                            Absent
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-[3px] bg-neutral-900 inline-block" />
                                            Late arrivals
                                        </span>
                                    </div>
                                    <span className="text-[11px] text-neutral-400">Last 14 days</span>
                                </div>
                            </div>

                            {/* Bottom 2-Card Split */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {/* Card 3: Active Workforce (matches "Balance and costs") */}
                                <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-col justify-between animate-card-3">
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Active workforce</h2>
                                            <span className="text-[11px] text-neutral-400">Target: &gt;90%</span>
                                        </div>
                                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                                            Total Active
                                        </p>
                                        <div className="flex items-baseline gap-2 mb-4">
                                            <span className="text-2xl font-semibold text-neutral-900 tabular-nums">
                                                {activeEmployee}
                                            </span>
                                            <span className="text-xs text-emerald-600 font-medium">
                                                {totalEmployee ? Math.round((activeEmployee / totalEmployee) * 100) : 0}% active
                                            </span>
                                        </div>
                                    </div>

                                    {/* Mini vertical dual-bar chart */}
                                    <div className="flex items-end gap-1.5 h-20 pt-2 border-t border-neutral-100">
                                        {(trendData.length > 0 ? trendData : [{ present: todayAttendance.present, absent: todayAttendance.absent }]).map((d, i) => {
                                            const max = Math.max(1, ...trendData.map(x => Math.max(x.present, x.absent)), todayAttendance.present, todayAttendance.absent)
                                            const pH = Math.max(10, Math.round((d.present / max) * 100))
                                            const aH = Math.max(6, Math.round((d.absent / max) * 100))
                                            return (
                                                <div key={i} className="flex-1 flex items-end justify-center gap-[2px] h-full">
                                                    <div className="w-1.5 rounded-t bg-emerald-500" style={{ height: `${pH}%` }} title={`Present: ${d.present}`} />
                                                    <div className="w-1 rounded-t bg-rose-500" style={{ height: `${aH}%` }} title={`Absent: ${d.absent}`} />
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>

                                {/* Card 4: Workforce by Status (matches "Costs by category") */}
                                <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-4">
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Workforce by status</h2>
                                        <span className="text-xs font-medium text-neutral-500 tabular-nums">{totalEmployee} total</span>
                                    </div>

                                    {/* Segmented horizontal bar */}
                                    <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5 mb-5">
                                        {statusDistribution.map(s => (
                                            s.percentage > 0 ? (
                                                <div
                                                    key={s.name}
                                                    style={{ width: `${s.percentage}%`, backgroundColor: s.color }}
                                                    className="h-full"
                                                />
                                            ) : null
                                        ))}
                                    </div>

                                    {/* Category list */}
                                    <div className="space-y-3">
                                        {statusDistribution.map(status => (
                                            <div key={status.name} className="flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-2.5">
                                                    <span
                                                        className="w-2 h-2 rounded-[2px] shrink-0"
                                                        style={{ backgroundColor: status.color }}
                                                    />
                                                    <span className="text-neutral-600 font-medium">{status.name}</span>
                                                </div>
                                                <div className="flex items-center gap-4 tabular-nums">
                                                    <span className="font-semibold text-neutral-900">{status.count}</span>
                                                    <span className="text-neutral-400 w-9 text-right">{status.percentage}%</span>
                                                </div>
                                            </div>
                                        ))}
                                        <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs">
                                            <span className="text-neutral-500">Retention rate</span>
                                            <span className="font-semibold text-neutral-900 tabular-nums">
                                                {totalEmployee ? Math.round(((totalEmployee - leftEmployee) / totalEmployee) * 100) : 0}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN (5 cols): Employee Status & Directory (matches "Invoices") */}
                        <div className="xl:col-span-5 bg-white rounded-xl border border-neutral-200 p-4 flex flex-col animate-card-5">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-[15px] font-semibold text-neutral-900 tracking-tight">Daily roster</h2>
                                <span className="text-[11px] text-neutral-400 font-medium">{directoryRows.length} records</span>
                            </div>

                            {/* 3-Column Summary Strip */}
                            <div className="grid grid-cols-3 border-b border-neutral-100 pb-3 mb-3">
                                <div
                                    onClick={(e) => handleCardClick('Present', e)}
                                    className="pr-3 border-r border-neutral-200 cursor-pointer hover:opacity-80"
                                >
                                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Present</p>
                                    <p className="text-lg font-semibold text-neutral-900 tabular-nums">{todayAttendance.present}</p>
                                    <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">{presentPct}%</p>
                                </div>
                                <div
                                    onClick={(e) => handleCardClick('Late', e)}
                                    className="px-3 border-r border-neutral-200 cursor-pointer hover:opacity-80"
                                >
                                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Late / Half</p>
                                    <p className="text-lg font-semibold text-neutral-900 tabular-nums">{lateHalfCount}</p>
                                    <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">{latePct}%</p>
                                </div>
                                <div
                                    onClick={(e) => handleCardClick('Absent', e)}
                                    className="pl-3 cursor-pointer hover:opacity-80"
                                >
                                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Absent</p>
                                    <p className="text-lg font-semibold text-neutral-900 tabular-nums">{todayAttendance.absent}</p>
                                    <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">{absentPct}%</p>
                                </div>
                            </div>

                            {/* Segmented Status Progress Bar */}
                            <div className="flex h-2 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5 mb-4">
                                {Number(presentPct) > 0 && (
                                    <div style={{ width: `${presentPct}%` }} className="h-full bg-emerald-500" />
                                )}
                                {Number(latePct) > 0 && (
                                    <div style={{ width: `${latePct}%` }} className="h-full bg-lime-300" />
                                )}
                                {Number(absentPct) > 0 && (
                                    <div style={{ width: `${absentPct}%` }} className="h-full bg-neutral-200" />
                                )}
                            </div>

                            {/* Tabs + Search */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-1 text-xs">
                                    {['All', 'Present', 'Late', 'Absent', 'Recent'].map(tab => (
                                        <button
                                            key={tab}
                                            onClick={() => setDirectoryTab(tab)}
                                            className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                                                directoryTab === tab
                                                    ? 'bg-neutral-100 text-neutral-900'
                                                    : 'text-neutral-500 hover:text-neutral-900'
                                            }`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                                <div className="relative w-36 sm:w-40">
                                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                    <input
                                        type="text"
                                        placeholder="Search"
                                        value={directorySearch}
                                        onChange={(e) => setDirectorySearch(e.target.value)}
                                        className="w-full pl-7 pr-2.5 py-1 text-xs bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-neutral-400 text-neutral-900 placeholder-neutral-400"
                                    />
                                </div>
                            </div>

                            {/* Clean Minimalist Table */}
                            <div key={`${directoryTab}-${safePage}-${directorySearch}`} className="overflow-x-auto flex-1 animate-tab-enter">
                                <table className="w-full text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-neutral-200 text-neutral-400">
                                            <th className="text-left py-2.5 px-2 font-medium text-[11px]">Employee</th>
                                            <th className="text-left py-2.5 px-2 font-medium text-[11px]">Store</th>
                                            <th className="text-left py-2.5 px-2 font-medium text-[11px]">Status</th>
                                            <th className="text-right py-2.5 px-2 font-medium text-[11px]">In Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {paginatedRows.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="py-10 text-center text-neutral-400 text-xs">
                                                    No matching records found
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedRows.map((emp, idx) => (
                                                <tr
                                                    key={`${emp.employee_id || emp.id}-${idx}`}
                                                    onClick={(e) => handleCardClick(
                                                        emp.status === 'Late' ? 'Late' :
                                                        emp.status === 'Half Day' ? 'Half Day' :
                                                        emp.status === 'Absent' ? 'Absent' : 'Present',
                                                        e
                                                    )}
                                                    className="hover:bg-neutral-50 cursor-pointer transition-colors"
                                                >
                                                    <td className="py-2.5 px-2">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="w-6 h-6 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[10px] font-semibold shrink-0">
                                                                {emp.name_as_per_aadhar?.charAt(0) || '?'}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-medium text-neutral-900 truncate max-w-[130px]">
                                                                    {emp.name_as_per_aadhar}
                                                                </p>
                                                                <p className="text-[10px] text-neutral-400 truncate max-w-[130px]">
                                                                    {emp.designation || emp.employee_id}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-2 text-neutral-500 truncate max-w-[90px]">
                                                        {emp.joining_place || '-'}
                                                    </td>
                                                    <td className="py-2.5 px-2">
                                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                                                            emp.status === 'Present' || emp.status === 'Active'
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : emp.status === 'Late' || emp.status === 'Half Day' || emp.status === 'Inactive'
                                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                                        }`}>
                                                            {emp.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-2 text-right font-mono text-[11px] text-neutral-600">
                                                        {emp.in_time ? formatTimeIST(emp.in_time) : '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-neutral-100 text-xs text-neutral-500">
                                <div className="flex items-center gap-1.5">
                                    <span>Show by</span>
                                    <select
                                        value={pageSize}
                                        onChange={(e) => setPageSize(Number(e.target.value))}
                                        className="border border-neutral-200 rounded px-1.5 py-0.5 text-xs bg-white text-neutral-700 cursor-pointer"
                                    >
                                        <option value={8}>8</option>
                                        <option value={10}>10</option>
                                        <option value={15}>15</option>
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setDirectoryPage(p => Math.max(1, p - 1))}
                                        disabled={safePage <= 1}
                                        className="p-1 rounded hover:bg-neutral-100 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="tabular-nums text-neutral-700 font-medium">
                                        {safePage} / {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setDirectoryPage(p => Math.min(totalPages, p + 1))}
                                        disabled={safePage >= totalPages}
                                        className="p-1 rounded hover:bg-neutral-100 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Detailed Employees Modal */}
            {detailModal.isOpen && createPortal(
                <div
                    className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4 overflow-hidden animate-modal-backdrop"
                    onClick={() => setDetailModal({ ...detailModal, isOpen: false })}
                >
                    <div
                        className="max-w-4xl w-full max-h-[80vh] rounded-xl overflow-hidden flex flex-col bg-white border border-neutral-200 text-neutral-900 animate-modal-from-origin"
                        style={{
                            '--origin-x': `${detailModal.originDx || 0}px`,
                            '--origin-y': `${detailModal.originDy || 0}px`
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex justify-between items-center p-5 border-b border-neutral-200 bg-white">
                            <div>
                                <h3 className="text-base font-semibold flex items-center gap-2 text-neutral-900">
                                    {(() => {
                                        switch (detailModal.type) {
                                            case 'Present': return <UserCheck size={18} className="text-emerald-600" />
                                            case 'Late': return <Clock size={18} className="text-amber-600" />
                                            case 'Absent': return <UserX size={18} className="text-rose-600" />
                                            case 'Half Day': return <AlertCircle size={18} className="text-amber-600" />
                                            default: return <UserCheck size={18} className="text-neutral-900" />
                                        }
                                    })()}
                                    {detailModal.title}
                                    <span className="text-xs font-medium ml-1 text-neutral-500">
                                        ({detailModal.employees.length} employees)
                                    </span>
                                </h3>
                                <p className="text-xs mt-1 text-neutral-500">
                                    {detailModal.subtitle}
                                </p>
                            </div>
                            <button
                                onClick={() => setDetailModal({ ...detailModal, isOpen: false })}
                                className="p-2 rounded-lg transition-colors cursor-pointer hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 overflow-y-auto max-h-[60vh] flex-1 bg-white space-y-4">
                            {detailModal.type === 'TotalPresent' && (() => {
                                const pCount = presentEmployeesList.length
                                const lCount = lateEmployeesList.length
                                const aCount = absentEmployeesList.length
                                const total = Math.max(1, pCount + lCount + aCount)

                                const slices = [
                                    { key: 'Present', label: 'Present', count: pCount, color: '#10b981', badgeBg: 'bg-emerald-50 text-emerald-700', dotBg: 'bg-emerald-500' },
                                    { key: 'Late', label: 'Late', count: lCount, color: '#f59e0b', badgeBg: 'bg-amber-50 text-amber-700', dotBg: 'bg-amber-500' },
                                    { key: 'Absent', label: 'Absent', count: aCount, color: '#f43f5e', badgeBg: 'bg-rose-50 text-rose-700', dotBg: 'bg-rose-500' }
                                ]

                                let cumulativeAngle = -90
                                const cx = 90
                                const cy = 90
                                const r = 74

                                const describeWedge = (startDeg, endDeg) => {
                                    const angleDiff = endDeg - startDeg
                                    if (angleDiff >= 359.99) {
                                        return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
                                    }
                                    const rad1 = (startDeg * Math.PI) / 180
                                    const rad2 = (endDeg * Math.PI) / 180
                                    const x1 = cx + r * Math.cos(rad1)
                                    const y1 = cy + r * Math.sin(rad1)
                                    const x2 = cx + r * Math.cos(rad2)
                                    const y2 = cy + r * Math.sin(rad2)
                                    const largeArc = angleDiff > 180 ? 1 : 0
                                    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`
                                }

                                const activeSlice = hoveredPieSlice
                                    ? slices.find(s => s.key === hoveredPieSlice)
                                    : null

                                return (
                                    <div className=" rounded-xl p-4 flex flex-col sm:flex-row items-center gap-6">
                                        <div className="relative shrink-0">
                                            <svg viewBox="0 0 180 180" className="w-40 h-40">
                                                {slices.map((slice) => {
                                                    if (slice.count === 0) return null
                                                    const sweep = (slice.count / total) * 360
                                                    const start = cumulativeAngle
                                                    const end = cumulativeAngle + sweep
                                                    cumulativeAngle = end
                                                    const isSelected = pieFilter === slice.key
                                                    const isHovered = hoveredPieSlice === slice.key
                                                    return (
                                                        <path
                                                            key={slice.key}
                                                            d={describeWedge(start, end)}
                                                            fill={slice.color}
                                                            stroke="#ffffff"
                                                            strokeWidth="2"
                                                            className="cursor-pointer transition-all duration-200"
                                                            style={{
                                                                transformOrigin: `${cx}px ${cy}px`,
                                                                transform: isHovered || isSelected ? 'scale(1.04)' : 'scale(1)',
                                                                opacity: pieFilter !== 'ALL' && !isSelected ? 0.45 : 1
                                                            }}
                                                            onMouseEnter={() => setHoveredPieSlice(slice.key)}
                                                            onMouseLeave={() => setHoveredPieSlice(null)}
                                                            onClick={() => setPieFilter(prev => prev === slice.key ? 'ALL' : slice.key)}
                                                        />
                                                    )
                                                })}
                                            </svg>
                                        </div>

                                        <div className="flex-1 w-full space-y-2.5">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                                                        Attendance Distribution
                                                    </p>
                                                    <p className="text-xs font-semibold text-neutral-900 mt-0.5">
                                                        {activeSlice
                                                            ? `${activeSlice.label}: ${activeSlice.count} employees (${Math.round((activeSlice.count / total) * 100)}%)`
                                                            : `${pCount + lCount} Present • ${aCount} Absent (${pCount + lCount + aCount} total)`}
                                                    </p>
                                                </div>
                                                {pieFilter !== 'ALL' && (
                                                    <button
                                                        onClick={() => setPieFilter('ALL')}
                                                        className="text-[11px] font-medium text-neutral-600 hover:text-neutral-900 px-2 py-0.5 rounded-md hover:bg-neutral-200/60 cursor-pointer"
                                                    >
                                                        Show All
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-3 gap-2">
                                                {slices.map(slice => {
                                                    const pct = Math.round((slice.count / total) * 100)
                                                    const isSelected = pieFilter === slice.key
                                                    return (
                                                        <button
                                                            key={slice.key}
                                                            onClick={() => setPieFilter(prev => prev === slice.key ? 'ALL' : slice.key)}
                                                            onMouseEnter={() => setHoveredPieSlice(slice.key)}
                                                            onMouseLeave={() => setHoveredPieSlice(null)}
                                                            className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                                                                isSelected
                                                                    ? 'bg-white border-neutral-900'
                                                                    : 'bg-white border-neutral-200 hover:border-neutral-300'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-1.5">
                                                                <span className={`w-2 h-2 rounded-full ${slice.dotBg}`} />
                                                                <span className="text-[10px] font-medium text-neutral-500">{slice.label}</span>
                                                            </div>
                                                            <div className="flex items-baseline justify-between mt-1">
                                                                <span className="text-base font-semibold text-neutral-900 tabular-nums">{slice.count}</span>
                                                                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full tabular-nums ${slice.badgeBg}`}>{pct}%</span>
                                                            </div>
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })()}
                            {(() => {
                                const visibleModalEmployees = detailModal.type === 'TotalPresent' && pieFilter !== 'ALL'
                                    ? detailModal.employees.filter(emp => (emp.status || 'Present') === pieFilter)
                                    : detailModal.employees
                                return visibleModalEmployees.length === 0 ? (
                                <div className="text-center py-12">
                                    <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 border border-neutral-200 bg-neutral-50">
                                        <Users size={26} className="text-neutral-400" />
                                    </div>
                                    <p className="text-sm font-semibold text-neutral-800">No employees to show</p>
                                    <p className="text-xs mt-1 text-neutral-500">There are no records matching this category today.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                                    <table className="w-full text-xs">
                                        <thead>
                                            <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">#</th>
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">Employee ID</th>
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">Employee Name</th>
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">Designation</th>
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">Store</th>
                                                <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[10px]">Attendance Details</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-200 bg-white">
                                            {visibleModalEmployees.map((emp, index) => (
                                                <tr
                                                    key={emp.employee_id}
                                                    className="transition-colors hover:bg-neutral-50"
                                                >
                                                    <td className="px-4 py-3 text-neutral-400 font-mono text-[11px]">{index + 1}</td>
                                                    <td className="px-4 py-3 font-mono text-xs font-medium text-neutral-600">{emp.employee_id}</td>
                                                    <td className="px-4 py-3 font-semibold text-neutral-900">{emp.name_as_per_aadhar}</td>
                                                    <td className="px-4 py-3 text-neutral-600">{emp.designation || '-'}</td>
                                                    <td className="px-4 py-3 text-neutral-600">{emp.joining_place || '-'}</td>
                                                    <td className="px-4 py-3">
                                                        {(() => {
                                                            const currentStatus = emp.status || detailModal.type
                                                            if (currentStatus === 'Late') {
                                                                return (
                                                                    <div className="flex flex-col">
                                                                        <span className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                                                                            <Clock size={12} />
                                                                            Late ({emp.late_minute || 0} mins)
                                                                        </span>
                                                                        {emp.in_time && (
                                                                            <span className="text-[10px] text-neutral-500 font-mono">
                                                                                In: {formatTimeIST(emp.in_time)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )
                                                            } else if (currentStatus === 'Present') {
                                                                return (
                                                                    <div className="flex flex-col">
                                                                        <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                                                                            <UserCheck size={12} />
                                                                            Present
                                                                        </span>
                                                                        {emp.in_time && (
                                                                            <span className="text-[10px] text-neutral-500 font-mono">
                                                                                In: {formatTimeIST(emp.in_time)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )
                                                            } else if (currentStatus === 'Half Day') {
                                                                return (
                                                                    <span className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                                                                        <AlertCircle size={12} />
                                                                        Half Day
                                                                    </span>
                                                                )
                                                            } else {
                                                                return (
                                                                    <span className="text-xs text-rose-700 font-semibold flex items-center gap-1">
                                                                        <UserX size={12} />
                                                                        Absent
                                                                    </span>
                                                                )
                                                            }
                                                        })()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                )
                            })()}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-neutral-200 flex justify-end bg-white">
                            <button
                                onClick={() => setDetailModal({ ...detailModal, isOpen: false })}
                                className="px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    )
}
