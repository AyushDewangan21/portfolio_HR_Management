const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx > 0) {
                const key = trimmed.slice(0, eqIdx).trim();
                const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
                if (!process.env[key]) process.env[key] = val;
            }
        }
    }
}

loadEnv();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const pad2 = (n) => String(n).padStart(2, '0');

function buildRecord(emp, dateStr, empIdx, dayNum) {
    const dateObj = new Date(`${dateStr}T00:00:00`);
    const isSunday = dateObj.getDay() === 0;
    const seed = (empIdx * 31 + dayNum * 17) % 100;

    let status = 'Present';
    let inTime = null;
    let outTime = null;
    let workingHour = '09:00:00';
    let lateMinute = 0;

    // On Sundays, ~35% Day Off, ~55% Present, ~10% Absent/Late for realistic retail/store roster
    if (isSunday && seed < 35) {
        status = 'Day Off';
        workingHour = '00:00:00';
    } else if (seed >= 94) {
        status = 'Absent';
        workingHour = '00:00:00';
    } else if (seed >= 90) {
        status = 'Half Day';
        const inMin = pad2(15 + (seed % 15));
        inTime = `${dateStr}T09:${inMin}:00`;
        outTime = `${dateStr}T13:45:00`;
        workingHour = '04:30:00';
    } else if (seed >= 80) {
        status = 'Late';
        const lateMins = 12 + ((empIdx + dayNum * 5) % 38);
        const hour = 10 + Math.floor(lateMins / 60);
        const mins = lateMins % 60;
        inTime = `${dateStr}T${pad2(hour)}:${pad2(mins)}:00`;
        outTime = `${dateStr}T18:45:00`;
        workingHour = '08:15:00';
        lateMinute = lateMins;
    } else {
        status = 'Present';
        const inMin = pad2(5 + ((empIdx * 3 + dayNum) % 35));
        const outMin = pad2(20 + ((empIdx * 5 + dayNum) % 35));
        inTime = `${dateStr}T09:${inMin}:00`;
        outTime = `${dateStr}T18:${outMin}:00`;
        workingHour = '09:10:00';
    }

    return {
        employee_id: emp.employee_id,
        employee_name: emp.name_as_per_aadhar || '',
        designation: emp.designation || 'Employee',
        store_name: emp.joining_place || '',
        serial_number: 'C26238441B1E342D',
        device_id: emp.joining_place || 'WAGHOLI',
        attendance_date: dateStr,
        status,
        in_time: inTime,
        out_time: outTime,
        working_hour: workingHour,
        late_minute: lateMinute,
        manual_punches: inTime
            ? { manual: { '1': inTime.substring(11, 16), '2': outTime.substring(11, 16) } }
            : null
    };
}

async function main() {
    try {
        console.log('1. Fetching employees...');
        const { data: employees, error: empErr } = await supabase
            .from('employees')
            .select('employee_id, name_as_per_aadhar, designation, joining_place, status')
            .order('employee_id', { ascending: true });

        if (empErr) throw empErr;
        if (!employees || employees.length === 0) {
            console.log('No employees found.');
            return;
        }
        console.log(`   Found ${employees.length} employees.`);

        // Seed 2026-12-01 through 2026-12-28 (preserving 2026-12-29)
        const records = [];
        for (let day = 1; day <= 28; day++) {
            const dateStr = `2026-12-${pad2(day)}`;
            employees.forEach((emp, empIdx) => {
                records.push(buildRecord(emp, dateStr, empIdx, day));
            });
        }

        console.log(`2. Upserting ${records.length} attendance records for 2026-12-01..2026-12-28...`);
        const chunkSize = 200;
        for (let i = 0; i < records.length; i += chunkSize) {
            const chunk = records.slice(i, i + chunkSize);
            const { error } = await supabase
                .from('attendance_logs')
                .upsert(chunk, { onConflict: 'employee_id,attendance_date' });
            if (error) throw error;
            process.stdout.write(`   Upserted ${Math.min(i + chunkSize, records.length)}/${records.length}\r`);
        }

        console.log(`\nDone! Seeded December 1–28, 2026 attendance for ${employees.length} employees.`);
    } catch (err) {
        console.error('Seed failed:', err);
        process.exit(1);
    }
}

main();

