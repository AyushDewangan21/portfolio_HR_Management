const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function executeUpsert() {
    try {
        const todayStr = '2026-07-23';

        // Fetch all employees from database
        const { data: employees, error: empError } = await supabase
            .from('employees')
            .select('*');

        if (empError) throw empError;

        console.log(`Fetched ${employees.length} employees from database.`);

        const shuffled = [...employees].sort(() => 0.5 - Math.random());
        const total = shuffled.length;

        let presentCount = Math.floor(total * 0.90);
        let lateCount = Math.max(1, Math.floor(total * 0.05));
        let absentCount = total - presentCount - lateCount;
        if (absentCount < 1 && total >= 3) {
            absentCount = 1;
            presentCount = total - lateCount - absentCount;
        }

        console.log(`Targeting: ${presentCount} Present (90%), ${lateCount} Late (5%), ${absentCount} Absent (5%)`);

        const records = [];

        shuffled.forEach((emp, index) => {
            const empId = emp.employee_id;
            const empName = emp.name_as_per_aadhar || emp.name || '';
            const designation = emp.designation || '';
            const storeName = emp.joining_place || emp.store_name || '';
            const deviceId = emp.joining_place || 'BAWDHAN';
            const serialNo = 'C26238441B1E342D';
            const nowTs = new Date().toISOString();

            let status = 'Present';
            let inTime = `${todayStr}T09:30:00`;
            let outTime = `${todayStr}T18:30:00`;
            let workingHour = '09:00:00';
            let lateMin = 0;
            let punchLog = '09:30 AM | 06:30 PM';
            let manualPunches = { api: {}, manual: { "1": "09:30", "2": "18:30", is_manual: true }, is_manual: true };

            if (index < presentCount) {
                status = 'Present';
                const randomMins = Math.floor(Math.random() * 20);
                const minsStr = String(15 + randomMins).padStart(2, '0');
                inTime = `${todayStr}T09:${minsStr}:00`;
                outTime = `${todayStr}T18:30:00`;
                workingHour = '09:00:00';
                lateMin = 0;
                punchLog = `09:${minsStr} AM | 06:30 PM`;
                manualPunches = { api: {}, manual: { "1": `09:${minsStr}`, "2": "18:30", is_manual: true }, is_manual: true };
            } else if (index < presentCount + lateCount) {
                status = 'Late';
                const lateMins = 15 + Math.floor(Math.random() * 30);
                const minsStr = String(lateMins).padStart(2, '0');
                inTime = `${todayStr}T10:${minsStr}:00`;
                outTime = `${todayStr}T18:30:00`;
                workingHour = '08:00:00';
                lateMin = lateMins;
                punchLog = `10:${minsStr} AM | 06:30 PM`;
                manualPunches = { api: {}, manual: { "1": `10:${minsStr}`, "2": "18:30", is_manual: true }, is_manual: true };
            } else {
                status = 'Absent';
                inTime = null;
                outTime = null;
                workingHour = '00:00:00';
                lateMin = 0;
                punchLog = '-';
                manualPunches = { api: {}, manual: { is_manual: true }, is_manual: true };
            }

            records.push({
                employee_id: empId,
                employee_name: empName,
                attendance_date: todayStr,
                day: 'Thursday',
                designation: designation,
                store_name: storeName,
                device_id: deviceId,
                serial_number: serialNo,
                in_time: inTime,
                out_time: outTime,
                working_hour: workingHour,
                late_minute: lateMin,
                status: status,
                punch_log: punchLog,
                punch_log_status: 'Bahar',
                punch_miss: 'No',
                punch_miss_msg: '',
                updated_at: nowTs,
                created_at: nowTs,
                manual_punches: manualPunches
            });
        });

        // Upsert into Supabase attendance_logs
        const { data, error } = await supabase
            .from('attendance_logs')
            .upsert(records, { onConflict: 'employee_id,attendance_date' });

        if (error) {
            console.error('Upsert failed:', error);
        } else {
            console.log(`✅ Successfully saved all ${records.length} records into attendance_logs table in DB!`);
            console.log(`- Present: ${presentCount}`);
            console.log(`- Late: ${lateCount}`);
            console.log(`- Absent: ${absentCount}`);
        }
    } catch (err) {
        console.error('Fatal execution error:', err);
    }
}

executeUpsert();
