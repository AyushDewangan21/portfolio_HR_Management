const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://zbjxsvdfomxoupdkwsfb.supabase.co';
const supabaseAnonKey = 'sb_publishable_fOASj-bZ1USR2jOy1DIEwQ_4Heazfdb';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const convert24hTo12h = (time24) => {
    if (!time24) return "";
    const parts = time24.split(':');
    if (parts.length < 2) return time24;
    let hour = parseInt(parts[0], 10);
    const minute = parseInt(parts[1], 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;
    const mm = minute.toString().padStart(2, '0');
    return `${hour}:${mm} ${ampm}`;
};

async function seedJulyAttendance() {
    try {
        console.log('🚀 Starting July 2026 attendance seeding (01-07-2026 to 24-07-2026)...');

        // Fetch all employees
        const { data: employees, error: empError } = await supabase
            .from('employees')
            .select('*');

        if (empError) throw empError;

        console.log(`Found ${employees ? employees.length : 0} employees in database.`);

        if (!employees || employees.length === 0) {
            console.log('No employees found to mark attendance.');
            return;
        }

        const dates = [];
        for (let day = 1; day <= 24; day++) {
            const dd = String(day).padStart(2, '0');
            dates.push(`2026-07-${dd}`);
        }

        let totalRecordsCreated = 0;

        for (const dateStr of dates) {
            const dateObj = new Date(`${dateStr}T00:00:00`);
            const isSunday = dateObj.getDay() === 0;

            const shuffled = [...employees].sort(() => 0.5 - Math.random());
            const total = shuffled.length;

            let presentCount = Math.floor(total * 0.85);
            let lateCount = Math.max(1, Math.floor(total * 0.10));
            let absentCount = total - presentCount - lateCount;
            if (absentCount < 1 && total >= 3) {
                absentCount = 1;
                presentCount = total - lateCount - absentCount;
            }

            const attendanceRecords = [];

            shuffled.forEach((emp, index) => {
                const empId = emp.employee_id || emp.id;
                const empName = emp.name_as_per_aadhar || emp.name || 'Employee';
                const designation = emp.designation || '';
                const storeName = emp.joining_place || emp.store_name || 'BAWDHAN';

                if (isSunday) {
                    attendanceRecords.push({
                        employee_id: empId,
                        employee_name: empName,
                        designation: designation,
                        store_name: storeName,
                        serial_number: 'C26238441B1E342D',
                        device_id: storeName,
                        attendance_date: dateStr,
                        status: 'Day Off',
                        in_time: null,
                        out_time: null,
                        working_hour: '00:00:00',
                        late_minute: 0,
                        manual_punches: null
                    });
                } else {
                    let status = 'Present';
                    let inTime = null;
                    let outTime = null;
                    let workingHour = '00:00:00';
                    let lateMinute = 0;

                    if (index < presentCount) {
                        status = 'Present';
                        const randomMins = Math.floor(Math.random() * 20);
                        const minsStr = String(15 + randomMins).padStart(2, '0');
                        inTime = `${dateStr}T09:${minsStr}:00`;
                        outTime = `${dateStr}T18:30:00`;
                        workingHour = '09:00:00';
                        lateMinute = 0;
                    } else if (index < presentCount + lateCount) {
                        status = 'Late';
                        const lateMins = 15 + Math.floor(Math.random() * 30);
                        inTime = `${dateStr}T10:${String(lateMins).padStart(2, '0')}:00`;
                        outTime = `${dateStr}T18:30:00`;
                        workingHour = '08:00:00';
                        lateMinute = lateMins;
                    } else {
                        status = 'Absent';
                        inTime = null;
                        outTime = null;
                        workingHour = '00:00:00';
                        lateMinute = 0;
                    }

                    const inTime12 = inTime ? convert24hTo12h(inTime.substring(11, 16)) : "";
                    const outTime12 = outTime ? convert24hTo12h(outTime.substring(11, 16)) : "";

                    attendanceRecords.push({
                        employee_id: empId,
                        employee_name: empName,
                        designation: designation,
                        store_name: storeName,
                        serial_number: 'C26238441B1E342D',
                        device_id: storeName,
                        attendance_date: dateStr,
                        status: status,
                        in_time: inTime,
                        out_time: outTime,
                        working_hour: workingHour,
                        late_minute: lateMinute,
                        manual_punches: inTime ? { "1": inTime12, "2": outTime12, "3": "", "4": "", "5": "", is_manual: true } : { absent: true }
                    });
                }
            });

            // Upsert in batches
            const { error: upsertError } = await supabase
                .from('attendance_logs')
                .upsert(attendanceRecords, { onConflict: 'employee_id,attendance_date' });

            if (upsertError) {
                console.error(`❌ Error seeding date ${dateStr}:`, upsertError);
            } else {
                totalRecordsCreated += attendanceRecords.length;
                console.log(`✅ Seeded ${dateStr} (${attendanceRecords.length} records) ${isSunday ? '[Sunday Day Off]' : ''}`);
            }
        }

        console.log(`🎉 Finished! Seeded a total of ${totalRecordsCreated} attendance records for July 1-24, 2026.`);
    } catch (err) {
        console.error('Fatal error seeding July attendance:', err);
    }
}

seedJulyAttendance();
