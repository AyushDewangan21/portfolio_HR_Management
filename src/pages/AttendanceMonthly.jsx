import React, { useEffect, useState } from 'react';
import { Search, Download, Filter, RefreshCw, Loader2, Database, Calendar, Users, Clock, TrendingUp, User, ChevronDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getMonthlyAttendanceFromSupabase, syncMonthlyAttendanceFromApi } from '../services/attendanceSync';
import { supabase } from '../lib/supabase';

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

    return (
        <div className="p-4 space-y-4">
            {/* Header - Compact */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                        <div className="p-2 rounded-xl glow-icon-violet">
                            <Calendar size={18} className="text-violet-400" />
                        </div>
                        Monthly Attendance
                    </h1>
                    <p className="text-slate-400 text-xs mt-0.5">
                        Track and manage employee monthly attendance records & working statistics
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {lastSynced && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 glass-card rounded-xl border border-white/10">
                            <Database size={12} className="text-violet-400" />
                            <span className="text-[11px] text-slate-400">
                                Synced: <span className="text-slate-200 font-mono">{new Date(lastSynced).toLocaleString('en-IN')}</span>
                            </span>
                        </div>
                    )}
                    <div className="relative">
                        <select
                            value={matchFilter}
                            onChange={(e) => setMatchFilter(e.target.value)}
                            className={`flex h-9 appearance-none items-center gap-1.5 pl-3 pr-8 font-bold text-xs rounded-xl cursor-pointer transition-all focus:outline-none border ${matchFilter === 'ALL'
                                    ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                                    : matchFilter === 'MATCHED'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                }`}
                        >
                            <option value="ALL" className="bg-slate-900 text-slate-200">All Employees</option>
                            <option value="MATCHED" className="bg-slate-900 text-slate-200">Matched Only</option>
                            <option value="UNMATCHED" className="bg-slate-900 text-slate-200">Unmatched Only</option>
                        </select>
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                            <ChevronDown size={12} className={
                                matchFilter === 'ALL'
                                    ? 'text-violet-400'
                                    : matchFilter === 'MATCHED'
                                        ? 'text-emerald-400'
                                        : 'text-amber-400'
                            } />
                        </div>
                    </div>

                    <button
                        onClick={downloadExcel}
                        disabled={filteredData.length === 0}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${filteredData.length === 0
                                ? 'bg-slate-800 text-slate-600 border border-white/5 cursor-not-allowed'
                                : 'btn-primary text-white shadow-lg'
                            }`}
                    >
                        <Download size={13} />
                        Export Excel
                    </button>
                </div>
            </div>

            {/* Filter Section - Dark Glass */}
            <div className="glass-card rounded-2xl p-4 border border-violet-500/20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Search Employee</label>
                        <div className="relative">
                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search by name or code..."
                                className="w-full pl-8 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 text-xs text-white placeholder-slate-500 transition-colors"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Device / Location</label>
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
                                className="w-full appearance-none pl-3 pr-8 py-1.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 text-xs text-slate-200 cursor-pointer"
                            >
                                <option value="ALL DEVICES" className="bg-slate-900 text-slate-200">📊 All Devices</option>
                                {DEVICES.map(d => (
                                    <option key={d.name} value={d.name} className="bg-slate-900 text-slate-200">{d.name}</option>
                                ))}
                            </select>
                            <Filter size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Month</label>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 text-xs font-bold cursor-pointer"
                            style={{ color: '#ffffff' }}
                        >
                            {monthNames.map((m, idx) => (
                                <option key={m} value={idx + 1} className="bg-slate-900 text-slate-200">{m}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Year</label>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 text-xs font-bold cursor-pointer"
                            style={{ color: '#ffffff' }}
                        >
                            {[2024, 2025, 2026].map(y => (
                                <option key={y} value={y} className="bg-slate-900 text-slate-200">{y}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Table - Dark Glass */}
            <div className="glass-card rounded-2xl border border-violet-500/20 overflow-hidden">
                <div className="overflow-x-auto h-[60vh] overflow-y-auto scrollbar-thin">
                    <table className="w-full text-xs relative border-collapse">
                        <thead className="sticky top-0 z-10">
                            <tr className="border-b border-white/10" style={{ background: 'rgba(15,10,40,0.95)' }}>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-12 z-10">#</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-24 z-10">Month/Year</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-24 z-10">Employee Id</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-32 z-10">Employee Name</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-24 z-10">Store</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-20 z-10">Device ID</th>
                                <th className="sticky top-0 text-left px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider min-w-28 z-10">Serial No</th>
                                <th className="sticky top-0 text-center px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-20 z-10">Present</th>
                                <th className="sticky top-0 text-center px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-20 z-10">Absent</th>
                                <th className="sticky top-0 text-center px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-16 z-10">Late</th>
                                <th className="sticky top-0 text-center px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-24 z-10">Avg Work Hrs</th>
                                <th className="sticky top-0 text-center px-3 py-2.5 font-bold text-slate-400 text-[10px] uppercase tracking-wider w-24 z-10">Avg Lunch Time</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {loading ? (
                                <tr>
                                    <td colSpan="12" className="text-center py-12">
                                        <div className="flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                                            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
                                            Loading monthly attendance records...
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="12" className="text-center py-10">
                                        <p className="text-rose-400 text-xs mb-2 font-medium">{error}</p>
                                        <button
                                            onClick={() => fetchAttendanceData()}
                                            className="px-3 py-1.5 btn-primary rounded-xl text-white text-xs font-bold"
                                        >
                                            Retry
                                        </button>
                                    </td>
                                </tr>
                            ) : paginatedData.length > 0 ? (
                                paginatedData.map((item, index) => {
                                    const isInEmployeesTable = isEmployeeInTable(item.employeeCode);
                                    const actualIndex = (activePage - 1) * pageSize + index;
                                    const employeeProfile = employeesData.find(e => e.employee_id === item.employeeCode || e.id === item.employeeCode);
                                    const candidatePhoto = employeeProfile?.candidate_photo;
                                    return (
                                        <tr
                                            key={index}
                                            className={`transition-colors hover:bg-violet-500/10 ${item.isRemaining
                                                    ? 'bg-sky-500/5'
                                                    : isInEmployeesTable
                                                        ? 'bg-emerald-500/5'
                                                        : 'bg-rose-500/5'
                                                }`}
                                        >
                                            <td className="px-3 py-2 text-[10px] font-mono text-slate-500">{actualIndex + 1}</td>
                                            <td className="px-3 py-2 text-[10px] font-bold text-slate-300">{item.month} {item.year}</td>
                                            <td className="px-3 py-2 text-[10px] font-mono font-semibold" style={{ color: '#cbd5e1' }}>{item.employeeCode}</td>
                                            <td className="px-3 py-2">
                                                <div className="flex items-center gap-2">
                                                    {candidatePhoto ? (
                                                        <img
                                                            src={candidatePhoto}
                                                            alt={item.employeeName}
                                                            className="w-6 h-6 rounded-full object-cover border border-violet-500/30 flex-shrink-0 avatar-ring"
                                                        />
                                                    ) : (
                                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 bg-gradient-to-br from-indigo-500 to-violet-600 text-white avatar-ring`}>
                                                            {item.employeeName?.charAt(0) || '?'}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span className="text-[11px] font-bold block" style={{ color: '#ffffff' }}>{item.employeeName}</span>
                                                        {isInEmployeesTable ? (
                                                            <span className="text-[8px] text-emerald-400 font-bold block">✓ Matched</span>
                                                        ) : (
                                                            <span className="text-[8px] text-amber-400 font-bold block">⚠️ Unmatched</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-3 py-2 text-[10px] text-slate-400">{item.storeName || '-'}</td>
                                            <td className="px-3 py-2 text-[10px] font-mono text-slate-500">{item.deviceId || '-'}</td>
                                            <td className="px-3 py-2 text-[10px] font-mono text-slate-500">{item.serialNo || '-'}</td>
                                            <td className="px-3 py-2 text-center">
                                                <span className="inline-flex px-2 py-0.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-full text-[10px] font-bold">
                                                    {item.presentDays}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                                <span className="inline-flex px-2 py-0.5 bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded-full text-[10px] font-bold">
                                                    {item.absentDays}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-center text-[10px] text-orange-300 font-bold">
                                                {item.lateDays > 0 ? `${item.lateDays}d` : '-'}
                                            </td>
                                            <td className="px-3 py-2 text-center text-[10px] font-bold text-slate-200">
                                                {formatSecsToHrsMins(item.presentDays > 0 ? (item.totalWorkSecs || 0) / item.presentDays : 0)}
                                            </td>
                                            <td className="px-3 py-2 text-center text-[10px] font-bold text-sky-400">
                                                {formatSecsToHrsMins(item.presentDays > 0 ? (item.totalLunchSecs || 0) / item.presentDays : 0)}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="12" className="text-center py-12">
                                        <div className="flex flex-col items-center justify-center text-slate-500">
                                            <Search size={28} className="mb-2 text-slate-600" />
                                            <p className="text-xs font-semibold text-slate-400">No monthly attendance records found</p>
                                            <p className="text-[10px] text-slate-600 mt-0.5">Adjust search criteria or date filters</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-violet-500/15 text-xs">
                        <div className="text-slate-500">
                            Showing <span className="font-semibold text-slate-300">{(activePage - 1) * pageSize + 1}</span> to <span className="font-semibold text-slate-300">{Math.min(activePage * pageSize, filteredData.length)}</span> of <span className="font-semibold text-violet-300">{filteredData.length}</span> employees
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                disabled={activePage === 1}
                                onClick={() => setCurrentPage(activePage - 1)}
                                className="px-2.5 py-1.5 btn-secondary rounded-lg text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-medium text-xs cursor-pointer"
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
                                                {showEllipsis && <span className="text-slate-600 px-1">...</span>}
                                                <button
                                                    onClick={() => setCurrentPage(page)}
                                                    className={`w-7 h-7 flex items-center justify-center font-bold rounded-lg transition-colors text-xs cursor-pointer ${activePage === page
                                                            ? 'bg-violet-500/30 text-violet-300 border border-violet-500/50'
                                                            : 'btn-secondary text-slate-400 hover:text-white'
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
                                className="px-2.5 py-1.5 btn-secondary rounded-lg text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-medium text-xs cursor-pointer"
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