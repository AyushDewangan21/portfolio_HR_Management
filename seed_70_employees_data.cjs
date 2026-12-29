const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load .env if present, otherwise fall back to project Supabase credentials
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

const FIRST_NAMES_MALE = [
    'ROHAN', 'SACHIN', 'AMIT', 'VIKRAM', 'PRATIK', 'SURAJ', 'AKASH', 'NIKHIL',
    'MANOJ', 'SANDIP', 'GANESH', 'MAHESH', 'RAJESH', 'UMESH', 'NITIN', 'TUSHAR',
    'PRASHANT', 'SWAPNIL', 'YOGESH', 'ANKIT', 'ABHISHEK', 'KARTIK', 'SHUBHAM',
    'OMKAR', 'VAIBHAV', 'ADITYA', 'VARUN', 'HARSHAL', 'CHETAN', 'SAURABH',
    'DEEPAK', 'KIRAN', 'SUNIL', 'ANIL', 'VINOD', 'RAMESH', 'DINESH', 'SAGAR',
    'PRADEEP', 'PANKAJ', 'SUMIT', 'MAYUR', 'ROHIT', 'KUNAL', 'SHASHANK'
];

const FIRST_NAMES_FEMALE = [
    'PRIYA', 'SNEHAL', 'POOJA', 'NEHA', 'AARTI', 'KOMAL', 'SHWETA', 'PRATIKSHA',
    'RUTUJA', 'SAYALI', 'KAVITA', 'SUNITA', 'ANJALI', 'MANISHA', 'PALLAVI',
    'SHRADHA', 'VAISHNAVI', 'TEJASWINI', 'MEGHA', 'SWATI', 'SONALI', 'DEEPA',
    'ASHWINI', 'SUPRIYA', 'MONIKA'
];

const LAST_NAMES = [
    'PATIL', 'KULKARNI', 'DESHMUKH', 'JADHAV', 'SHINDE', 'PAWAR', 'MORE',
    'CHAVAN', 'SAWANT', 'GAIKWAD', 'KADAM', 'JOSHI', 'BHOITE', 'TAMBE',
    'SHARMA', 'VERMA', 'YADAV', 'GUPTA', 'SINGH', 'MISHRA', 'NAIR',
    'RAO', 'KALE', 'THAKUR', 'BANSODE', 'SONAWANE', 'BORSE', 'NIKAM'
];

const FATHER_FIRST_NAMES = [
    'SURESH', 'RAMESH', 'SUBHASH', 'PRAKASH', 'ASHOK', 'VIJAY', 'SANJAY',
    'MOHAN', 'RAJU', 'DILIP', 'BABURAO', 'SHANKAR', 'NARAYAN', 'HARISH',
    'VISHNU', 'KISHOR', 'ARUN', 'DEVENDRA', 'MAHADEV', 'BALASAHEB', 'GOVIND'
];

const COMPANIES_AND_PLACES = [
    { company: 'BALAJI WINES', place: 'WAGHOLI', branch: 'WAGHOLI MAIN' },
    { company: 'BALAJI WINES', place: 'KOREGAON PARK', branch: 'KP PUNE' },
    { company: 'MADHURA WINES', place: 'MADHURA WINES', branch: 'SHIVAJINAGAR' },
    { company: 'KUNAL FINE WINE', place: 'ULWE NAVI MUMBAI', branch: 'ULWE SECTOR 9' },
    { company: 'THE LIQUOR STORY - VISHAL', place: 'VISHAL WINES', branch: 'HINJEWADI' },
    { company: 'FRIENDS WINE', place: 'PIMPRI PUNE', branch: 'PIMPRI CHOWK' },
    { company: 'Office', place: 'MUMBAI', branch: 'ANDHERI EAST' },
    { company: 'Office', place: 'HINJEWADI', branch: 'PHASE 2 PUNE' },
    { company: 'BALAJI WINES', place: 'BHUGAON', branch: 'PAUD ROAD' },
    { company: 'MADHURA WINES', place: 'AKOLE', branch: 'AKOLE MAIN' }
];

const IFSC_PREFIXES = ['SBIN000', 'HDFC000', 'ICIC000', 'AXIS000', 'MAHB000', 'KKBK000'];

const LEAVE_REASONS = {
    'Casual Leave': [
        'Attending family function in hometown',
        'Personal bank and documentation work',
        'Urgent household maintenance work',
        'Family outstation travel',
        'Attending relative wedding ceremony'
    ],
    'Sick Leave': [
        'Seasonal fever and doctor advised rest',
        'Severe migraine and medical checkup',
        'Viral infection recovery',
        'Dental procedure and follow-up',
        'Food poisoning and rest advised'
    ],
    'Earned Leave': [
        'Planned annual family vacation',
        'Visiting native place for festival',
        'Personal travel planned in advance'
    ],
    'Paternity Leave': [
        'Newborn baby care and family support'
    ],
    'Maternity Leave': [
        'Maternity care and rest'
    ]
};

function pad2(n) {
    return String(n).padStart(2, '0');
}

function formatDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addDays(baseDate, days) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + days);
    return d;
}

function pick(arr, idx) {
    return arr[idx % arr.length];
}

function generate70Employees(existingIds) {
    const employees = [];
    const usedNames = new Set();
    let candidateId = 6001;

    for (let i = 0; i < 70; i++) {
        while (existingIds.has(String(candidateId))) {
            candidateId++;
        }
        const empId = String(candidateId++);

        const isFemale = i % 3 === 2;
        const firstNamePool = isFemale ? FIRST_NAMES_FEMALE : FIRST_NAMES_MALE;
        let firstName = firstNamePool[(i * 7 + (isFemale ? 3 : 5)) % firstNamePool.length];
        let lastName = LAST_NAMES[(i * 11 + 3) % LAST_NAMES.length];
        let fullName = `${firstName} ${lastName}`;
        let attempt = 1;
        while (usedNames.has(fullName)) {
            lastName = LAST_NAMES[(i * 11 + 3 + attempt) % LAST_NAMES.length];
            fullName = `${firstName} ${lastName}`;
            attempt++;
        }
        usedNames.add(fullName);

        const fatherFirst = FATHER_FIRST_NAMES[(i * 5 + 2) % FATHER_FIRST_NAMES.length];
        const fatherName = `${fatherFirst} ${lastName}`;

        const dobYear = 1984 + (i % 18); // 1984..2001
        const dobMonth = 1 + ((i * 3) % 12);
        const dobDay = 1 + ((i * 7) % 28);
        const dob = `${dobYear}-${pad2(dobMonth)}-${pad2(dobDay)}`;

        const dojYear = 2021 + (i % 6); // 2021..2026
        const dojMonth = 1 + ((i * 5) % 11);
        const dojDay = 1 + ((i * 4) % 27);
        const doj = `${dojYear}-${pad2(dojMonth)}-${pad2(dojDay)}`;

        const loc = COMPANIES_AND_PLACES[i % COMPANIES_AND_PLACES.length];

        let designation = 'Employee';
        let salary = 18500 + ((i % 12) * 1500);
        if (i % 14 === 0) {
            designation = 'HOD';
            salary = 52000 + ((i % 4) * 3500);
        } else if (i % 7 === 0) {
            designation = 'Manager';
            salary = 34000 + ((i % 6) * 2500);
        }

        const mobileNo = `98${String(10234500 + i * 137).slice(0, 8)}`;
        const familyMobileNo = `97${String(65432100 + i * 193).slice(0, 8)}`;
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i + 1}@company.com`;
        const aadharNo = `45${String(1029384700 + i * 7919).slice(0, 10)}`;
        const accountNo = `3019${String(10004500 + i * 3571).slice(0, 8)}`;
        const ifscCode = `${IFSC_PREFIXES[i % IFSC_PREFIXES.length]}${String(1001 + (i * 17) % 8999)}`;

        employees.push({
            employee_id: empId,
            indent_no: `IND${202600 + i + 1}`,
            name_as_per_aadhar: fullName,
            father_name: fatherName,
            dob,
            gender: isFemale ? 'Female' : 'Male',
            mobile_no: mobileNo,
            candidate_email: email,
            family_mobile_no: familyMobileNo,
            date_of_joining: doj,
            joining_place: loc.place,
            designation,
            salary,
            joining_company_name: loc.company,
            mode_of_attendance: i % 5 === 0 ? 'Manual' : 'Biometric',
            aadhar_no: aadharNo,
            current_account_no: accountNo,
            ifsc_code: ifscCode,
            branch_name: loc.branch,
            payment_mode: 'Bank Transfer',
            beneficiary_name: fullName,
            status: 'Active',
            aadhar_front_image: '',
            aadhar_back_image: '',
            candidate_photo: '',
            pan_card_image: '',
            bank_passbook_image: '',
            resume_url: ''
        });
    }

    return employees;
}

function generateLeaves(allEmployees, today) {
    // Pick 20 employees spread across existing + new employees
    const sampleEmployees = allEmployees.filter(e => e.status === 'Active').slice(0, 20);
    const leaves = [];

    const specs = [
        // Approved leaves (some covering today so attendance & leave match)
        { idx: 0, offsetFrom: -1, duration: 3, type: 'Sick Leave', status: 'Approved' },
        { idx: 1, offsetFrom: 0, duration: 2, type: 'Casual Leave', status: 'Approved' },
        { idx: 2, offsetFrom: -5, duration: 2, type: 'Casual Leave', status: 'Approved' },
        { idx: 3, offsetFrom: -10, duration: 4, type: 'Earned Leave', status: 'Approved' },
        { idx: 4, offsetFrom: 3, duration: 2, type: 'Casual Leave', status: 'Approved' },
        { idx: 5, offsetFrom: 5, duration: 5, type: 'Earned Leave', status: 'Approved' },
        { idx: 6, offsetFrom: -3, duration: 1, type: 'Sick Leave', status: 'Approved' },

        // Pending leaves (upcoming & today)
        { idx: 7, offsetFrom: 1, duration: 2, type: 'Casual Leave', status: 'Pending' },
        { idx: 8, offsetFrom: 2, duration: 3, type: 'Earned Leave', status: 'Pending' },
        { idx: 9, offsetFrom: 1, duration: 1, type: 'Sick Leave', status: 'Pending' },
        { idx: 10, offsetFrom: 4, duration: 2, type: 'Casual Leave', status: 'Pending' },
        { idx: 11, offsetFrom: 6, duration: 4, type: 'Earned Leave', status: 'Pending' },
        { idx: 12, offsetFrom: 2, duration: 1, type: 'Casual Leave', status: 'Pending' },
        { idx: 13, offsetFrom: 7, duration: 3, type: 'Paternity Leave', status: 'Pending' },
        { idx: 14, offsetFrom: 3, duration: 2, type: 'Sick Leave', status: 'Pending' },
        { idx: 15, offsetFrom: 8, duration: 2, type: 'Casual Leave', status: 'Pending' },

        // Rejected leaves
        { idx: 16, offsetFrom: -2, duration: 3, type: 'Earned Leave', status: 'Rejected' },
        { idx: 17, offsetFrom: 1, duration: 5, type: 'Casual Leave', status: 'Rejected' },
        { idx: 18, offsetFrom: -7, duration: 2, type: 'Casual Leave', status: 'Rejected' },
        { idx: 19, offsetFrom: 4, duration: 3, type: 'Sick Leave', status: 'Rejected' }
    ];

    for (const spec of specs) {
        const emp = sampleEmployees[spec.idx];
        if (!emp) continue;

        const fromD = addDays(today, spec.offsetFrom);
        const toD = addDays(fromD, spec.duration - 1);
        const reasons = LEAVE_REASONS[spec.type] || ['Personal work'];
        const reason = pick(reasons, spec.idx);

        leaves.push({
            employee_id: emp.employee_id,
            name: emp.name_as_per_aadhar,
            from_date: formatDate(fromD),
            to_date: formatDate(toD),
            days: spec.duration,
            leave_type: spec.type,
            reason,
            status: spec.status
        });
    }

    return leaves;
}

function generateTodayAttendance(employees, todayStr, approvedTodayIds) {
    return employees.map((emp, index) => {
        // If employee has an approved leave covering today, mark Absent
        if (approvedTodayIds.has(String(emp.employee_id))) {
            return {
                employee_id: emp.employee_id,
                employee_name: emp.name_as_per_aadhar || '',
                designation: emp.designation || 'Employee',
                store_name: emp.joining_place || '',
                serial_number: 'C26238441B1E342D',
                device_id: emp.joining_place || 'WAGHOLI',
                attendance_date: todayStr,
                status: 'Absent',
                in_time: null,
                out_time: null,
                working_hour: '00:00:00',
                late_minute: 0,
                manual_punches: null
            };
        }

        // Deterministic realistic mix: ~78% Present, ~12% Late, ~5% Half Day, ~5% Absent
        const mod = index % 20;
        let status = 'Present';
        let inTime = null;
        let outTime = null;
        let workingHour = '09:00:00';
        let lateMinute = 0;

        if (mod === 19) {
            status = 'Absent';
            workingHour = '00:00:00';
        } else if (mod === 18) {
            status = 'Half Day';
            const inMin = pad2(15 + (index % 15));
            inTime = `${todayStr}T09:${inMin}:00`;
            outTime = `${todayStr}T13:45:00`;
            workingHour = '04:30:00';
        } else if (mod === 16 || mod === 17) {
            status = 'Late';
            const lateMins = 18 + ((index * 7) % 35);
            const hour = 10 + Math.floor(lateMins / 60);
            const mins = lateMins % 60;
            inTime = `${todayStr}T${pad2(hour)}:${pad2(mins)}:00`;
            outTime = `${todayStr}T18:45:00`;
            workingHour = '08:15:00';
            lateMinute = lateMins;
        } else {
            status = 'Present';
            const inMin = pad2(5 + ((index * 3) % 35));
            const outMin = pad2(25 + ((index * 5) % 30));
            inTime = `${todayStr}T09:${inMin}:00`;
            outTime = `${todayStr}T18:${outMin}:00`;
            workingHour = '09:10:00';
        }

        return {
            employee_id: emp.employee_id,
            employee_name: emp.name_as_per_aadhar || '',
            designation: emp.designation || 'Employee',
            store_name: emp.joining_place || '',
            serial_number: 'C26238441B1E342D',
            device_id: emp.joining_place || 'WAGHOLI',
            attendance_date: todayStr,
            status,
            in_time: inTime,
            out_time: outTime,
            working_hour: workingHour,
            late_minute: lateMinute,
            manual_punches: inTime
                ? { manual: { '1': inTime.substring(11, 16), '2': outTime.substring(11, 16) } }
                : null
        };
    });
}

async function main() {
    try {
        const today = new Date();
        const todayStr = formatDate(today);

        console.log('1. Fetching existing employees...');
        const { data: existingEmployees, error: fetchErr } = await supabase
            .from('employees')
            .select('employee_id, name_as_per_aadhar, designation, joining_place, status');
        if (fetchErr) throw fetchErr;

        const existingIds = new Set((existingEmployees || []).map(e => String(e.employee_id)));
        console.log(`   Found ${existingIds.size} existing employees.`);

        // Generate and insert 70 new realistic employees
        const newEmployees = generate70Employees(existingIds);
        console.log(`2. Inserting ${newEmployees.length} new employees (IDs ${newEmployees[0].employee_id}..${newEmployees[newEmployees.length - 1].employee_id})...`);

        const { data: insertedEmployees, error: empInsertErr } = await supabase
            .from('employees')
            .upsert(newEmployees, { onConflict: 'employee_id' })
            .select('employee_id, name_as_per_aadhar, designation, joining_place, status');
        if (empInsertErr) throw empInsertErr;
        console.log(`   Inserted/upserted ${insertedEmployees.length} employees.`);

        const combinedEmployees = [
            ...(existingEmployees || []),
            ...newEmployees
        ];

        // Generate and insert leave requests
        console.log('3. Generating leave requests...');
        const leaveRecords = generateLeaves(newEmployees, today);

        const { data: existingLeaves, error: leaveFetchErr } = await supabase
            .from('leaves')
            .select('employee_id, from_date, to_date');
        if (leaveFetchErr) throw leaveFetchErr;

        const existingLeaveKeys = new Set(
            (existingLeaves || []).map(l => `${l.employee_id}|${l.from_date}|${l.to_date}`)
        );
        const newLeavesToInsert = leaveRecords.filter(
            l => !existingLeaveKeys.has(`${l.employee_id}|${l.from_date}|${l.to_date}`)
        );

        if (newLeavesToInsert.length > 0) {
            const { error: leaveInsertErr } = await supabase
                .from('leaves')
                .insert(newLeavesToInsert);
            if (leaveInsertErr) throw leaveInsertErr;
            console.log(`   Inserted ${newLeavesToInsert.length} leave requests.`);
        } else {
            console.log('   Leave requests already seeded (skipped duplicates).');
        }

        // Determine employees on approved leave today
        const approvedTodayIds = new Set(
            leaveRecords
                .filter(l => l.status === 'Approved' && l.from_date <= todayStr && l.to_date >= todayStr)
                .map(l => String(l.employee_id))
        );

        // Upsert today's attendance for all active employees
        console.log(`4. Seeding today's attendance (${todayStr}) for ${combinedEmployees.length} employees...`);
        const attendanceRecords = generateTodayAttendance(combinedEmployees, todayStr, approvedTodayIds);

        // Batch in chunks of 50 to stay well within payload limits
        for (let i = 0; i < attendanceRecords.length; i += 50) {
            const chunk = attendanceRecords.slice(i, i + 50);
            const { error: attErr } = await supabase
                .from('attendance_logs')
                .upsert(chunk, { onConflict: 'employee_id,attendance_date' });
            if (attErr) throw attErr;
        }

        const counts = attendanceRecords.reduce((acc, r) => {
            acc[r.status] = (acc[r.status] || 0) + 1;
            return acc;
        }, {});
        console.log(`   Today's attendance upserted (${attendanceRecords.length} records):`, counts);
        console.log('Done! Database seeded successfully.');
    } catch (err) {
        console.error('Seed failed:', err);
        process.exit(1);
    }
}

main();

