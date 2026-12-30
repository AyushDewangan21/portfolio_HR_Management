// Node CLI script to seed FMS tables in Supabase (run after supabase/fms_schema.sql)
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
            const t = line.trim();
            if (!t || t.startsWith('#')) continue;
            const i = t.indexOf('=');
            if (i > 0) {
                const k = t.slice(0, i).trim();
                const v = t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
                if (!process.env[k]) process.env[k] = v;
            }
        }
    }
}

loadEnv();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://tbhdogxcusrvgdcgihdv.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_7YAp6xTnnp0dt-UEXbvQow_5e3ouQYA';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function seedTable(table, rows) {
    const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
    if (error) {
        if (error.code === '42P01' || /does not exist/i.test(error.message)) {
            console.log(`  [SKIP] ${table} — table not created yet. Run supabase/fms_schema.sql in Supabase SQL editor.`);
        } else {
            console.log(`  [WARN] ${table} — ${error.message}`);
        }
        return false;
    }
    console.log(`  [OK]   ${table} — upserted ${rows.length} rows.`);
    return true;
}

async function main() {
    const { seedFMS } = await import('./src/lib/fmsSeed.js');
    const d = seedFMS();

    console.log('Seeding Financial Management System (FMS) into Supabase...');
    await seedTable('fms_accounts', d.accounts.map(a => ({
        id: a.id, code: a.code, name: a.name, type: a.type, sub_type: a.subType, balance: a.balance, status: a.status
    })));
    await seedTable('fms_customers', d.customers.map(c => ({
        id: c.id, code: c.code, name: c.name, contact: c.contact, email: c.email, phone: c.phone,
        city: c.city, credit_limit: c.creditLimit, outstanding: c.outstanding, aging_bucket: c.agingBucket, status: c.status
    })));
    await seedTable('fms_invoices', d.invoices.map(i => ({
        id: i.id, invoice_no: i.invoiceNo, customer_id: i.customerId, customer_name: i.customerName,
        issue_date: i.issueDate, due_date: i.dueDate, amount: i.amount, tax_amount: i.taxAmount,
        total_amount: i.totalAmount, status: i.status, items: i.items
    })));
    await seedTable('fms_vendors', d.vendors.map(v => ({
        id: v.id, code: v.code, name: v.name, category: v.category, contact: v.contact, email: v.email,
        phone: v.phone, gstin: v.gstin, payable: v.payable, aging_bucket: v.agingBucket, status: v.status
    })));
    await seedTable('fms_expenses', d.expenses.map(e => ({
        id: e.id, expense_no: e.expenseNo, expense_date: e.expenseDate, vendor_name: e.vendorName,
        category: e.category, store: e.store, description: e.description, amount: e.amount,
        tax_amount: e.taxAmount, payment_mode: e.paymentMode, status: e.status
    })));
    await seedTable('fms_journal_entries', d.journalEntries.map(j => ({
        id: j.id, entry_no: j.entryNo, entry_date: j.entryDate, description: j.description,
        reference: j.reference, status: j.status, lines: j.lines,
        total_debit: j.totalDebit, total_credit: j.totalCredit, created_by: j.createdBy
    })));
    await seedTable('fms_bank_accounts', d.bankAccounts.map(b => ({
        id: b.id, bank_name: b.bankName, account_name: b.accountName, account_no: b.accountNo,
        ifsc: b.ifsc, type: b.type, balance: b.balance, currency: b.currency, status: b.status
    })));
    await seedTable('fms_transactions', d.transactions.map(t => ({
        id: t.id, txn_date: t.txnDate, bank_account_id: t.bankAccountId, description: t.description,
        category: t.category, type: t.type, amount: t.amount, reference: t.reference, reconciled: t.reconciled
    })));
    await seedTable('fms_budgets', d.budgets.map(b => ({
        id: b.id, fiscal_year: b.fiscalYear, department: b.department, category: b.category,
        allocated: b.allocated, spent: b.spent, period: b.period, status: b.status
    })));
    await seedTable('fms_tax_records', d.taxRecords.map(t => ({
        id: t.id, tax_type: t.taxType, period: t.period, due_date: t.dueDate,
        output_tax: t.outputTax, input_credit: t.inputCredit, net_payable: t.netPayable, status: t.status
    })));
    await seedTable('fms_users', d.fmsUsers.map(u => ({
        id: u.id, name: u.name, email: u.email, role: u.role, department: u.department,
        access_level: u.accessLevel, status: u.status, last_active: u.lastActive
    })));
    console.log('seedFMS complete.');
}

main();

