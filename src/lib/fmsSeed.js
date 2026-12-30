// Realistic Financial Management System (FMS) Seed Data Generator
// Aligned with existing multi-store retail & corporate entities from HRMS.

export function seedFMS() {
  const accounts = [
    { id: 'acc-1001', code: '1001', name: 'HDFC Main Operating Account', type: 'Asset', subType: 'Cash & Bank', balance: 4825000, status: 'Active' },
    { id: 'acc-1002', code: '1002', name: 'ICICI Store Collections', type: 'Asset', subType: 'Cash & Bank', balance: 1940000, status: 'Active' },
    { id: 'acc-1003', code: '1003', name: 'Petty Cash — Stores', type: 'Asset', subType: 'Cash & Bank', balance: 285000, status: 'Active' },
    { id: 'acc-1101', code: '1101', name: 'Accounts Receivable', type: 'Asset', subType: 'Current Asset', balance: 1685000, status: 'Active' },
    { id: 'acc-1201', code: '1201', name: 'Merchandise Inventory', type: 'Asset', subType: 'Current Asset', balance: 6250000, status: 'Active' },
    { id: 'acc-1301', code: '1301', name: 'Input GST Credit', type: 'Asset', subType: 'Tax Asset', balance: 342000, status: 'Active' },
    { id: 'acc-1501', code: '1501', name: 'Store Fixtures & POS Equipment', type: 'Asset', subType: 'Fixed Asset', balance: 3890000, status: 'Active' },
    { id: 'acc-2001', code: '2001', name: 'Accounts Payable', type: 'Liability', subType: 'Current Liability', balance: 1420000, status: 'Active' },
    { id: 'acc-2101', code: '2101', name: 'Output GST Payable', type: 'Liability', subType: 'Tax Liability', balance: 518000, status: 'Active' },
    { id: 'acc-2102', code: '2102', name: 'TDS Payable', type: 'Liability', subType: 'Tax Liability', balance: 124500, status: 'Active' },
    { id: 'acc-2201', code: '2201', name: 'Accrued Payroll & Benefits', type: 'Liability', subType: 'Current Liability', balance: 1840000, status: 'Active' },
    { id: 'acc-2501', code: '2501', name: 'Term Loan — SBI', type: 'Liability', subType: 'Long-Term Liability', balance: 2600000, status: 'Active' },
    { id: 'acc-3001', code: '3001', name: 'Owner Capital', type: 'Equity', subType: 'Equity', balance: 8500000, status: 'Active' },
    { id: 'acc-3101', code: '3101', name: 'Retained Earnings', type: 'Equity', subType: 'Equity', balance: 739500, status: 'Active' },
    { id: 'acc-4001', code: '4001', name: 'Retail Store Sales', type: 'Revenue', subType: 'Operating Revenue', balance: 12450000, status: 'Active' },
    { id: 'acc-4002', code: '4002', name: 'Wholesale & Corporate Supply', type: 'Revenue', subType: 'Operating Revenue', balance: 3820000, status: 'Active' },
    { id: 'acc-4101', code: '4101', name: 'Interest & Misc Income', type: 'Revenue', subType: 'Other Income', balance: 185000, status: 'Active' },
    { id: 'acc-5001', code: '5001', name: 'Cost of Goods Sold', type: 'Expense', subType: 'Direct Cost', balance: 7850000, status: 'Active' },
    { id: 'acc-5101', code: '5101', name: 'Salaries & Wages (HRMS Sync)', type: 'Expense', subType: 'Operating Expense', balance: 2840000, status: 'Active' },
    { id: 'acc-5201', code: '5201', name: 'Store Rent & Lease', type: 'Expense', subType: 'Operating Expense', balance: 1120000, status: 'Active' },
    { id: 'acc-5301', code: '5301', name: 'Electricity & Utilities', type: 'Expense', subType: 'Operating Expense', balance: 318000, status: 'Active' },
    { id: 'acc-5401', code: '5401', name: 'Logistics & Delivery', type: 'Expense', subType: 'Operating Expense', balance: 465000, status: 'Active' },
    { id: 'acc-5501', code: '5501', name: 'Marketing & Promotions', type: 'Expense', subType: 'Operating Expense', balance: 245000, status: 'Active' },
    { id: 'acc-5601', code: '5601', name: 'Software & POS Subscriptions', type: 'Expense', subType: 'Operating Expense', balance: 142000, status: 'Active' },
  ]

  const customers = [
    { id: 'cust-1', code: 'CUS-001', name: 'Koregaon Grand Hospitality', contact: 'Rohan Desai', email: 'accounts@koregaongrand.in', phone: '9822104451', city: 'Pune', creditLimit: 800000, outstanding: 345000, agingBucket: '0-30', status: 'Active' },
    { id: 'cust-2', code: 'CUS-002', name: 'BlueRidge Banquets Pvt Ltd', contact: 'Meera Joshi', email: 'finance@blueridge.in', phone: '9823019822', city: 'Pune', creditLimit: 600000, outstanding: 412000, agingBucket: '31-60', status: 'Active' },
    { id: 'cust-3', code: 'CUS-003', name: 'Andheri Club & Lounge', contact: 'Karan Malhotra', email: 'billing@andhericlub.com', phone: '9819223344', city: 'Mumbai', creditLimit: 1000000, outstanding: 528000, agingBucket: '61-90', status: 'Active' },
    { id: 'cust-4', code: 'CUS-004', name: 'Hinjewadi Corporate Events', contact: 'Sneha Kulkarni', email: 'ap@hinjewadievents.in', phone: '9765401123', city: 'Pune', creditLimit: 450000, outstanding: 140000, agingBucket: '0-30', status: 'Active' },
    { id: 'cust-5', code: 'CUS-005', name: 'Navi Mumbai Sky Bar', contact: 'Arjun Nair', email: 'accounts@skybarnm.in', phone: '9892110045', city: 'Navi Mumbai', creditLimit: 500000, outstanding: 260000, agingBucket: '90+', status: 'Watchlist' },
    { id: 'cust-6', code: 'CUS-006', name: 'Wagholi Heritage Resort', contact: 'Vikram Pawar', email: 'pay@heritageresort.in', phone: '9922887766', city: 'Pune', creditLimit: 350000, outstanding: 0, agingBucket: '0-30', status: 'Active' },
    { id: 'cust-7', code: 'CUS-007', name: 'Pimpri Trade Association', contact: 'Deepak Chavan', email: 'treasury@pimpritrade.org', phone: '9850123400', city: 'Pune', creditLimit: 300000, outstanding: 92000, agingBucket: '0-30', status: 'Active' },
  ]

  const invoices = [
    { id: 'inv-101', invoiceNo: 'INV-2026-101', customerId: 'cust-1', customerName: 'Koregaon Grand Hospitality', issueDate: '2026-12-02', dueDate: '2026-12-30', amount: 292373, taxAmount: 52627, totalAmount: 345000, status: 'Sent', items: [{ desc: 'Corporate Banquet Beverage Supply', qty: 1, rate: 292373 }] },
    { id: 'inv-102', invoiceNo: 'INV-2026-102', customerId: 'cust-2', customerName: 'BlueRidge Banquets Pvt Ltd', issueDate: '2026-11-12', dueDate: '2026-12-12', amount: 349153, taxAmount: 62847, totalAmount: 412000, status: 'Overdue', items: [{ desc: 'Winter Gala Stock Delivery', qty: 1, rate: 349153 }] },
    { id: 'inv-103', invoiceNo: 'INV-2026-103', customerId: 'cust-3', customerName: 'Andheri Club & Lounge', issueDate: '2026-10-18', dueDate: '2026-11-18', amount: 447458, taxAmount: 80542, totalAmount: 528000, status: 'Overdue', items: [{ desc: 'Quarterly Wholesale Contract', qty: 1, rate: 447458 }] },
    { id: 'inv-104', invoiceNo: 'INV-2026-104', customerId: 'cust-4', customerName: 'Hinjewadi Corporate Events', issueDate: '2026-12-14', dueDate: '2027-01-13', amount: 118644, taxAmount: 21356, totalAmount: 140000, status: 'Sent', items: [{ desc: 'Year-End Tech Summit Supply', qty: 1, rate: 118644 }] },
    { id: 'inv-105', invoiceNo: 'INV-2026-105', customerId: 'cust-6', customerName: 'Wagholi Heritage Resort', issueDate: '2026-12-01', dueDate: '2026-12-15', amount: 211864, taxAmount: 38136, totalAmount: 250000, status: 'Paid', items: [{ desc: 'Monthly Resort Replenishment', qty: 1, rate: 211864 }] },
    { id: 'inv-106', invoiceNo: 'INV-2026-106', customerId: 'cust-1', customerName: 'Koregaon Grand Hospitality', issueDate: '2026-11-05', dueDate: '2026-11-25', amount: 389830, taxAmount: 70170, totalAmount: 460000, status: 'Paid', items: [{ desc: 'November Event Supply', qty: 1, rate: 389830 }] },
    { id: 'inv-107', invoiceNo: 'INV-2026-107', customerId: 'cust-7', customerName: 'Pimpri Trade Association', issueDate: '2026-12-18', dueDate: '2027-01-17', amount: 77966, taxAmount: 14034, totalAmount: 92000, status: 'Sent', items: [{ desc: 'Annual Meet Catering Stock', qty: 1, rate: 77966 }] },
    { id: 'inv-108', invoiceNo: 'INV-2026-108', customerId: 'cust-5', customerName: 'Navi Mumbai Sky Bar', issueDate: '2026-09-20', dueDate: '2026-10-20', amount: 220339, taxAmount: 39661, totalAmount: 260000, status: 'Overdue', items: [{ desc: 'Opening Stock Lot #2', qty: 1, rate: 220339 }] },
    { id: 'inv-109', invoiceNo: 'INV-2026-109', customerId: 'cust-4', customerName: 'Hinjewadi Corporate Events', issueDate: '2026-12-26', dueDate: '2027-01-25', amount: 152542, taxAmount: 27458, totalAmount: 180000, status: 'Draft', items: [{ desc: 'New Year Eve Package', qty: 1, rate: 152542 }] },
    { id: 'inv-110', invoiceNo: 'INV-2026-110', customerId: 'cust-2', customerName: 'BlueRidge Banquets Pvt Ltd', issueDate: '2026-11-28', dueDate: '2026-12-10', amount: 271186, taxAmount: 48814, totalAmount: 320000, status: 'Paid', items: [{ desc: 'Wedding Season Supply', qty: 1, rate: 271186 }] },
  ]

  const vendors = [
    { id: 'vnd-1', code: 'VND-001', name: 'Maharashtra Beverages Dist.', category: 'Inventory', contact: 'Prakash Rao', email: 'sales@mahabev.in', phone: '9820112233', gstin: '27AABCM1234F1Z5', payable: 640000, agingBucket: '0-30', status: 'Active' },
    { id: 'vnd-2', code: 'VND-002', name: 'Deccan Spirits Logistics', category: 'Logistics', contact: 'Nitin Kale', email: 'billing@deccanlog.in', phone: '9764332211', gstin: '27BBCCD5678G1Z2', payable: 185000, agingBucket: '31-60', status: 'Active' },
    { id: 'vnd-3', code: 'VND-003', name: 'Metro Retail Properties', category: 'Rent & Lease', contact: 'Suresh Iyer', email: 'leases@metroretail.in', phone: '9811445566', gstin: '27DDEEF9012H1Z8', payable: 320000, agingBucket: '0-30', status: 'Active' },
    { id: 'vnd-4', code: 'VND-004', name: 'MSEDCL Power Utility', category: 'Utilities', contact: 'Billing Desk', email: 'care@msedcl.in', phone: '18002123435', gstin: '27AAACM9876J1Z1', payable: 84000, agingBucket: '0-30', status: 'Active' },
    { id: 'vnd-5', code: 'VND-005', name: 'CloudPOS Technologies', category: 'Software', contact: 'Ananya Verma', email: 'ar@cloudpos.io', phone: '9880112299', gstin: '29AABCC4567K1Z4', payable: 48000, agingBucket: '0-30', status: 'Active' },
    { id: 'vnd-6', code: 'VND-006', name: 'Sahyadri Packaging Co.', category: 'Inventory', contact: 'Mahesh Patil', email: 'orders@sahyadripack.in', phone: '9923001122', gstin: '27GGHHI3456L1Z9', payable: 143000, agingBucket: '61-90', status: 'Active' },
  ]

  const expenses = [
    { id: 'exp-1', expenseNo: 'EXP-2026-041', expenseDate: '2026-12-27', vendorName: 'Maharashtra Beverages Dist.', category: 'Inventory', store: 'WAGHOLI', description: 'December week-4 stock procurement', amount: 420000, taxAmount: 75600, paymentMode: 'Bank Transfer', status: 'Approved' },
    { id: 'exp-2', expenseNo: 'EXP-2026-042', expenseDate: '2026-12-24', vendorName: 'Metro Retail Properties', category: 'Rent & Lease', store: 'KOREGAON PARK', description: 'Monthly store lease — Dec 2026', amount: 185000, taxAmount: 33300, paymentMode: 'Bank Transfer', status: 'Paid' },
    { id: 'exp-3', expenseNo: 'EXP-2026-043', expenseDate: '2026-12-22', vendorName: 'Deccan Spirits Logistics', category: 'Logistics', store: 'ULWE NAVI MUMBAI', description: 'Pune–Navi Mumbai freight charges', amount: 68500, taxAmount: 12330, paymentMode: 'UPI', status: 'Pending' },
    { id: 'exp-4', expenseNo: 'EXP-2026-044', expenseDate: '2026-12-19', vendorName: 'MSEDCL Power Utility', category: 'Utilities', store: 'PIMPRI PUNE', description: 'Electricity & cold storage power', amount: 42800, taxAmount: 0, paymentMode: 'Bank Transfer', status: 'Paid' },
    { id: 'exp-5', expenseNo: 'EXP-2026-045', expenseDate: '2026-12-17', vendorName: 'CloudPOS Technologies', category: 'Software', store: 'Office', description: 'Annual POS license renewal', amount: 48000, taxAmount: 8640, paymentMode: 'Corporate Card', status: 'Approved' },
    { id: 'exp-6', expenseNo: 'EXP-2026-046', expenseDate: '2026-12-15', vendorName: 'Internal Payroll (HRMS)', category: 'Salaries', store: 'Office', description: 'December estimated payroll accrual', amount: 1420000, taxAmount: 0, paymentMode: 'Bank Transfer', status: 'Approved' },
    { id: 'exp-7', expenseNo: 'EXP-2026-047', expenseDate: '2026-12-12', vendorName: 'Pune Digital Media', category: 'Marketing', store: 'MUMBAI', description: 'Year-end festive campaign ads', amount: 75000, taxAmount: 13500, paymentMode: 'Corporate Card', status: 'Pending' },
    { id: 'exp-8', expenseNo: 'EXP-2026-048', expenseDate: '2026-12-09', vendorName: 'Sahyadri Packaging Co.', category: 'Inventory', store: 'VISHAL WINES', description: 'Gift boxes & carry bags lot', amount: 54000, taxAmount: 9720, paymentMode: 'Bank Transfer', status: 'Rejected' },
  ]

  const journalEntries = [
    {
      id: 'je-1', entryNo: 'JE-2026-081', entryDate: '2026-12-28',
      description: 'December retail cash & UPI sales summary', reference: 'POS-DEC-W4', status: 'Posted', createdBy: 'Admin',
      totalDebit: 685000, totalCredit: 685000,
      lines: [
        { accountCode: '1002', accountName: 'ICICI Store Collections', debit: 685000, credit: 0 },
        { accountCode: '4001', accountName: 'Retail Store Sales', debit: 0, credit: 580508 },
        { accountCode: '2101', accountName: 'Output GST Payable', debit: 0, credit: 104492 },
      ]
    },
    {
      id: 'je-2', entryNo: 'JE-2026-082', entryDate: '2026-12-26',
      description: 'Store rent accrual — Koregaon Park & Pimpri', reference: 'LEASE-DEC', status: 'Posted', createdBy: 'Meera S.',
      totalDebit: 320000, totalCredit: 320000,
      lines: [
        { accountCode: '5201', accountName: 'Store Rent & Lease', debit: 320000, credit: 0 },
        { accountCode: '2001', accountName: 'Accounts Payable', debit: 0, credit: 320000 },
      ]
    },
    {
      id: 'je-3', entryNo: 'JE-2026-083', entryDate: '2026-12-24',
      description: 'HRMS Payroll accrual — December 2026 (96 employees)', reference: 'PAY-2026-12', status: 'Posted', createdBy: 'HR Sync',
      totalDebit: 1420000, totalCredit: 1420000,
      lines: [
        { accountCode: '5101', accountName: 'Salaries & Wages (HRMS Sync)', debit: 1420000, credit: 0 },
        { accountCode: '2201', accountName: 'Accrued Payroll & Benefits', debit: 0, credit: 1295500 },
        { accountCode: '2102', accountName: 'TDS Payable', debit: 0, credit: 124500 },
      ]
    },
    {
      id: 'je-4', entryNo: 'JE-2026-084', entryDate: '2026-12-21',
      description: 'Vendor payment to Maharashtra Beverages', reference: 'UTR-90281', status: 'Draft', createdBy: 'Admin',
      totalDebit: 420000, totalCredit: 420000,
      lines: [
        { accountCode: '2001', accountName: 'Accounts Payable', debit: 420000, credit: 0 },
        { accountCode: '1001', accountName: 'HDFC Main Operating Account', debit: 0, credit: 420000 },
      ]
    },
    {
      id: 'je-5', entryNo: 'JE-2026-085', entryDate: '2026-12-18',
      description: 'Quarterly depreciation — Store POS & fixtures', reference: 'DEP-Q4', status: 'Posted', createdBy: 'CA Desk',
      totalDebit: 96000, totalCredit: 96000,
      lines: [
        { accountCode: '5601', accountName: 'Software & POS Subscriptions', debit: 96000, credit: 0 },
        { accountCode: '1501', accountName: 'Store Fixtures & POS Equipment', debit: 0, credit: 96000 },
      ]
    },
  ]

  const bankAccounts = [
    { id: 'bnk-1', bankName: 'HDFC Bank', accountName: 'Main Operating Current A/c', accountNo: '50200084921044', ifsc: 'HDFC0000412', type: 'Current', balance: 4825000, currency: 'INR', status: 'Connected', spark: [4120, 4280, 4190, 4510, 4630, 4740, 4825] },
    { id: 'bnk-2', bankName: 'ICICI Bank', accountName: 'Store POS Settlement A/c', accountNo: '003905018824', ifsc: 'ICIC0000039', type: 'Collection', balance: 1940000, currency: 'INR', status: 'Connected', spark: [1520, 1610, 1740, 1690, 1820, 1890, 1940] },
    { id: 'bnk-3', bankName: 'State Bank of India', accountName: 'Payroll & Tax Reserve', accountNo: '301944001287', ifsc: 'SBIN0001234', type: 'Reserve', balance: 1125000, currency: 'INR', status: 'Connected', spark: [1480, 1420, 1360, 1290, 1210, 1170, 1125] },
    { id: 'bnk-4', bankName: 'Cash Vault & Petty Cash', accountName: 'All 10 Retail Stores', accountNo: 'CASH-ALL-01', ifsc: '-', type: 'Cash', balance: 285000, currency: 'INR', status: 'Active', spark: [260, 295, 270, 310, 280, 290, 285] },
  ]

  const transactions = [
    { id: 'txn-1', txnDate: '2026-12-28', bankAccountId: 'bnk-2', description: 'UPI / Card POS Settlement — Wagholi & KP', category: 'Retail Sales', type: 'Credit', amount: 412500, reference: 'SET-2812-A', reconciled: true },
    { id: 'txn-2', txnDate: '2026-12-27', bankAccountId: 'bnk-1', description: 'Payment — Maharashtra Beverages Dist.', category: 'Inventory', type: 'Debit', amount: 420000, reference: 'UTR-883920', reconciled: true },
    { id: 'txn-3', txnDate: '2026-12-26', bankAccountId: 'bnk-1', description: 'NEFT Receipt — Koregaon Grand Hospitality', category: 'Receivables', type: 'Credit', amount: 250000, reference: 'NEFT-44219', reconciled: false },
    { id: 'txn-4', txnDate: '2026-12-24', bankAccountId: 'bnk-1', description: 'Metro Retail Properties — Store Rent', category: 'Rent & Lease', type: 'Debit', amount: 185000, reference: 'ACH-99102', reconciled: true },
    { id: 'txn-5', txnDate: '2026-12-23', bankAccountId: 'bnk-2', description: 'UPI / Card POS Settlement — Ulwe & Mumbai', category: 'Retail Sales', type: 'Credit', amount: 298400, reference: 'SET-2312-B', reconciled: false },
    { id: 'txn-6', txnDate: '2026-12-22', bankAccountId: 'bnk-3', description: 'Advance Tax Installment Q3', category: 'Tax', type: 'Debit', amount: 165000, reference: 'CIN-261222', reconciled: true },
    { id: 'txn-7', txnDate: '2026-12-20', bankAccountId: 'bnk-1', description: 'Deccan Spirits Logistics Freight', category: 'Logistics', type: 'Debit', amount: 68500, reference: 'UPI-77219', reconciled: false },
    { id: 'txn-8', txnDate: '2026-12-19', bankAccountId: 'bnk-1', description: 'MSEDCL Electricity Auto-Debit', category: 'Utilities', type: 'Debit', amount: 42800, reference: 'BBPS-11920', reconciled: true },
    { id: 'txn-9', txnDate: '2026-12-18', bankAccountId: 'bnk-2', description: 'BlueRidge Banquets Invoice INV-2026-110', category: 'Receivables', type: 'Credit', amount: 320000, reference: 'RTGS-55410', reconciled: true },
    { id: 'txn-10', txnDate: '2026-12-15', bankAccountId: 'bnk-1', description: 'Bank Charges & POS MDR Fees', category: 'Bank Fees', type: 'Debit', amount: 14200, reference: 'FEE-1226', reconciled: false },
  ]

  const budgets = [
    { id: 'bgt-1', fiscalYear: 'FY 2026-27', department: 'Retail Operations', category: 'Inventory & COGS', allocated: 8500000, spent: 7850000, period: 'FY 2026-27', status: 'On Track' },
    { id: 'bgt-2', fiscalYear: 'FY 2026-27', department: 'HR & Payroll', category: 'Salaries & Wages', allocated: 3100000, spent: 2840000, period: 'FY 2026-27', status: 'On Track' },
    { id: 'bgt-3', fiscalYear: 'FY 2026-27', department: 'Real Estate', category: 'Store Rent & Lease', allocated: 1200000, spent: 1120000, period: 'FY 2026-27', status: 'Near Limit' },
    { id: 'bgt-4', fiscalYear: 'FY 2026-27', department: 'Supply Chain', category: 'Logistics & Delivery', allocated: 450000, spent: 465000, period: 'FY 2026-27', status: 'Over Budget' },
    { id: 'bgt-5', fiscalYear: 'FY 2026-27', department: 'Facilities', category: 'Electricity & Utilities', allocated: 380000, spent: 318000, period: 'FY 2026-27', status: 'On Track' },
    { id: 'bgt-6', fiscalYear: 'FY 2026-27', department: 'Growth', category: 'Marketing & Promotions', allocated: 300000, spent: 245000, period: 'FY 2026-27', status: 'On Track' },
    { id: 'bgt-7', fiscalYear: 'FY 2026-27', department: 'IT & Systems', category: 'Software & POS', allocated: 180000, spent: 142000, period: 'FY 2026-27', status: 'On Track' },
  ]

  const taxRecords = [
    { id: 'tax-1', taxType: 'GSTR-3B', period: 'Dec 2026', dueDate: '2027-01-20', outputTax: 518000, inputCredit: 342000, netPayable: 176000, status: 'Pending' },
    { id: 'tax-2', taxType: 'GSTR-1', period: 'Dec 2026', dueDate: '2027-01-11', outputTax: 518000, inputCredit: 0, netPayable: 518000, status: 'Pending' },
    { id: 'tax-3', taxType: 'TDS 194C/194J', period: 'Dec 2026', dueDate: '2027-01-07', outputTax: 124500, inputCredit: 0, netPayable: 124500, status: 'Pending' },
    { id: 'tax-4', taxType: 'GSTR-3B', period: 'Nov 2026', dueDate: '2026-12-20', outputTax: 482000, inputCredit: 310000, netPayable: 172000, status: 'Filed' },
    { id: 'tax-5', taxType: 'GSTR-3B', period: 'Oct 2026', dueDate: '2026-11-20', outputTax: 446000, inputCredit: 298000, netPayable: 148000, status: 'Filed' },
    { id: 'tax-6', taxType: 'Advance Tax Q3', period: 'FY 2026-27', dueDate: '2026-12-15', outputTax: 165000, inputCredit: 0, netPayable: 165000, status: 'Filed' },
  ]

  const fmsUsers = [
    { id: 'usr-1', name: 'Admin Controller', email: 'admin@gmail.com', role: 'CFO / Super Admin', department: 'Executive', accessLevel: 'Full Access', status: 'Active', lastActive: 'Just now' },
    { id: 'usr-2', name: 'Meera Kulkarni', email: 'meera.fms@company.com', role: 'Senior Accountant', department: 'Finance', accessLevel: 'Read & Write', status: 'Active', lastActive: '12 mins ago' },
    { id: 'usr-3', name: 'Rohan Deshmukh', email: 'rohan.ap@company.com', role: 'AP/AR Specialist', department: 'Accounts', accessLevel: 'Read & Write', status: 'Active', lastActive: '1 hour ago' },
    { id: 'usr-4', name: 'CA Vivek Joshi', email: 'audit@joshica.in', role: 'External Auditor', department: 'Compliance', accessLevel: 'Read Only', status: 'Active', lastActive: 'Yesterday' },
  ]

  const monthlyCashflow = [
    { label: 'Jul', revenue: 2150000, expense: 1680000, cash: 5820000 },
    { label: 'Aug', revenue: 2340000, expense: 1740000, cash: 6420000 },
    { label: 'Sep', revenue: 2290000, expense: 1810000, cash: 6900000 },
    { label: 'Oct', revenue: 2680000, expense: 1940000, cash: 7640000 },
    { label: 'Nov', revenue: 2950000, expense: 2190000, cash: 7890000 },
    { label: 'Dec', revenue: 3180000, expense: 2280000, cash: 8175000 },
  ]

  return {
    accounts,
    customers,
    invoices,
    vendors,
    expenses,
    journalEntries,
    bankAccounts,
    transactions,
    budgets,
    taxRecords,
    fmsUsers,
    monthlyCashflow,
    settings: {
      companyName: 'Balaji Retail Group Pvt. Ltd.',
      gstin: '27AAACB1234M1Z8',
      fiscalYear: 'FY 2026-27',
      baseCurrency: 'INR',
      accountingMethod: 'Accrual',
      autoSyncPayroll: true,
      seededAt: new Date().toISOString(),
    }
  }
}

