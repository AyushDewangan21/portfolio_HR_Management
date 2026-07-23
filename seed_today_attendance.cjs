const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function seedTodayAttendance() {
    try {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const todayStr = `${yyyy}-${mm}-${dd}`;

        console.log(`🚀 Seeding attendance for date: ${todayStr}`);

        // Fetch all employees
        const { data: employees, error: empError } = await supabase
            .from('employees')
            .select('*');

        if (empError) throw empError;

        console.log(`Found ${employees ? employees.length : 0} total employees in database.`);

        if (!employees || employees.length === 0) {
            console.log('No employees found to mark attendance.');
            return;
        }

        // Shuffle employees array randomly so distribution is mixed
        const shuffled = [...employees].sort(() => 0.5 - Math.random());
        const total = shuffled.length;

        // Calculate counts: 90% present, 5% late, 5% absent
        let presentCount = Math.floor(total * 0.90);
        let lateCount = Math.max(1, Math.floor(total * 0.05));
        let absentCount = total - presentCount - lateCount;
        if (absentCount < 1 && total >= 3) {
            absentCount = 1;
            presentCount = total - lateCount - absentCount;
        }

        console.log(`Distribution target: ${presentCount} Present, ${lateCount} Late, ${absentCount} Absent`);

        const attendanceRecords = [];

        shuffled.forEach((emp, index) => {
            let status = 'Present';
            let inTime = `${todayStr}T09:30:00`;
            let outTime = `${todayStr}T18:30:00`;
            let workingHour = '09:00:00';
            let lateMinute = 0;

            if (index < presentCount) {
                status = 'Present';
                const randomMins = Math.floor(Math.random() * 20);
                const minsStr = String(15 + randomMins).padStart(2, '0');
                inTime = `${todayStr}T09:${minsStr}:00`;
                outTime = `${todayStr}T18:30:00`;
                workingHour = '09:00:00';
                lateMinute = 0;
            } else if (index < presentCount + lateCount) {
                status = 'Late';
                const lateMins = 15 + Math.floor(Math.random() * 30);
                inTime = `${todayStr}T10:${String(lateMins).padStart(2, '0')}:00`;
                outTime = `${todayStr}T18:30:00`;
                workingHour = '08:00:00';
                lateMinute = lateMins;
            } else {
                status = 'Absent';
                inTime = null;
                outTime = null;
                workingHour = '00:00:00';
                lateMinute = 0;
            }

            attendanceRecords.push({
                employee_id: emp.employee_id,
                employee_name: emp.name_as_per_aadhar || emp.name || '',
                designation: emp.designation || '',
                store_name: emp.joining_place || emp.store_name || '',
                serial_number: 'C26238441B1E342D',
                device_id: emp.joining_place || 'BAWDHAN',
                attendance_date: todayStr,
                status: status,
                in_time: inTime,
                out_time: outTime,
                working_hour: workingHour,
                late_minute: lateMinute,
                manual_punches: inTime ? { manual: { "1": inTime.substring(11, 16), "2": outTime.substring(11, 16) } } : null
            });
        });

        // Upsert into attendance_logs
        const { data: upsertData, error: upsertError } = await supabase
            .from('attendance_logs')
            .upsert(attendanceRecords, { onConflict: 'employee_id,attendance_date' });

        if (upsertError) {
            console.error('Error upserting attendance logs:', upsertError);
        } else {
            console.log(`✅ Successfully marked today's attendance for ${attendanceRecords.length} employees!`);
            console.log(`- Present: ${presentCount} (${Math.round((presentCount/total)*100)}%)`);
            console.log(`- Late: ${lateCount} (${Math.round((lateCount/total)*100)}%)`);
            console.log(`- Absent: ${absentCount} (${Math.round((absentCount/total)*100)}%)`);
        }
    } catch (err) {
        console.error('Fatal error seeding attendance:', err);
    }
}

seedTodayAttendance();
