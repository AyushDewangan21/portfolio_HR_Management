-- Financial Management System (FMS) Schema for Supabase / PostgreSQL

create table if not exists public.fms_accounts (
  id text primary key,
  code text not null unique,
  name text not null,
  type text not null check (type in ('Asset', 'Liability', 'Equity', 'Revenue', 'Expense')),
  sub_type text,
  balance numeric(14,2) default 0,
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists public.fms_journal_entries (
  id text primary key,
  entry_no text not null unique,
  entry_date date not null,
  description text not null,
  reference text,
  status text not null default 'Draft' check (status in ('Draft', 'Posted', 'Reversed')),
  lines jsonb not null default '[]'::jsonb,
  total_debit numeric(14,2) default 0,
  total_credit numeric(14,2) default 0,
  created_by text,
  created_at timestamptz default now()
);

create table if not exists public.fms_customers (
  id text primary key,
  code text not null unique,
  name text not null,
  contact text,
  email text,
  phone text,
  city text,
  credit_limit numeric(14,2) default 0,
  outstanding numeric(14,2) default 0,
  aging_bucket text default '0-30',
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists public.fms_invoices (
  id text primary key,
  invoice_no text not null unique,
  customer_id text,
  customer_name text not null,
  issue_date date not null,
  due_date date not null,
  amount numeric(14,2) not null,
  tax_amount numeric(14,2) default 0,
  total_amount numeric(14,2) not null,
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Paid', 'Overdue')),
  items jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.fms_vendors (
  id text primary key,
  code text not null unique,
  name text not null,
  category text,
  contact text,
  email text,
  phone text,
  gstin text,
  payable numeric(14,2) default 0,
  aging_bucket text default '0-30',
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists public.fms_expenses (
  id text primary key,
  expense_no text not null unique,
  expense_date date not null,
  vendor_name text not null,
  category text not null,
  store text,
  description text,
  amount numeric(14,2) not null,
  tax_amount numeric(14,2) default 0,
  payment_mode text default 'Bank Transfer',
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Paid', 'Rejected')),
  created_at timestamptz default now()
);

create table if not exists public.fms_bank_accounts (
  id text primary key,
  bank_name text not null,
  account_name text not null,
  account_no text not null,
  ifsc text,
  type text default 'Current',
  balance numeric(14,2) default 0,
  currency text default 'INR',
  status text default 'Connected',
  created_at timestamptz default now()
);

create table if not exists public.fms_transactions (
  id text primary key,
  txn_date date not null,
  bank_account_id text,
  description text not null,
  category text,
  type text not null check (type in ('Credit', 'Debit')),
  amount numeric(14,2) not null,
  reference text,
  reconciled boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.fms_budgets (
  id text primary key,
  fiscal_year text not null,
  department text not null,
  category text not null,
  allocated numeric(14,2) not null,
  spent numeric(14,2) default 0,
  period text default 'FY 2026-27',
  status text default 'On Track',
  created_at timestamptz default now()
);

create table if not exists public.fms_tax_records (
  id text primary key,
  tax_type text not null,
  period text not null,
  due_date date not null,
  output_tax numeric(14,2) default 0,
  input_credit numeric(14,2) default 0,
  net_payable numeric(14,2) default 0,
  status text not null default 'Pending' check (status in ('Pending', 'Filed', 'Overdue')),
  created_at timestamptz default now()
);

create table if not exists public.fms_users (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null,
  department text,
  access_level text default 'Read & Write',
  status text default 'Active',
  last_active text,
  created_at timestamptz default now()
);

