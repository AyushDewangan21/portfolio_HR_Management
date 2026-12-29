import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Attendancedaily from './AttendanceDaily';
import AttendanceMonthly from './AttendanceMonthly';
import { Calendar, BarChart3, Clock, Users, TrendingUp, CheckCircle, AlertCircle } from 'lucide-react';

const Attendance = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const activeSubTab = location.pathname.endsWith('/monthly') ? 'monthly' : 'daily';

    // Mock summary stats (you can replace with actual data from your components)
    const summaryStats = {
        totalEmployees: 156,
        presentToday: 142,
        absentToday: 14,
        onLeave: 8,
        attendanceRate: 91
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f8f9fa]">
            {/* Open Editorial Header */}
            <div className="bg-white px-4 lg:px-5 py-2.5 flex items-center justify-between">
                <div>
                    <h1 className="text-base font-semibold text-neutral-900 tracking-tight">
                        Attendance Management
                    </h1>
                </div>
                <div className="hidden md:flex items-center gap-2 text-xs text-neutral-500">
                    <Calendar size={13} className="text-neutral-400" />
                    <span>
                        {new Date().toLocaleDateString('en-IN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </span>
                </div>
            </div>

            {/* Main Content */}
            <div className="px-4 lg:px-5 py-3 flex-grow bg-[#f8f9fa]">
                {activeSubTab === 'daily' ? (
                    <Attendancedaily />
                ) : (
                    <AttendanceMonthly />
                )}
            </div>
        </div >
    );
};

export default Attendance;