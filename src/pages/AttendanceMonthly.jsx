import React, { useEffect, useState } from 'react';
import { Search, Download, Filter, RefreshCw, Loader2, Database, Calendar, Users, Clock, TrendingUp, User, ChevronDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getMonthlyAttendanceFromSupabase, syncMonthlyAttendanceFromApi } from '../services/attendanceSync';
import { supabase } from '../lib/supabase';

const AVATAR_PALETTES = [
    'bg-emerald-600 text-white',
    'bg-sky-600 text-white',
    'bg-amber-600 text-white',
    'bg-rose-600 text-white',
    'bg-indigo-600 text-white',
    'bg-teal-600 text-white',
    'bg-violet-600 text-white',
    'bg-slate-800 text-white',
];

const getAvatarColor = (name = '') => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
};

const DEVICES = [
    { name: 'BAWDHAN', apiName: 'BAVDHAN', serial: 'C26238441B1E342D' },
    { name: 'HINJEWADI', apiName: 'HINJEWADI', serial: 'AMDB25061400335' },
    { name: 'WAGHOLI', apiName: 'WAGHOLI', serial: 'AMDB25061400343' },
    { name: 'AKOLE', apiName: 'AKOLE', serial: 'C262CC13CF202038' },
    { name: 'MUMBAI', apiName: 'MUMBAI', serial: 'C2630450C32A2327' }
];

const ALL_DEVICES_OPTION = { name: 'ALL DEVICES', apiName: 'ALL', serial: 'ALL' };

const formatSecsToHrsMins = (totalSecs) => {
    if (!totalSecs) return '0h 0m';
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    return `${hrs}h ${mins}m`;
};

const AttendanceMonthly = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedDevice, setSelectedDevice] = useState(ALL_DEVICES_OPTION);
    const [attendanceData, setAttendanceData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [error, setError] = useState(null);
    const [lastSynced, setLastSynced] = useState(null);
    const [employeesData, setEmployeesData] = useState([]);
    const [matchFilter, setMatchFilter] = useState('ALL'); // 'ALL', 'MATCHED', 'UNMATCHED'
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedMonth, selectedYear, selectedDevice, matchFilter]);

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    const fetchAttendanceData = async (forceSync = false) => {
        setLoading(true);
        setError(null);

        try {
            const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
            const mm = String(selectedMonth).padStart(2, '0');
            const startDate = `${selectedYear}-${mm}-01`;
            const endDate = `${selectedYear}-${mm}-${String(daysInMonth).padStart(2, '0')}`;

            // Fetch attendance logs directly from Supabase attendance_logs table
            let query = supabase
                .from('attendance_logs')
                .select('*')
                .gte('attendance_date', startDate)
                .lte('attendance_date', endDate);

            if (selectedDevice && selectedDevice.name !== 'ALL DEVICES') {
                query = query.or(`store_name.ilike.%${selectedDevice.name}%,device_id.ilike.%${selectedDevice.name}%`);
            }

            const { data: logs, error: logsErr } = await query;
            if (logsErr) throw logsErr;

            if (logs && logs.length > 0) {
                // Group logs by employee_id for monthly aggregation
                const empMap = {};
                logs.forEach((log) => {
                    const code = log.employee_id || 'UNKNOWN';
                    if (!empMap[code]) {
                        empMap[code] = {
                            month: monthNames[selectedMonth - 1],
                            year: selectedYear,
                            employeeCode: code,
                            employeeName: log.employee_name || 'Employee',
                            storeName: log.store_name || '-',
                            deviceId: log.device_id || '-',
                            serialNo: log.serial_number || '-',
                            presentDays: 0,
                            absentDays: 0,
                            lateDays: 0,
                            halfDays: 0,
                            totalWorkSecs: 0,
                            totalLunchSecs: 0
                        };
                    }

                    const st = (log.status || '').toLowerCase();
                    if (st === 'present' || st === 'late') {
                        empMap[code].presentDays += 1;
                        if (st === 'late' || (log.late_minute && log.late_minute > 0)) {
                            empMap[code].lateDays += 1;
                        }
                    } else if (st === 'absent') {
                        empMap[code].absentDays += 1;
                    } else if (st === 'half day') {
                        empMap[code].halfDays += 1;
                        empMap[code].presentDays += 0.5;
                    }

                    if (log.working_hour) {
                        const parts = log.working_hour.split(':');
                        if (parts.length >= 2) {
                            const secs = (parseInt(parts[0], 10) || 0) * 3600 + (parseInt(parts[1], 10) || 0) * 60 + (parseInt(parts[2], 10) || 0);
                            empMap[code].totalWorkSecs += secs;
                        }
                    }
                });

                const aggregatedRecords = Object.values(empMap);
                setAttendanceData(aggregatedRecords);
                setLastSynced(new Date().toISOString());
            } else {
                // Fallback to legacy monthly_attendance table / API if attendance_logs is empty for this month
                let dbRecords = await getMonthlyAttendanceFromSupabase(selectedMonth, selectedYear, selectedDevice.serial);

                if (dbRecords.length === 0 || forceSync) {
                    if (selectedDevice.serial === 'ALL') {
                        for (const device of DEVICES) {
                            try {
                                await syncMonthlyAttendanceFromApi(selectedMonth, selectedYear, device);
                            } catch (e) {
                                console.error(`Sync error for ${device.name}:`, e);
                            }
                        }
                        dbRecords = await getMonthlyAttendanceFromSupabase(selectedMonth, selectedYear, 'ALL');
                    } else {
                        try {
                            await syncMonthlyAttendanceFromApi(selectedMonth, selectedYear, selectedDevice);
                            dbRecords = await getMonthlyAttendanceFromSupabase(selectedMonth, selectedYear, selectedDevice.serial);
                        } catch (e) {
                            console.error('Sync error:', e);
                        }
                    }
                }

                setAttendanceData(dbRecords || []);
                setLastSynced(dbRecords && dbRecords[0]?.lastSyncedAt ? dbRecords[0].lastSyncedAt : new Date().toISOString());
            }
        } catch (err) {
            console.error('Error fetching monthly attendance:', err);
            setError(err.message || 'Failed to fetch attendance');
            setAttendanceData([]);
            setLastSynced(null);
        } finally {
            setLoading(false);
            setSyncing(false);
        }
    };

    const fetchEmployeesTable = async () => {
        try {
            let allEmployeesData = [];
            let page = 0;
            const pageSize = 1000;
            let hasMore = true;

            while (hasMore) {
                const { data, error } = await supabase
                    .from('employees')
                    .select('*')
                    .range(page * pageSize, (page + 1) * pageSize - 1);

                if (error) throw error;

                if (data && data.length > 0) {
                    allEmployeesData = [...allEmployeesData, ...data];
                    if (data.length < pageSize) {
                        hasMore = false;
                    } else {
                        page++;
                    }
                } else {
                    hasMore = false;
                }
            }

            setEmployeesData(allEmployeesData);
        } catch (error) {
            console.error('Error fetching employees table:', error);
        }
    };

    const getDaysInMonth = (month, year) => {
        return new Date(year, month, 0).getDate();
    };

    const getSundaysCount = (month, year) => {
        let count = 0;
        const days = new Date(year, month, 0).getDate();
        for (let i = 1; i <= days; i++) {
            if (new Date(year, month - 1, i).getDay() === 0) count++;
        }
        return count;
    };

    useEffect(() => {
        fetchEmployeesTable();
    }, []);

    useEffect(() => {
        fetchAttendanceData();
    }, [selectedMonth, selectedYear, selectedDevice]);

    const isEmployeeInTable = (employeeCode) => {
        if (!employeeCode) return false;
        const cleanId = employeeCode.toString().trim().toLowerCase();
        return employeesData.some(emp => {
            const empId = emp.id?.toString().trim().toLowerCase();
            const empEmployeeId = emp.employee_id?.toString().trim().toLowerCase();
            return empId === cleanId || empEmployeeId === cleanId;
        });
    };

    const filteredData = (() => {
        // 1. Get monthly records from attendanceData that match Search, Month, and Year filters
        const baseList = attendanceData.filter(item => {
            const matchesSearch =
                (item.employeeName?.toString().toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                (item.employeeCode?.toString().toLowerCase() || '').includes(searchTerm.toLowerCase());

            const matchesMonth = selectedMonth ? item.month === monthNames[selectedMonth - 1] : true;
            const matchesYear = selectedYear ? item.year?.toString() === selectedYear.toString() : true;

            const isMatched = isEmployeeInTable(item.employeeCode);

            let matchesFilterMode = true;
            if (matchFilter === 'MATCHED') {
                matchesFilterMode = isMatched;
            } else if (matchFilter === 'UNMATCHED') {
                matchesFilterMode = !isMatched;
            }

            return matchesSearch && matchesMonth && matchesYear && matchesFilterMode;
        });

        // 2. If showing verified or all (matchFilter is not UNMATCHED), append remaining employees from employees table
        if (matchFilter !== 'UNMATCHED') {
            const hasAttendance = (empId) => {
                return attendanceData.some(item => item.employeeCode === empId);
            };

            const remaining = employeesData
                .filter(emp => {
                    // Exclude if already in attendanceData (meaning they have monthly records)
                    if (hasAttendance(emp.employee_id)) return false;

                    // Apply search filter
                    const name = emp.name_as_per_aadhar || '';
                    const id = emp.employee_id || '';

                    const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        id.toLowerCase().includes(searchTerm.toLowerCase());

                    return matchesSearch;
                })
                .map(emp => ({
                    year: selectedYear,
                    month: monthNames[selectedMonth - 1],
                    employeeCode: emp.employee_id,
                    employeeName: emp.name_as_per_aadhar,
                    designation: emp.designation,
                    storeName: emp.joining_place,
                    deviceId: '-',
                    serialNo: '-',
                    presentDays: 0,
                    absentDays: getDaysInMonth(selectedMonth, selectedYear),
                    punchMiss: 0,
                    holidays: getSundaysCount(selectedMonth, selectedYear),
                    lateDays: 0,
                    totalWorkHours: '0h 0m',
                    totalWorkSecs: 0,
                    totalLunchTime: '0h 0m',
                    totalLunchSecs: 0,
                    isRemaining: true
                }));

            return [...baseList, ...remaining];
        }

        return baseList;
    })();

    const pageSize = 15;
    const totalPages = Math.ceil(filteredData.length / pageSize);
    const activePage = Math.min(currentPage, Math.max(1, totalPages));
    const paginatedData = filteredData.slice((activePage - 1) * pageSize, activePage * pageSize);

    const downloadExcel = () => {
        const dataToExport = filteredData.map((item, idx) => ({
            'S.No.': idx + 1,
            'Month/Year': `${item.month} ${item.year}`,
            'Employee Code': item.employeeCode,
            'Employee Name': item.employeeName,
            'Designation': item.designation,
            'Store Name': item.storeName,
            'Device ID': item.deviceId,
            'Serial NO': item.serialNo,
            'Present': item.presentDays,
            'Absent': item.absentDays,
            'Late Days': item.lateDays,
            'Avg Work Hours': item.presentDays > 0 ? formatSecsToHrsMins((item.totalWorkSecs || 0) / item.presentDays) : '0h 0m',
            'Avg Lunch Time': item.presentDays > 0 ? formatSecsToHrsMins((item.totalLunchSecs || 0) / item.presentDays) : '0h 0m'
        }));
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Monthly Attendance");
        XLSX.writeFile(workbook, `attendance_${selectedMonth}_${selectedYear}${selectedDevice.serial === 'ALL' ? '_all_devices' : ''}.xlsx`);
    };

    // Summary stats for all devices
    const totalEmployees = new Set(attendanceData.map(d => d.employeeCode)).size;
    const totalPresent = attendanceData.reduce((sum, d) => sum + (parseInt(d.presentDays) || 0), 0);
    const totalAbsent = attendanceData.reduce((sum, d) => sum + (parseInt(d.absentDays) || 0), 0);
    const totalLate = attendanceData.reduce((sum, d) => sum + (parseInt(d.lateDays) || 0), 0);
    const [monthlyTab, setMonthlyTab] = useState('sheet'); // 'sheet' | 'analytics'

    return (
        <div className="space-y-3.5 text-neutral-900">
            {/* Top Toolbar: Month/Year & Tabs at Left, Device Filter + Sync + Export at Right */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                        className="px-2.5 py-1 border-0 bg-white rounded-md focus:outline-none focus:ring-0 text-xs font-medium text-neutral-800 cursor-pointer"
                    >
                        {monthNames.map((m, idx) => (
                            <option key={m} value={idx + 1}>{m}</option>
                        ))}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                        className="px-2.5 py-1 border-0 bg-white rounded-md focus:outline-none focus:ring-0 text-xs font-medium text-neutral-800 cursor-pointer"
                    >
                        {[2024, 2025, 2026].map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>

                    <div className="flex items-center gap-1 pl-1">
                        <button
                            onClick={() => setMonthlyTab('sheet')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                monthlyTab === 'sheet' ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
                            }`}
                        >
                            Monthly Sheet
                        </button>
                        <button
                            onClick={() => setMonthlyTab('analytics')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                monthlyTab === 'analytics' ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60'
                            }`}
                        >
                            Summary &amp; Punctuality
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {lastSynced && (
                        <span className="text-[11px] text-neutral-400 hidden sm:inline">
                            Synced: <span className="text-neutral-600 font-mono">{new Date(lastSynced).toLocaleString('en-IN')}</span>
                        </span>
                    )}

                    <div className="relative">
                        <select
                            value={selectedDevice.name}
                            onChange={(e) => {
                                const selected = e.target.value;
                                if (selected === 'ALL DEVICES') {
                                    setSelectedDevice(ALL_DEVICES_OPTION);
                                } else {
                                    const device = DEVICES.find(d => d.name === selected);
                                    if (device) setSelectedDevice(device);
                                }
                            }}
                            className="appearance-none pl-2.5 pr-7 py-1 border-0 bg-white rounded-md focus:outline-none focus:ring-0 text-[11px] font-medium text-neutral-700 hover:text-neutral-900 cursor-pointer"
                        >
                            <option value="ALL DEVICES">All Devices</option>
                            {DEVICES.map(d => (
                                <option key={d.name} value={d.name}>{d.name}</option>
                            ))}
                        </select>
                        <Filter size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                    </div>

                    <button
                        onClick={downloadExcel}
                        disabled={filteredData.length === 0}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-medium text-[11px] transition-colors cursor-pointer ${filteredData.length === 0
                                ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                                : 'bg-neutral-900 hover:bg-neutral-800 text-white'
                            }`}
                    >
                        <Download size={12} />
                        Export Excel
                    </button>
                </div>
            </div>

            {/* 4 Interactive Monthly KPI Cards */}
            {(() => {
                const totalAll = Math.max(1, totalPresent + totalAbsent + totalLate);
                const presentPct = Math.round((totalPresent / totalAll) * 100);
                const latePct = Math.round((totalLate / totalAll) * 100);
                const absentPct = Math.round((totalAbsent / totalAll) * 100);
                return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div
                        onClick={() => setMonthlyTab(monthlyTab === 'sheet' ? 'analytics' : 'sheet')}
                        className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-1 cursor-pointer hover:border-neutral-300 active:scale-[0.99] transition-all flex items-center justify-between gap-3"
                    >
                        <div>
                            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Employees</p>
                            <p className="text-xl font-semibold text-neutral-900 tabular-nums mt-0.5">{totalEmployees}</p>
                            <p className="text-[10px] text-neutral-400 mt-0.5">{selectedDevice.name === 'ALL DEVICES' ? 'All devices' : selectedDevice.name}</p>
                        </div>
                        <svg viewBox="0 0 42 42" className="w-12 h-12 shrink-0 -rotate-90">
                            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
                            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${presentPct} 100`} strokeLinecap="round" className="transition-all duration-700" />
                        </svg>
                    </div>

                    <div
                        onClick={() => setMonthlyTab('analytics')}
                        className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-2 cursor-pointer hover:border-neutral-300 active:scale-[0.99] transition-all"
                    >
                        <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Present Days</p>
                            <span className="text-[10px] font-medium text-emerald-600 tabular-nums">{presentPct}%</span>
                        </div>
                        <p className="text-xl font-semibold text-emerald-600 tabular-nums">{totalPresent}</p>
                        <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
                            <div className="h-full bg-emerald-500 rounded-full animate-grow-x" style={{ width: `${Math.max(4, presentPct)}%` }} />
                        </div>
                    </div>

                    <div
                        onClick={() => setMonthlyTab('analytics')}
                        className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-3 cursor-pointer hover:border-neutral-300 active:scale-[0.99] transition-all"
                    >
                        <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Late Days</p>
                            <span className="text-[10px] font-medium text-amber-600 tabular-nums">{latePct}%</span>
                        </div>
                        <p className="text-xl font-semibold text-amber-600 tabular-nums">{totalLate}</p>
                        <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
                            <div className="h-full bg-amber-400 rounded-full animate-grow-x" style={{ width: `${Math.max(4, latePct)}%` }} />
                        </div>
                    </div>

                    <div
                        onClick={() => setMonthlyTab('analytics')}
                        className="bg-white rounded-xl border border-neutral-200 p-3.5 animate-card-4 cursor-pointer hover:border-neutral-300 active:scale-[0.99] transition-all"
                    >
                        <div className="flex items-center justify-between mb-1.5">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Absent Days</p>
                            <span className="text-[10px] font-medium text-rose-600 tabular-nums">{absentPct}%</span>
                        </div>
                        <p className="text-xl font-semibold text-rose-600 tabular-nums">{totalAbsent}</p>
                        <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden mt-2">
                            <div className="h-full bg-rose-500 rounded-full animate-grow-x" style={{ width: `${Math.max(4, absentPct)}%` }} />
                        </div>
                    </div>
                </div>
                );
            })()}

            {monthlyTab === 'analytics' && (() => {
                const totalAll = Math.max(1, totalPresent + totalAbsent + totalLate);
                const presentPct = Math.round((totalPresent / totalAll) * 100);
                const storeMap = {};
                attendanceData.forEach(d => {
                    const s = d.store || 'Other';
                    storeMap[s] = (storeMap[s] || 0) + (parseInt(d.presentDays) || 0);
                });
                const topStores = Object.entries(storeMap).sort((a, b) => b[1] - a[1]).slice(0, 3);
                const maxStore = topStores[0]?.[1] || 1;
                return (
                <div key="monthly-analytics" className="grid grid-cols-1 md:grid-cols-3 gap-3.5 animate-tab-enter">
                    {/* Card 1: Monthly Attendance Rate Ring */}
                    <div className="bg-white rounded-xl border border-neutral-200 p-4 flex items-center justify-between gap-4">
                        <div>
                            <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-1">Monthly Attendance Rate</p>
                            <p className="text-2xl font-semibold text-emerald-600 tabular-nums">{presentPct}%</p>
                            <p className="text-[11px] text-neutral-500 mt-1">{totalPresent} present days across {attendanceData.length} staff</p>
                        </div>
                        <svg viewBox="0 0 42 42" className="w-16 h-16 shrink-0 -rotate-90">
                            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
                            <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${presentPct} 100`} strokeLinecap="round" className="transition-all duration-700" />
                        </svg>
                    </div>

                    {/* Card 2: Top Stores by Present Days */}
                    <div className="bg-white rounded-xl border border-neutral-200 p-4">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-2">Top Stores (Present Days)</p>
                        <div className="space-y-2">
                            {topStores.map(([store, days]) => (
                                <div key={store}>
                                    <div className="flex justify-between text-[11px] mb-0.5">
                                        <span className="text-neutral-600 truncate">{store}</span>
                                        <span className="font-mono font-medium text-neutral-900 tabular-nums">{days}d</span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                                        <div className="h-full rounded-full bg-emerald-500 animate-grow-x" style={{ width: `${Math.max(8, (days / maxStore) * 100)}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Card 3: Punctuality vs Absence Breakdown */}
                    <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-col justify-between">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 mb-2">Punctuality &amp; Absence</p>
                        <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-neutral-100 gap-0.5 my-2">
                            <div style={{ width: `${(totalPresent / totalAll) * 100}%` }} className="h-full bg-emerald-500 animate-grow-x" />
                            <div style={{ width: `${(totalLate / totalAll) * 100}%` }} className="h-full bg-amber-400 animate-grow-x" />
                            <div style={{ width: `${(totalAbsent / totalAll) * 100}%` }} className="h-full bg-rose-500 animate-grow-x" />
                        </div>
                        <div className="flex justify-between text-[11px] text-neutral-500 pt-1">
                            <span>Present: <strong className="text-emerald-600 tabular-nums">{totalPresent}</strong></span>
                            <span>Late: <strong className="text-amber-600 tabular-nums">{totalLate}</strong></span>
                            <span>Absent: <strong className="text-rose-600 tabular-nums">{totalAbsent}</strong></span>
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* Clean Borderless Search Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                        type="text"
                        placeholder="Search employee by name or code..."
                        className="w-full pl-8 pr-3 py-1.5 border-0 bg-white rounded-lg focus:outline-none focus:ring-0 text-xs text-neutral-900 placeholder-neutral-400"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <span className="text-[11px] text-neutral-400 font-medium tabular-nums">
                    {filteredData.length} records
                </span>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden animate-tab-enter">
                <div className="overflow-x-auto scrollbar-thin">
                    <table className="w-full text-xs relative border-collapse">
                        <thead>
                            <tr className="border-b border-neutral-200 bg-white">
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-12">#</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-24">Month/Year</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-24">Employee Id</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-40">Employee Name</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-24">Store</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-20">Device ID</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] min-w-28">Serial No</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-20">Present</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-20">Absent</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-16">Late</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-24">Avg Work Hrs</th>
                                <th className="text-center px-3 py-2.5 font-medium text-neutral-400 text-[11px] w-24">Avg Lunch Time</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="12" className="text-center py-12">
                                        <div className="flex flex-col items-center justify-center gap-2 text-neutral-500 text-xs">
                                            <div className="w-6 h-6 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin"></div>
                                            Loading monthly attendance records...
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="12" className="text-center py-10">
                                        <p className="text-rose-600 text-xs mb-2 font-medium">{error}</p>
                                        <button
                                            onClick={() => fetchAttendanceData()}
                                            className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 rounded-lg text-white text-xs font-medium cursor-pointer"
                                        >
                                            Retry
                                        </button>
                                    </td>
                                </tr>
                            ) : paginatedData.length > 0 ? (
                                paginatedData.map((item, index) => {
                                    const actualIndex = (activePage - 1) * pageSize + index;
                                    const employeeProfile = employeesData.find(e => e.employee_id === item.employeeCode || e.id === item.employeeCode);
                                    const candidatePhoto = employeeProfile?.candidate_photo;
                                    return (
                                        <tr
                                            key={index}
                                            className="transition-colors hover:bg-neutral-50"
                                        >
                                            <td className="px-3 py-2 text-center text-[11px] font-mono text-neutral-400">{actualIndex + 1}</td>
                                            <td className="px-3 py-2 text-center text-[11px] font-medium text-neutral-600">{item.month} {item.year}</td>
                                            <td className="px-3 py-2 text-center text-[11px] font-mono font-medium text-neutral-600">{item.employeeCode}</td>
                                            <td className="px-3 py-2">
                                                <div className="flex items-center justify-center gap-2">
                                                    {candidatePhoto ? (
                                                        <img
                                                            src={candidatePhoto}
                                                            alt={item.employeeName}
                                                            className="w-6 h-6 rounded-full object-cover border border-neutral-200 flex-shrink-0"
                                                        />
                                                    ) : (
                                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold flex-shrink-0 ${getAvatarColor(item.employeeName)}`}>
                                                            {item.employeeName?.charAt(0).toUpperCase() || '?'}
                                                        </div>
                                                    )}
                                                    <span className="text-xs font-semibold text-neutral-900 truncate max-w-[140px]">{item.employeeName}</span>
                                                </div>
                                            </td>

                                            <td className="px-3 py-2 text-center text-[11px] text-neutral-600">{item.storeName || '-'}</td>
                                            <td className="px-3 py-2 text-center text-[11px] font-mono text-neutral-500">{item.deviceId || '-'}</td>
                                            <td className="px-3 py-2 text-center text-[11px] font-mono text-neutral-500">{item.serialNo || '-'}</td>
                                            <td className="px-3 py-2 text-center">
                                                <span className="inline-flex px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-[10px] font-semibold">
                                                    {item.presentDays}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                                <span className="inline-flex px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-full text-[10px] font-semibold">
                                                    {item.absentDays}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-center text-[11px] text-amber-600 font-semibold">
                                                {item.lateDays > 0 ? `${item.lateDays}d` : '-'}
                                            </td>
                                            <td className="px-3 py-2 text-center text-[11px] font-medium text-neutral-800">
                                                {formatSecsToHrsMins(item.presentDays > 0 ? (item.totalWorkSecs || 0) / item.presentDays : 0)}
                                            </td>
                                            <td className="px-3 py-2 text-center text-[11px] font-medium text-neutral-600">
                                                {formatSecsToHrsMins(item.presentDays > 0 ? (item.totalLunchSecs || 0) / item.presentDays : 0)}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="12" className="text-center py-12">
                                        <div className="flex flex-col items-center justify-center text-neutral-400">
                                            <Search size={26} className="mb-2 text-neutral-300" />
                                            <p className="text-xs font-medium text-neutral-600">No monthly attendance records found</p>
                                            <p className="text-[11px] text-neutral-400 mt-0.5">Adjust search criteria or date filters</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-neutral-100 text-xs">
                        <div className="text-neutral-500">
                            Showing <span className="font-semibold text-neutral-900">{(activePage - 1) * pageSize + 1}</span> to <span className="font-semibold text-neutral-900">{Math.min(activePage * pageSize, filteredData.length)}</span> of <span className="font-semibold text-neutral-900">{filteredData.length}</span> employees
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                disabled={activePage === 1}
                                onClick={() => setCurrentPage(activePage - 1)}
                                className="px-2.5 py-1 border border-neutral-200 bg-white hover:bg-neutral-50 rounded-md text-neutral-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium text-xs cursor-pointer"
                            >
                                Previous
                            </button>
                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1)
                                    .filter(page => page === 1 || page === totalPages || Math.abs(page - activePage) <= 1)
                                    .map((page, index, arr) => {
                                        const showEllipsis = index > 0 && page - arr[index - 1] > 1;
                                        return (
                                            <React.Fragment key={page}>
                                                {showEllipsis && <span className="text-neutral-400 px-1">...</span>}
                                                <button
                                                    onClick={() => setCurrentPage(page)}
                                                    className={`w-7 h-7 flex items-center justify-center font-medium rounded-md transition-colors text-xs cursor-pointer ${activePage === page
                                                            ? 'bg-neutral-900 text-white'
                                                            : 'text-neutral-600 hover:bg-neutral-100'
                                                        }`}
                                                >
                                                    {page}
                                                </button>
                                            </React.Fragment>
                                        );
                                    })}
                            </div>
                            <button
                                disabled={activePage === totalPages}
                                onClick={() => setCurrentPage(activePage + 1)}
                                className="px-2.5 py-1 border border-neutral-200 bg-white hover:bg-neutral-50 rounded-md text-neutral-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium text-xs cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttendanceMonthly;