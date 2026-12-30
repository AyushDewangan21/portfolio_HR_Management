import { createClient } from '@supabase/supabase-js'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000)
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(ist.getUTCDate())}`
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function buildAttendanceRecord(emp, todayStr, isOnApprovedLeave) {
  if (isOnApprovedLeave) {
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
    }
  }

  const roll = Math.random() * 100
  let status = 'Present'
  let inTime = null
  let outTime = null
  let workingHour = '09:00:00'
  let lateMinute = 0

  if (roll < 5) {
    status = 'Absent'
    workingHour = '00:00:00'
  } else if (roll < 9) {
    status = 'Half Day'
    const inMin = pad2(randomInt(10, 35))
    inTime = `${todayStr}T09:${inMin}:00`
    outTime = `${todayStr}T13:45:00`
    workingHour = '04:30:00'
  } else if (roll < 19) {
    status = 'Late'
    lateMinute = randomInt(15, 50)
    const hour = 10 + Math.floor(lateMinute / 60)
    const mins = lateMinute % 60
    inTime = `${todayStr}T${pad2(hour)}:${pad2(mins)}:00`
    outTime = `${todayStr}T18:${pad2(randomInt(30, 55))}:00`
    workingHour = '08:15:00'
  } else {
    status = 'Present'
    const inMin = pad2(randomInt(5, 42))
    const outMin = pad2(randomInt(20, 55))
    inTime = `${todayStr}T09:${inMin}:00`
    outTime = `${todayStr}T18:${outMin}:00`
    workingHour = '09:10:00'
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
  }
}

export default async function handler(req, res) {
  // Optional bearer auth when CRON_SECRET is configured in Vercel
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ success: false, error: 'Unauthorized' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      success: false,
      error: 'Missing Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY).'
    })
  }

  const supabase = createClient(supabaseUrl, supabaseKey)
  const todayStr = getTodayIST()

  try {
    // 1. Fetch active employees
    const { data: employees, error: empError } = await supabase
      .from('employees')
      .select('employee_id, name_as_per_aadhar, designation, joining_place, status')

    if (empError) throw empError

    const activeEmployees = (employees || []).filter(
      (emp) => !emp.status || emp.status.toLowerCase() === 'active'
    )

    if (activeEmployees.length === 0) {
      return res.status(200).json({
        success: true,
        date: todayStr,
        total: 0,
        message: 'No active employees found.'
      })
    }

    // 2. Respect approved leaves covering today
    const { data: approvedLeaves } = await supabase
      .from('leaves')
      .select('employee_id')
      .eq('status', 'Approved')
      .lte('from_date', todayStr)
      .gte('to_date', todayStr)

    const onLeaveIds = new Set((approvedLeaves || []).map((l) => String(l.employee_id)))

    // 3. Build randomized attendance records
    const records = activeEmployees.map((emp) =>
      buildAttendanceRecord(emp, todayStr, onLeaveIds.has(String(emp.employee_id)))
    )

    // 4. Upsert in chunks of 50
    for (let i = 0; i < records.length; i += 50) {
      const chunk = records.slice(i, i + 50)
      const { error: upsertError } = await supabase
        .from('attendance_logs')
        .upsert(chunk, { onConflict: 'employee_id,attendance_date' })

      if (upsertError) throw upsertError
    }

    const counts = records.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1
      return acc
    }, {})

    return res.status(200).json({
      success: true,
      date: todayStr,
      total: records.length,
      counts
    })
  } catch (err) {
    console.error('[cron-attendance] Error:', err)
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to seed daily attendance'
    })
  }
}

