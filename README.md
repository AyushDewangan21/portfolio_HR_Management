<div align="center">

# HRFMS — Human Resource & Financial Management System

**Unified multi-store Workforce Management (HRMS) & Double-Entry Accounting (FMS) platform built with React, Vite, Tailwind CSS, Supabase, and Vercel Cron Jobs.**

[![React](https://img.shields.io/badge/React-19-171717?style=flat-square&logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-171717?style=flat-square&logo=vite)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-10b981?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-10b981?style=flat-square&logo=supabase)](https://supabase.com)
[![Vercel](https://img.shields.io/badge/Vercel-Cron_Enabled-171717?style=flat-square&logo=vercel)](https://vercel.com)

[Overview](#-overview) • [HRMS Modules](#-hrms--human-resource-management-system) • [FMS Modules](#-fms--financial-management-system) • [Architecture](#-architecture) • [Automation & Seeding](#-automation--seeding) • [Quick Start](#-quick-start)

</div>

---

## ✨ Overview

**HRFMS** brings two complete operational suites into one clean, editorial, white-based interface with a **two-tab sidebar switcher (`HRMS` | `FMS`)**:

- **HRMS** manages employees, daily/monthly attendance, leave workflows, payroll calculation, advances, performance, roles, and HR analytics.
- **FMS** delivers full double-entry accounting across **15 dedicated modules** — from Chart of Accounts and balanced Trial Balance to Invoices, Expenses, Reconciliation, Cash Runway, Budgets, and GST Tax Management.
- **Zero-Friction Theme**: Minimal neutral surfaces (`#f8f9fa` / `#ffffff`), hairline dividers, borderless controls, interactive SVG charts, and subtle micro-animations.

---

## 🏗 Architecture

```mermaid
flowchart LR
  User["Browser Client (React 19 + Vite)"] --> Sidebar["Sidebar Switcher (HRMS | FMS)"]
  Sidebar --> HRMS["HRMS Pages (12+ views)"]
  Sidebar --> FMS["FMS Pages (15 modules)"]
  HRMS --> Supabase["Supabase (PostgreSQL)"]
  FMS --> FMSStore["FMS Reactive Store + localStorage"]
  FMSStore -.->|"Optional SQL sync"| Supabase
  Cron["Vercel Cron (00:00 IST / 18:30 UTC)"] -->|GET /api/cron-attendance| Supabase
```

---

## 👥 HRMS — Human Resource Management System

Switch to the **HRMS** tab in the sidebar to jump straight to the HRMS Dashboard and all workforce modules.

<details open>
<summary><b>Click to expand / collapse HRMS Page Guide (12 Pages)</b></summary>

<br />

| # | Page | Route | What It Does |
|---|------|-------|--------------|
| 1 | **Dashboard** | `/` | Two-column live workforce overview with **Present Rate** segmented bars, **On-Time Rate** gradient bar, **Total Present** sparkline & **360° Pie Chart** pop-up (`Present`, `Late`, `Absent`), 14-day attendance trend (line/bar toggle), and searchable daily roster table. Origin-aware modal animations open directly from the clicked card. |
| 2 | **Employees** | `/employees` | Full employee directory with search, shop/store filter, status tabs (`All`, `Active`, `Inactive`, `Left`), **Hide/Show Cards** dashboard toggle, interactive workforce charts, table/card layout switch, slide-over employee detail & edit panels, CSV import/export, and document uploads. |
| 3 | **Notifications** | `/notifications` | Centralized alerts center for employee reminders, attendance exceptions, leave actions, and system updates. |
| 4 | **Leave Management** | `/leave` | Apply, review, approve, and reject employee leave requests (`Casual`, `Sick`, `Earned`, `Paternity`, `Maternity`) with automatic status synchronization against active employee records. |
| 5 | **Daily Attendance** | `/attendance/daily` | Real-time daily attendance sheet with date picker, status tabs, interactive KPI cards, store filter, manual attendance entry modal, punch logs, late minutes, Excel export, and a themed inline **Monthly View** calendar toggle. |
| 6 | **Monthly Attendance** | `/attendance/monthly` | Full month-wide attendance matrix with day-by-day status badges (`P`, `L`, `A`, `H`, `DO`), weekend shading, store filtering, and interactive summary cards. |
| 7 | **Payroll** | `/payroll` | Computes monthly salary sheets from Supabase `employees` and `attendance_logs` (present days, extra days, advances, deductions, bonuses, net salary). Supports **Save to Storage** (upserts into `payroll` table), Excel export, and bank CSV export. |
| 8 | **Admin Advance** | `/admin-advance` | Tracks employee salary advances, disbursements, repayment balances, and settlement history. |
| 9 | **Performance** | `/performance` | Employee appraisal tracking, rating pills, performance bars, and KPI cards highlighting top performers and review progress. |
| 10 | **Reports & Analytics** | `/reports-analytics` | Cross-module HR analytics, attendance summaries, headcount insights, and exportable MIS views. |
| 11 | **Roles & Permissions** | `/roles-permissions` | Configures system user roles, access scopes, and module-level permission matrices. |
| 12 | **Masters (Joining Company)** | `/joining-shop` | Master configuration for legal entities, joining companies, and store/branch assignments used across employee onboarding. |

</details>

> **Also included:** Borderless animated **HRFMS Login / Register Portal** ([Login.jsx](src/pages/Login.jsx)) with sliding tab indicator & quick demo access, and **Public Self-Registration** (`/register`).

---

## 💼 FMS — Financial Management System

Switch to the **FMS** tab in the sidebar to jump straight to the FMS Dashboard and all **15 accounting modules**. Powered by a reactive client store (`src/lib/fmsStore.js`) pre-seeded via `seedFMS()`, with full Supabase SQL schema (`supabase/fms_schema.sql`) and CLI seed script (`seed_fms.cjs`).

<details open>
<summary><b>Click to expand / collapse FMS Page Guide (15 Modules)</b></summary>

<br />

| # | Page | Route | Priority | What It Does |
|---|------|-------|----------|--------------|
| 1 | **Dashboard** | `/fms/dashboard` | Essential | Editorial two-column financial overview matching HRMS: **Profit Margin** segmented bars, **Collection Rate** gradient bar, **Total Revenue** sparkline, 3-series **Revenue / Expense / Net Profit** trend chart (line/bar toggle), Cash Balance bars, Costs by Category, and live **Invoices** ledger panel. |
| 2 | **Chart of Accounts** | `/fms/accounts` | Essential | Hierarchical directory across **Asset**, **Liability**, **Equity**, **Revenue**, and **Expense** classes with an interactive **360° Donut Chart**, proportional segmented bar, class filter tabs, search, and **New Account** modal. |
| 3 | **General Ledger** | `/fms/ledger` | Essential | Double-entry posting history derived from journal entries with a balanced **Debit vs Credit** grouped bar chart, account filter, search, and CSV export. |
| 4 | **Journal Entries** | `/fms/journal` | Essential | Create balanced double-entry journal vouchers (`Dr = Cr`), post drafts to the ledger, and monitor posting volume with a status donut chart. |
| 5 | **Invoices** | `/fms/invoices` | Essential | Issue GST invoices (auto 18% GST calculation), filter by status (`All`, `Paid`, `Sent`, `Overdue`, `Draft`), view a **360° Status Pie Chart**, mark invoices as **Paid**, and export CSV. |
| 6 | **Customers & Receivables** | `/fms/customers` | Essential | Tracks customer credit limits, **AR Aging Schedule** bar chart (`0–30`, `31–60`, `61–90`, `90+` days), top outstanding balances, customer creation, and **Record Receipt** settlement. |
| 7 | **Expenses** | `/fms/expenses` | Essential | Record operating expenses across stores with a **360° Category Donut**, **Spend by Store** bar chart, and one-click **Approve / Reject** workflow. |
| 8 | **Vendors & Payables** | `/fms/vendors` | Essential | Supplier GSTIN directory, **AP Aging Donut**, highest payable ranking bars, add vendor modal, and **Pay Bill** action. |
| 9 | **Banking & Transactions** | `/fms/banking` | Essential | Connected bank & cash accounts with live balance sparklines, **Inflows vs Outflows** grouped bar chart, bank-level transaction filtering, and manual transaction logging. |
| 10 | **Bank Reconciliation** | `/fms/reconciliation` | Essential | Match bank statement feeds against book entries with a **Reconciliation Progress Donut**, per-row **Match / Unmatch** toggle, and **Auto-Match All** button. |
| 11 | **Cash Management** | `/fms/cash` | Essential | Liquidity snapshot, average monthly outflow, **Cash Runway** metric, **90-Day Cash Flow Projection** area chart, and cash distribution bars by account. |
| 12 | **Budgets** | `/fms/budgets` | Important | **Budget vs Actuals** grouped bar chart, department utilization bars, over-budget badges, and inline click-to-edit budget allocations. |
| 13 | **Tax Management** | `/fms/tax` | Important | GST position donut (**Output GST vs Input Tax Credit**), monthly **GSTR-3B** comparison bars, TDS schedule, and **Mark Filed** action. |
| 14 | **Financial Reports** | `/fms/reports` | Essential | Live generated **Profit & Loss**, **Balance Sheet**, and **Trial Balance** (featuring a balanced summary card, `SegmentedBar`, and `Balanced` / `Unbalanced` footer check) with CSV export. |
| 15 | **Users & Settings** | `/fms/settings` | Essential | Legal entity name, GSTIN, fiscal year config, FMS team roles & access levels, and one-click **Re-run `seedFMS`** reset button. |

</details>

> **Double-Entry Balance Check:** In `fmsSeed.js`, opening Retained Earnings (`3101`) is calibrated so the **Trial Balance** reconciles exactly to `₹3,21,97,000` Debit = `₹3,21,97,000` Credit (**Difference: ₹0 — Balanced**).

---

## 📊 Reusable Interactive Charts

All FMS visuals are custom, dependency-free SVG components in [`src/components/fms/FMSCharts.jsx`](src/components/fms/FMSCharts.jsx):

- `TrendLineChart` — Multi-series line/area chart with crosshair & floating hover tooltip
- `VerticalBarChart` — Single or grouped vertical bar chart with hover highlight & click handlers
- `HorizontalBarList` — Ranked horizontal progress bars with smooth grow-x animation
- `PieChart360` — Interactive 360° filled Pie or Donut chart with slice filtering
- `Sparkline` — Compact inline trend curve for KPI & bank cards
- `SegmentedBar` — Multi-segment proportional allocation bar

---

## ⏰ Automation & Seeding

### 1. Automatic Midnight Attendance (Vercel Cron Job)
Configured in [`vercel.json`](vercel.json) and executed by [`api/cron-attendance.js`](api/cron-attendance.js):
- Runs automatically on Vercel Production every day at **`18:30 UTC` (`00:00 IST` midnight)**.
- Fetches all active employees, checks `Approved` leaves covering today, and upserts randomized realistic attendance (`Present`, `Late`, `Half Day`, `Absent`) into Supabase `attendance_logs` so visitors never see empty data.
- Supports optional `CRON_SECRET` Bearer token protection.

### 2. Local CLI Seed Scripts
Run from `HR_Mngmt/`:

| Script | Purpose |
|--------|---------|
| `node seed_70_employees_data.cjs` | Seeds 70 realistic employees (`6001`–`6070`), 20 leave requests, and today's attendance. |
| `node seed_december_2026_attendance.cjs` | Populates December 1–28, 2026 attendance logs across all employees. |
| `node seed_fms.cjs` | Seeds all FMS tables into Supabase (after running [`supabase/fms_schema.sql`](supabase/fms_schema.sql)). |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- A Supabase project (`VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY`)

### 1. Install & Configure
```bash
cd HR_Mngmt
npm install
```

Create `.env` in `HR_Mngmt/`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
# Optional for Vercel Cron auth
CRON_SECRET=your-secret
```

### 2. Run Locally
```bash
npm run dev
```

*(If port `5173` is already in use, run `npm run dev -- --port 5174`.)*

### 3. Build for Production
```bash
npm run build
```

---

## 📁 Project Structure

```text
HR_Mngmt/
├── api/
│   └── cron-attendance.js        # Vercel midnight cron serverless function (IST)
├── supabase/
│   └── fms_schema.sql            # PostgreSQL schema for all FMS tables
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx           # Two-tab HRMS | FMS switcher & navigation
│   │   └── fms/
│   │       └── FMSCharts.jsx     # Interactive SVG chart library
│   ├── lib/
│   │   ├── supabase.js           # Supabase client initialization
│   │   ├── fmsSeed.js            # seedFMS() realistic financial dataset
│   │   └── fmsStore.js           # Reactive FMS store, INR formatter, CSV export
│   ├── pages/
│   │   ├── Dashboard.jsx         # HRMS Dashboard + 360° Total Present pie popup
│   │   ├── Employees.jsx         # Directory, hideable cards, details & edit drawer
│   │   ├── AttendanceDaily.jsx   # Daily sheet + themed Monthly View calendar
│   │   ├── AttendanceMonthly.jsx # Standalone Monthly Attendance matrix
│   │   ├── LeaveManagement.jsx   # Leave workflow & approvals
│   │   ├── Payroll.jsx           # Salary calculations & DB storage sync
│   │   ├── Login.jsx             # Borderless animated HRFMS auth portal
│   │   └── fms/                  # All 15 FMS module pages
│   ├── App.jsx                   # Route definitions for HRMS & FMS
│   └── index.css                 # Theme rules & custom keyframe animations
├── seed_70_employees_data.cjs
├── seed_december_2026_attendance.cjs
├── seed_fms.cjs
└── vercel.json                   # Vercel cron schedule & SPA rewrites
```

---

<div align="center">
  <sub>Built for unified HR & Financial operations • <strong>HRFMS</strong></sub>
</div>
