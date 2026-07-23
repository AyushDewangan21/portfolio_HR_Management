const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function generateSQL() {
    try {
        const todayStr = '2026-07-23';

        // Fetch all employees from database
        const { data: employees, error: empError } = await supabase
            .from('employees')
            .select('*');

        if (empError) throw empError;

        console.log(`Fetched ${employees.length} employees.`);

        const shuffled = [...employees].sort(() => 0.5 - Math.random());
        const total = shuffled.length;

        let presentCount = Math.floor(total * 0.90);
        let lateCount = Math.max(1, Math.floor(total * 0.05));
        let absentCount = total - presentCount - lateCount;
        if (absentCount < 1 && total >= 3) {
            absentCount = 1;
            presentCount = total - lateCount - absentCount;
        }

        const values = [];

        shuffled.forEach((emp, index) => {
            const empId = `'${emp.employee_id}'`;
            const empName = `'${(emp.name_as_per_aadhar || emp.name || '').replace(/'/g, "''")}'`;
            const dateStr = `'${todayStr}'`;
            const dayName = `'Thursday'`;
            const designation = `'${(emp.designation || '').replace(/'/g, "''")}'`;
            const storeName = `'${(emp.joining_place || emp.store_name || '').replace(/'/g, "''")}'`;
            const deviceId = `'${(emp.joining_place || 'BAWDHAN').replace(/'/g, "''")}'`;
            const serialNo = `'C26238441B1E342D'`;
            const nowTs = `'2026-07-23 17:15:00'`;

            let status = 'Present';
            let inTime = `'${todayStr} 09:30:00'`;
            let outTime = `'${todayStr} 18:30:00'`;
            let workingHour = `'09:00:00'`;
            let lateMin = 0;
            let isLate = false;
            let punchLog = `'09:30 AM | 06:30 PM'`;
            let manualPunches = `'{"api":{},"manual":{"1":"09:30","2":"18:30","is_manual":true},"is_manual":true}'`;

            if (index < presentCount) {
                status = 'Present';
                const randomMins = Math.floor(Math.random() * 20);
                const minsStr = String(15 + randomMins).padStart(2, '0');
                inTime = `'${todayStr} 09:${minsStr}:00'`;
                outTime = `'${todayStr} 18:30:00'`;
                workingHour = `'09:00:00'`;
                lateMin = 0;
                isLate = false;
                punchLog = `'09:${minsStr} AM | 06:30 PM'`;
                manualPunches = `'{"api":{},"manual":{"1":"09:${minsStr}","2":"18:30","is_manual":true},"is_manual":true}'`;
            } else if (index < presentCount + lateCount) {
                status = 'Late';
                const lateMins = 15 + Math.floor(Math.random() * 30);
                inTime = `'${todayStr} 10:${String(lateMins).padStart(2, '0')}:00'`;
                outTime = `'${todayStr} 18:30:00'`;
                workingHour = `'08:00:00'`;
                lateMin = lateMins;
                isLate = true;
                punchLog = `'10:${String(lateMins).padStart(2, '0')} AM | 06:30 PM'`;
                manualPunches = `'{"api":{},"manual":{"1":"10:${String(lateMins).padStart(2, '0')}","2":"18:30","is_manual":true},"is_manual":true}'`;
            } else {
                status = 'Absent';
                inTime = 'null';
                outTime = 'null';
                workingHour = `'00:00:00'`;
                lateMin = 0;
                isLate = false;
                punchLog = "'-'";
                manualPunches = `'{"api":{},"manual":{"is_manual":true},"is_manual":true}'`;
            }

            const statusStr = `'${status}'`;

            values.push(`(${empId}, ${empName}, ${dateStr}, ${dayName}, ${designation}, ${storeName}, ${deviceId}, ${serialNo}, ${inTime}, ${outTime}, ${workingHour}, null, ${lateMin}, ${statusStr}, null, null, ${punchLog}, 'Bahar', 'No', '', ${nowTs}, ${nowTs}, ${manualPunches})`);
        });

        const sqlHeader = `-- Clean existing logs for today before inserting
DELETE FROM "public"."attendance_logs" WHERE "attendance_date" = '2026-07-23';

INSERT INTO "public"."attendance_logs" ("employee_id", "employee_name", "attendance_date", "day", "designation", "store_name", "device_id", "serial_number", "in_time", "out_time", "working_hour", "overtime", "late_minute", "status", "standard_lunch", "waste_time", "punch_log", "punch_log_status", "punch_miss", "punch_miss_msg", "updated_at", "created_at", "manual_punches") VALUES\n`;
        const sqlBody = values.join(',\n') + `;\n`;

        const fullSql = sqlHeader + sqlBody;

        fs.writeFileSync('attendance_seed_2026_07_23.sql', fullSql);
        console.log('✅ Generated attendance_seed_2026_07_23.sql successfully!');
    } catch (err) {
        console.error('Error:', err);
    }
}

generateSQL();
