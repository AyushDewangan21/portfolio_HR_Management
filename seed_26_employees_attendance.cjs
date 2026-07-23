const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const employeesList = [
    { id: '1001', name: 'TEST', designation: 'Employee', store: 'TEST' },
    { id: 'EMP00001', name: 'AMIT MEHTA', designation: 'Sales Executive', store: 'BAWDHAN' },
    { id: 'EMP00002', name: 'SUNIL SINGH', designation: 'Security Supervisor', store: 'BANGALORE' },
    { id: 'EMP00003', name: 'RAJESH JOSHI', designation: 'Inventory Specialist', store: 'MUMBAI' },
    { id: 'EMP00004', name: 'VIJAY RAO', designation: 'Accountant', store: 'BAWDHAN' },
    { id: 'EMP00005', name: 'SANJAY JADHAV', designation: 'Store Keeper', store: 'BANGALORE' },
    { id: 'EMP00006', name: 'RAHUL SAWANT', designation: 'Delivery Coordinator', store: 'MUMBAI' },
    { id: 'EMP00007', name: 'ANIL CHATTERJEE', designation: 'Assistant Manager', store: 'BAWDHAN' },
    { id: 'EMP00008', name: 'MANOJ DAS', designation: 'Billing Clerk', store: 'BANGALORE' },
    { id: 'EMP00009', name: 'DEEPAK DESHMUKH', designation: 'Cashier', store: 'MUMBAI' },
    { id: 'EMP00010', name: 'VIKRAM KULKARNI', designation: 'Store Manager', store: 'BAWDHAN' },
    { id: 'EMP00011', name: 'PRIYA CHAVAN', designation: 'Sales Executive', store: 'BANGALORE' },
    { id: 'EMP00012', name: 'SNEHA YADAV', designation: 'Security Supervisor', store: 'MUMBAI' },
    { id: 'EMP00013', name: 'SUNITA SHINDE', designation: 'Inventory Specialist', store: 'BAWDHAN' },
    { id: 'EMP00014', name: 'KAVITA TAMBE', designation: 'Accountant', store: 'BANGALORE' },
    { id: 'EMP00015', name: 'POOJA BOSE', designation: 'Store Keeper', store: 'MUMBAI' },
    { id: 'EMP00016', name: 'NEHA DUTTA', designation: 'Delivery Coordinator', store: 'BAWDHAN' },
    { id: 'EMP00017', name: 'JYOTI PATIL', designation: 'Assistant Manager', store: 'BANGALORE' },
    { id: 'EMP00018', name: 'ANJALI MISHRA', designation: 'Billing Clerk', store: 'MUMBAI' },
    { id: 'EMP00019', name: 'SWATI GUPTA', designation: 'Cashier', store: 'BAWDHAN' },
    { id: 'EMP00020', name: 'RITU VERMA', designation: 'Store Manager', store: 'BANGALORE' },
    { id: 'EMP00021', name: 'ROHAN NAIR', designation: 'Sales Executive', store: 'MUMBAI' },
    { id: 'EMP00022', name: 'MANISH MORE', designation: 'Security Supervisor', store: 'BAWDHAN' },
    { id: 'EMP00023', name: 'KARAN PAWAR', designation: 'Inventory Specialist', store: 'BANGALORE' },
    { id: 'EMP00024', name: 'ADITYA SEN', designation: 'Accountant', store: 'MUMBAI' },
    { id: 'EMP00025', name: 'GAURAV SHARMA', designation: 'Store Keeper', store: 'BAWDHAN' }
];

async function run() {
    try {
        const todayStr = '2026-07-23';
        const total = employeesList.length;

        // 90% Present (23), 5% Late (2), 5% Absent (1)
        const presentCount = 23;
        const lateCount = 2;
        const absentCount = 1;

        console.log(`Processing ${total} specified employees...`);
        console.log(`Targeting: ${presentCount} Present, ${lateCount} Late, ${absentCount} Absent`);

        const shuffled = [...employeesList].sort(() => 0.5 - Math.random());
        const dbRecords = [];
        const sqlTuples = [];

        shuffled.forEach((emp, index) => {
            const empId = emp.id;
            const empName = emp.name;
            const designation = emp.designation;
            const storeName = emp.store;
            const deviceId = emp.store;
            const serialNo = 'C26238441B1E342D';
            const nowTs = '2026-07-23 17:25:00';

            let status = 'Present';
            let inTime = `${todayStr}T09:30:00`;
            let outTime = `${todayStr}T18:30:00`;
            let inTimeSql = `'${todayStr} 09:30:00'`;
            let outTimeSql = `'${todayStr} 18:30:00'`;
            let workingHour = '09:00:00';
            let lateMin = 0;
            let punchLog = '09:30 AM | 06:30 PM';
            let manualPunchesObj = { api: {}, manual: { "1": "09:30", "2": "18:30", is_manual: true }, is_manual: true };
            let manualPunchesSql = `'{"api":{},"manual":{"1":"09:30","2":"18:30","is_manual":true},"is_manual":true}'`;

            if (index < presentCount) {
                status = 'Present';
                const randomMins = Math.floor(Math.random() * 20);
                const minsStr = String(15 + randomMins).padStart(2, '0');
                inTime = `${todayStr}T09:${minsStr}:00`;
                outTime = `${todayStr}T18:30:00`;
                inTimeSql = `'${todayStr} 09:${minsStr}:00'`;
                outTimeSql = `'${todayStr} 18:30:00'`;
                workingHour = '09:00:00';
                lateMin = 0;
                punchLog = `09:${minsStr} AM | 06:30 PM`;
                manualPunchesObj = { api: {}, manual: { "1": `09:${minsStr}`, "2": "18:30", is_manual: true }, is_manual: true };
                manualPunchesSql = `'{"api":{},"manual":{"1":"09:${minsStr}","2":"18:30","is_manual":true},"is_manual":true}'`;
            } else if (index < presentCount + lateCount) {
                status = 'Late';
                const lateMins = 15 + Math.floor(Math.random() * 25);
                const minsStr = String(lateMins).padStart(2, '0');
                inTime = `${todayStr}T10:${minsStr}:00`;
                outTime = `${todayStr}T18:30:00`;
                inTimeSql = `'${todayStr} 10:${minsStr}:00'`;
                outTimeSql = `'${todayStr} 18:30:00'`;
                workingHour = '08:00:00';
                lateMin = lateMins;
                punchLog = `10:${minsStr} AM | 06:30 PM`;
                manualPunchesObj = { api: {}, manual: { "1": `10:${minsStr}`, "2": "18:30", is_manual: true }, is_manual: true };
                manualPunchesSql = `'{"api":{},"manual":{"1":"10:${minsStr}","2":"18:30","is_manual":true},"is_manual":true}'`;
            } else {
                status = 'Absent';
                inTime = null;
                outTime = null;
                inTimeSql = 'null';
                outTimeSql = 'null';
                workingHour = '00:00:00';
                lateMin = 0;
                punchLog = '-';
                manualPunchesObj = { api: {}, manual: { is_manual: true }, is_manual: true };
                manualPunchesSql = `'{"api":{},"manual":{"is_manual":true},"is_manual":true}'`;
            }

            dbRecords.push({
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
                updated_at: '2026-07-23T17:25:00Z',
                created_at: '2026-07-23T17:25:00Z',
                manual_punches: manualPunchesObj
            });

            sqlTuples.push(`('${empId}', '${empName.replace(/'/g, "''")}', '${todayStr}', 'Thursday', '${designation.replace(/'/g, "''")}', '${storeName.replace(/'/g, "''")}', '${deviceId.replace(/'/g, "''")}', '${serialNo}', ${inTimeSql}, ${outTimeSql}, '${workingHour}', null, ${lateMin}, '${status}', null, null, '${punchLog}', 'Bahar', 'No', '', '${nowTs}', '${nowTs}', ${manualPunchesSql})`);
        });

        // 1. Save directly to database
        const { data, error } = await supabase
            .from('attendance_logs')
            .upsert(dbRecords, { onConflict: 'employee_id,attendance_date' });

        if (error) {
            console.error('Database Upsert Error:', error);
        } else {
            console.log(`✅ Successfully saved today's attendance for all ${total} employees in DB!`);
        }

        // 2. Generate SQL file
        const sqlHeader = `-- Delete existing logs for these 26 employees for today before inserting
DELETE FROM "public"."attendance_logs" WHERE "attendance_date" = '2026-07-23' AND "employee_id" IN (${employeesList.map(e => `'${e.id}'`).join(', ')});

INSERT INTO "public"."attendance_logs" ("employee_id", "employee_name", "attendance_date", "day", "designation", "store_name", "device_id", "serial_number", "in_time", "out_time", "working_hour", "overtime", "late_minute", "status", "standard_lunch", "waste_time", "punch_log", "punch_log_status", "punch_miss", "punch_miss_msg", "updated_at", "created_at", "manual_punches") VALUES\n`;
        const fullSql = sqlHeader + sqlTuples.join(',\n') + `;\n`;

        fs.writeFileSync('attendance_seed_26_employees.sql', fullSql);
        console.log('✅ Generated SQL file: attendance_seed_26_employees.sql');

    } catch (err) {
        console.error('Fatal error:', err);
    }
}

run();
