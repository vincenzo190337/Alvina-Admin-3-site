import React, { useMemo, useState } from 'react';
import {
  AuditLogEntry,
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  ExpenseRecord,
  FinanceAccountRecord,
  FinanceAccountTransfer,
  FinanceBudgetPlan,
  FinanceCashMovement,
  FinanceIncomeRecord,
  FinanceJournalEntry,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinanceReconciliationBatch,
  FinanceTaxRecord,
  FinancialTransactionRecord,
  Order,
  Product,
  PurchaseOrder,
  ReconciliationRecord,
  ReturnRefund,
} from '../../../types';
import { auditService } from '../../../services/audit/auditService';
import {
  bookingMatchesCategoryScope,
  BUSINESS_CATEGORY_SCOPES,
  classifyProductDivision,
  DateFilterPreset,
  expenseMatchesCategoryScope,
  exportRowsToCsv,
  exportRowsToExcel,
  getOrderScopedRevenue,
  matchesDatePreset,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import { isExpenseApproved, maskAccountNumber, printHtmlViaIframe } from '../utils/financeHelpers';
import {
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Printer,
  Search,
} from 'lucide-react';

interface FinanceReportsViewProps {
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  purchases: PurchaseOrder[];
  returns: ReturnRefund[];
  beautyBookings?: BeautyBooking[];
  bankMfsAccounts: BankMfsAccount[];
  chartOfAccounts: FinanceAccountRecord[];
  journalEntries: FinanceJournalEntry[];
  financialTransactions: FinancialTransactionRecord[];
  financeIncomeEntries: FinanceIncomeRecord[];
  financePayables: FinancePayableRecord[];
  financeReceivables: FinanceReceivableRecord[];
  financeCashMovements: FinanceCashMovement[];
  financeAccountTransfers?: FinanceAccountTransfer[];
  financeBudgets?: FinanceBudgetPlan[];
  taxRecords?: FinanceTaxRecord[];
  reconciliations?: ReconciliationRecord[];
  financeReconBatches?: FinanceReconciliationBatch[];
  auditLogs?: AuditLogEntry[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

type ReportTab =
  | 'summary'
  | 'income'
  | 'expense'
  | 'pnl'
  | 'cash_flow'
  | 'balance_sheet'
  | 'trial_balance'
  | 'general_ledger'
  | 'accounts_balance'
  | 'payables'
  | 'receivables'
  | 'refunds'
  | 'tax'
  | 'budget'
  | 'payment_method'
  | 'transactions'
  | 'statement'
  | 'reconciliation'
  | 'activity_log';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'summary', label: 'Financial Summary' },
  { id: 'income', label: 'Income Report' },
  { id: 'expense', label: 'Expense Report' },
  { id: 'pnl', label: 'Profit & Loss' },
  { id: 'cash_flow', label: 'Cash Flow' },
  { id: 'balance_sheet', label: 'Balance Sheet' },
  { id: 'trial_balance', label: 'Trial Balance' },
  { id: 'general_ledger', label: 'General Ledger' },
  { id: 'accounts_balance', label: 'Accounts Balance' },
  { id: 'payables', label: 'Payable Report' },
  { id: 'receivables', label: 'Receivable Report' },
  { id: 'refunds', label: 'Refund Report' },
  { id: 'tax', label: 'Tax Report' },
  { id: 'budget', label: 'Budget vs Actual' },
  { id: 'payment_method', label: 'Method Report' },
  { id: 'transactions', label: 'Transactions Report' },
  { id: 'statement', label: 'Account Statement' },
  { id: 'reconciliation', label: 'Reconciliation' },
  { id: 'activity_log', label: 'Finance Activity Log' },
];

const ACTIVE_TAB_CLS = 'bg-[#831843] border-[#831843] text-white keep-white font-bold';
const INACTIVE_TAB_CLS = 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]';

export const FinanceReportsView: React.FC<FinanceReportsViewProps> = ({
  orders,
  products,
  expenses,
  purchases,
  returns,
  beautyBookings = [],
  bankMfsAccounts,
  chartOfAccounts,
  journalEntries,
  financialTransactions,
  financeIncomeEntries,
  financePayables,
  financeReceivables,
  financeCashMovements,
  financeAccountTransfers = [],
  financeBudgets = [],
  taxRecords = [],
  reconciliations = [],
  financeReconBatches = [],
  auditLogs = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<ReportTab>('summary');
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const scopedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.deletedAt &&
          !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status) &&
          orderMatchesCategoryScope(o, products, categoryScope) &&
          matchesDatePreset(o.date, datePreset, customFrom, customTo) &&
          (methodFilter === 'All' || (o.paymentMethod || '').toLowerCase().includes(methodFilter.toLowerCase()))
      ),
    [orders, products, categoryScope, datePreset, customFrom, customTo, methodFilter]
  );

  const scopedBookings = useMemo(
    () =>
      beautyBookings.filter(
        (b) =>
          bookingMatchesCategoryScope(b, categoryScope) &&
          !['Cancelled', 'Rejected'].includes(b.status) &&
          matchesDatePreset(b.date || b.createdAt, datePreset, customFrom, customTo)
      ),
    [beautyBookings, categoryScope, datePreset, customFrom, customTo]
  );

  // Strict approval gating for Expenses in Final Financial Reports
  const approvedScopedExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          isExpenseApproved(e) &&
          expenseMatchesCategoryScope(e, categoryScope) &&
          matchesDatePreset(e.date, datePreset, customFrom, customTo) &&
          (methodFilter === 'All' || (e.method || '').toLowerCase() === methodFilter.toLowerCase())
      ),
    [expenses, categoryScope, datePreset, customFrom, customTo, methodFilter]
  );

  const pendingExpenseCount = useMemo(
    () => expenses.filter((e) => e.approvalStatus === 'Pending').length,
    [expenses]
  );

  const scopedIncome = useMemo(
    () =>
      financeIncomeEntries.filter(
        (i) =>
          (categoryScope === 'All' || i.businessCategory === categoryScope) &&
          matchesDatePreset(i.date, datePreset, customFrom, customTo) &&
          (methodFilter === 'All' || (i.paymentMethod || '').toLowerCase() === methodFilter.toLowerCase())
      ),
    [financeIncomeEntries, categoryScope, datePreset, customFrom, customTo, methodFilter]
  );

  const metrics = useMemo(() => {
    const productSales = scopedOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, categoryScope), 0);
    const beautySales = scopedBookings.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const otherIncome = scopedIncome.reduce((s, i) => s + Number(i.amount || 0), 0);
    const totalRevenue = productSales + beautySales + otherIncome;
    const cogs = scopedOrders.reduce(
      (s, o) =>
        s +
        (o.items || []).reduce((s2, it) => {
          const p = products.find((x) => x.id === it.productId || x.name === it.name);
          return s2 + Number(p?.costPrice || Number(it.price || 0) * 0.55) * Number(it.qty || 1);
        }, 0),
      0
    );
    const operatingExpense = approvedScopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const refundsTotal = returns
      .filter((r) => (r.status === 'Refunded' || r.status === 'Approved') && matchesDatePreset(r.createdAt, datePreset, customFrom, customTo))
      .reduce((s, r) => s + Number(r.refundAmount || 0), 0);

    const grossProfit = productSales + beautySales - cogs;
    const netProfit = totalRevenue - cogs - operatingExpense - refundsTotal;

    const cashBalance = financeCashMovements.reduce((s, m) => {
      if (m.type === 'Opening Balance' || m.type === 'Cash In' || m.type === 'Bank Withdrawal') return s + Number(m.amount || 0);
      if (m.type === 'Cash Out' || m.type === 'Bank Deposit') return s - Number(m.amount || 0);
      return s;
    }, 0);
    const bankTotal = bankMfsAccounts.filter((a) => a.status === 'Active').reduce((s, a) => s + Number(a.balance || 0), 0);
    const inventoryVal = products
      .filter((p) => categoryScope === 'All' || classifyProductDivision(p) === categoryScope)
      .reduce((s, p) => s + Number(p.costPrice || Number(p.price || 0) * 0.55) * Number(p.stock || 0), 0);
    const payablesDue =
      financePayables.reduce((s, p) => s + Number(p.remainingDue || 0), 0) +
      purchases.reduce((s, p) => s + Math.max(0, Number(p.totalCost || 0) - Number(p.paidAmount || 0)), 0);
    const receivablesDue =
      financeReceivables.reduce((s, r) => s + Number(r.remainingDue || 0), 0) +
      scopedOrders.filter((o) => o.status !== 'Delivered').reduce((s, o) => s + Math.max(0, Number(o.due ?? o.total - (o.advance || 0))), 0);

    return {
      productSales,
      beautySales,
      otherIncome,
      totalRevenue,
      cogs,
      operatingExpense,
      refundsTotal,
      grossProfit,
      netProfit,
      cashBalance,
      bankTotal,
      inventoryVal,
      payablesDue,
      receivablesDue,
    };
  }, [
    scopedOrders,
    scopedBookings,
    scopedIncome,
    approvedScopedExpenses,
    returns,
    financeCashMovements,
    bankMfsAccounts,
    products,
    financePayables,
    financeReceivables,
    purchases,
    categoryScope,
    datePreset,
    customFrom,
    customTo,
  ]);

  const trialBalanceRows = useMemo(() => {
    const map = new Map<string, { code: string; name: string; category: string; debit: number; credit: number }>();
    chartOfAccounts.forEach((a) => {
      map.set(a.id, {
        code: a.code,
        name: a.name,
        category: a.category,
        debit: a.normalBalance === 'Debit' ? Number(a.openingBalance || 0) : 0,
        credit: a.normalBalance === 'Credit' ? Number(a.openingBalance || 0) : 0,
      });
    });
    journalEntries
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        j.lines.forEach((line) => {
          const cur = map.get(line.accountId) || {
            code: line.accountCode,
            name: line.accountName,
            category: 'Ledger',
            debit: 0,
            credit: 0,
          };
          cur.debit += Number(line.debit || 0);
          cur.credit += Number(line.credit || 0);
          map.set(line.accountId, cur);
        });
      });
    return Array.from(map.values());
  }, [chartOfAccounts, journalEntries]);

  const generalLedgerRows = useMemo(() => {
    const rows: { date: string; ref: string; account: string; desc: string; debit: number; credit: number }[] = [];
    journalEntries
      .filter((j) => j.status === 'Posted' && matchesDatePreset(j.date, datePreset, customFrom, customTo))
      .forEach((j) => {
        j.lines.forEach((l) => {
          rows.push({
            date: j.date,
            ref: j.entryNumber,
            account: `${l.accountCode} · ${l.accountName}`,
            desc: l.description || j.memo,
            debit: Number(l.debit || 0),
            credit: Number(l.credit || 0),
          });
        });
      });
    return rows.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }, [journalEntries, datePreset, customFrom, customTo]);

  const paymentMethodRows = useMemo(() => {
    const map = new Map<string, { method: string; count: number; total: number }>();
    scopedOrders.forEach((o) => {
      const m = o.paymentMethod || 'COD';
      const cur = map.get(m) || { method: m, count: 0, total: 0 };
      cur.count += 1;
      cur.total += getOrderScopedRevenue(o, products, categoryScope);
      map.set(m, cur);
    });
    scopedBookings.forEach((b) => {
      const m = b.paymentRecords?.[0]?.method || 'Cash';
      const cur = map.get(m) || { method: m, count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(b.totalAmount || 0);
      map.set(m, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [scopedOrders, scopedBookings, products, categoryScope]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return financialTransactions.filter((t) => {
      if (t.status === 'Reversed') return false;
      if (categoryScope !== 'All' && t.businessCategory !== categoryScope) return false;
      if (selectedAccountId && t.accountId !== selectedAccountId) return false;
      if (methodFilter !== 'All' && t.paymentMethod.toLowerCase() !== methodFilter.toLowerCase()) return false;
      if (!matchesDatePreset(t.date, datePreset, customFrom, customTo)) return false;
      if (q && !`${t.transactionCode} ${t.partyName} ${t.type} ${t.referenceNumber || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [financialTransactions, categoryScope, selectedAccountId, methodFilter, datePreset, customFrom, customTo, searchQuery]);

  const activityLogRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const fromApp = (auditLogs || []).map((a) => ({
      id: `app-${a.id}`,
      timestamp: a.timestamp,
      actor: a.user || 'System',
      role: a.role || 'Admin',
      action: a.action,
      entity: a.entity,
      details: a.details,
      device: [a.device, a.browser].filter(Boolean).join(' · ') || 'Web',
    }));
    const fromSvc = auditService
      .getLogs()
      .filter((l) => ['order', 'system', 'settings'].includes(l.entityType))
      .map((l) => ({
        id: `svc-${l.id}`,
        timestamp: l.timestamp,
        actor: l.changedBy?.userName || 'System',
        role: l.changedBy?.role || 'Staff',
        action: l.action,
        entity: l.entityId || l.entityType,
        details: l.details,
        device: 'ERP Session',
      }));
    return [...fromApp, ...fromSvc]
      .filter((r) => !q || `${r.actor} ${r.action} ${r.entity} ${r.details}`.toLowerCase().includes(q))
      .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  }, [auditLogs, searchQuery]);

  const buildReportExport = (): { headers: string[]; rows: any[][] } => {
    switch (tab) {
      case 'income':
        return {
          headers: ['Source', 'Date', 'Party / Ref', 'Category', 'Amount'],
          rows: [
            ...scopedOrders.map((o) => ['Order Sale', o.date, o.customer, o.source || 'Online', getOrderScopedRevenue(o, products, categoryScope)]),
            ...scopedIncome.map((i) => ['Other Income', i.date, i.sourceParty, i.categoryName, i.amount]),
          ],
        };
      case 'expense':
        return {
          headers: ['Date', 'Title', 'Category', 'Division', 'Paid To', 'Method', 'Amount'],
          rows: approvedScopedExpenses.map((e) => [e.date, e.note || e.category, e.category, e.businessCategory || 'All', e.paidTo, e.method, e.amount]),
        };
      case 'pnl':
      case 'summary':
        return {
          headers: ['Line Item', 'Amount (BDT)'],
          rows: [
            ['Product Sales Revenue', Math.round(metrics.productSales)],
            ['Beauty Parlour Revenue', Math.round(metrics.beautySales)],
            ['Other Operating Income', Math.round(metrics.otherIncome)],
            ['Total Revenue', Math.round(metrics.totalRevenue)],
            ['Cost of Goods Sold (COGS)', Math.round(metrics.cogs)],
            ['Gross Profit', Math.round(metrics.grossProfit)],
            ['Approved Operating Expenses', Math.round(metrics.operatingExpense)],
            ['Refunds Processed', Math.round(metrics.refundsTotal)],
            ['Net Profit / (Loss)', Math.round(metrics.netProfit)],
          ],
        };
      case 'balance_sheet':
        return {
          headers: ['Classification', 'Item', 'Amount (BDT)'],
          rows: [
            ['Asset', 'Cash in Hand', Math.round(metrics.cashBalance)],
            ['Asset', 'Bank & MFS Accounts', Math.round(metrics.bankTotal)],
            ['Asset', 'Accounts Receivable', Math.round(metrics.receivablesDue)],
            ['Asset', 'Inventory Valuation', Math.round(metrics.inventoryVal)],
            ['Liability', 'Accounts Payable', Math.round(metrics.payablesDue)],
            ['Equity', 'Retained Net Profit (Period)', Math.round(metrics.netProfit)],
          ],
        };
      case 'trial_balance':
        return {
          headers: ['Code', 'Account', 'Category', 'Debit', 'Credit'],
          rows: trialBalanceRows.map((r) => [r.code, r.name, r.category, r.debit, r.credit]),
        };
      case 'general_ledger':
        return {
          headers: ['Date', 'Ref', 'Account', 'Description', 'Debit', 'Credit'],
          rows: generalLedgerRows.map((r) => [r.date, r.ref, r.account, r.desc, r.debit, r.credit]),
        };
      case 'accounts_balance':
        return {
          headers: ['Provider', 'Title', 'Masked No', 'Kind', 'Status', 'Balance'],
          rows: bankMfsAccounts.map((a) => [a.provider, a.accountTitle, maskAccountNumber(a.accountNumber), a.kind, a.status, a.balance]),
        };
      case 'payables':
        return {
          headers: ['Bill #', 'Vendor', 'Due Date', 'Total', 'Paid', 'Due', 'Status'],
          rows: financePayables.map((p) => [p.billNumber, p.vendorName, p.dueDate, p.totalAmount, p.paidAmount, p.remainingDue, p.status]),
        };
      case 'receivables':
        return {
          headers: ['Invoice #', 'Party', 'Due Date', 'Total', 'Collected', 'Due', 'Status'],
          rows: financeReceivables.map((r) => [r.invoiceNumber, r.partyName, r.dueDate, r.totalAmount, r.receivedAmount, r.remainingDue, r.status]),
        };
      case 'refunds':
        return {
          headers: ['ID', 'Order #', 'Customer', 'Reason', 'Amount', 'Status'],
          rows: returns.map((r) => [r.id, r.orderId, r.customer, r.reason, r.refundAmount, r.status]),
        };
      case 'tax':
        return {
          headers: ['Period', 'Rule', 'Taxable Sales', 'Collected', 'Input Credit', 'Net Payable', 'Status'],
          rows: taxRecords.map((t) => [t.period, t.ruleName, t.taxableSales, t.taxCollected, t.inputTaxCredit, t.netPayable, t.status]),
        };
      case 'budget':
        return {
          headers: ['Title', 'Period', 'Type', 'Category', 'Allocated', 'Status'],
          rows: financeBudgets.map((b) => [b.title, b.period, b.budgetType, b.category, b.allocatedAmount, b.status]),
        };
      case 'payment_method':
        return {
          headers: ['Payment Method', 'Transactions', 'Total Volume'],
          rows: paymentMethodRows.map((r) => [r.method, r.count, Math.round(r.total)]),
        };
      case 'transactions':
      case 'statement':
        return {
          headers: ['Code', 'Date', 'Type', 'Party', 'Method', 'Net Amount'],
          rows: filteredTransactions.map((r) => [r.transactionCode, r.date, r.type, r.partyName, r.paymentMethod, r.netAmount]),
        };
      case 'reconciliation':
        return {
          headers: ['Date', 'Channel / Scope', 'Reference', 'System', 'Statement', 'Status'],
          rows: reconciliations.map((r) => [r.date, r.channel, r.gatewayRefTrx, r.systemOrderAmount, r.gatewayReceivedAmount, r.status]),
        };
      case 'activity_log':
        return {
          headers: ['Timestamp', 'Actor', 'Role', 'Action', 'Entity', 'Details', 'Device'],
          rows: activityLogRows.map((l) => [l.timestamp, l.actor, l.role, l.action, l.entity, l.details, l.device]),
        };
      default:
        return {
          headers: ['Metric', 'Amount (BDT)'],
          rows: [
            ['Cash & Bank Liquid Total', Math.round(metrics.cashBalance + metrics.bankTotal)],
            ['Accounts Receivable', Math.round(metrics.receivablesDue)],
            ['Accounts Payable', Math.round(metrics.payablesDue)],
          ],
        };
    }
  };

  const handlePrintActiveReport = () => {
    const { headers, rows } = buildReportExport();
    const title = REPORT_TABS.find((t) => t.id === tab)?.label || 'Financial Report';
    printHtmlViaIframe(
      `${title} (${categoryScope})`,
      `<h3>${title} — Division: ${categoryScope}</h3>
      <table>
        <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.slice(0, 200).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Financial Reports &amp; Activity Log
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <FileBarChart2 className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'আর্থিক প্রতিবেদন ও স্টেটমেন্টস' : 'Financial Reports & Statements (19 Views)'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const { headers, rows } = buildReportExport();
                exportRowsToCsv(`alvina-finance-${tab}.csv`, headers, rows);
                onNotify?.('success', 'Report exported to CSV.');
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => {
                const { headers, rows } = buildReportExport();
                exportRowsToExcel(`alvina-finance-${tab}.xlsx`, 'Financial Report', headers, rows);
                onNotify?.('success', 'Report exported to Excel.');
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={handlePrintActiveReport}
              className={`px-3 py-2 rounded-xl border flex items-center gap-1 cursor-pointer ${ACTIVE_TAB_CLS}`}
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
          </div>
        </div>

        {/* 19 Report Buttons */}
        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--admin-border)] text-xs">
          {REPORT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setPage(1);
              }}
              className={`px-2.5 py-1.5 rounded-xl border cursor-pointer ${tab === t.id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Multi-Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)] text-xs">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ref, party, actor..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={categoryScope} onChange={(e) => setCategoryScope(e.target.value as BusinessCategoryScope)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
            </select>
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="All">Method: All</option>
              {['Cash', 'COD', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="">Account: All</option>
              {bankMfsAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.provider} ({maskAccountNumber(a.accountNumber)})</option>
              ))}
            </select>
            <select value={datePreset} onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="this_month">This Month</option>
              <option value="this_year">This Year</option>
              <option value="all">All Time</option>
              <option value="custom">Custom</option>
            </select>
            {datePreset === 'custom' && (
              <>
                <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </>
            )}
          </div>
        </div>

        {pendingExpenseCount > 0 && (
          <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-500 font-semibold">
            Note: {pendingExpenseCount} pending expense(s) are excluded from final financial reports until approved.
          </div>
        )}
      </div>

      {/* REPORT VIEWS */}
      {(tab === 'summary' || tab === 'pnl') && (
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {tab === 'pnl' ? 'Profit & Loss Statement (Income Statement)' : 'Financial Summary'} — {categoryScope}
          </h3>
          <div className="divide-y divide-[var(--admin-border)]">
            {[
              { label: 'Product Sales Revenue', val: metrics.productSales, bold: false },
              { label: 'Beauty Parlour Service Revenue', val: metrics.beautySales, bold: false },
              { label: 'Other Operating Income', val: metrics.otherIncome, bold: false },
              { label: 'Total Operating Revenue', val: metrics.totalRevenue, bold: true },
              { label: 'Less: Estimated Cost of Goods Sold (COGS)', val: -metrics.cogs, bold: false },
              { label: 'Gross Profit', val: metrics.grossProfit, bold: true },
              { label: 'Less: Approved Operating Expenses', val: -metrics.operatingExpense, bold: false },
              { label: 'Less: Approved / Completed Refunds', val: -metrics.refundsTotal, bold: false },
              { label: 'Net Profit / (Loss)', val: metrics.netProfit, bold: true },
            ].map((row) => (
              <div key={row.label} className={`py-2.5 flex justify-between ${row.bold ? 'font-bold text-sm' : ''}`}>
                <span>{row.label}</span>
                <span className={`font-mono tabular-nums ${row.val >= 0 ? (row.bold ? 'text-emerald-500' : '') : 'text-rose-500'}`}>
                  {row.val < 0 ? `-৳${Math.abs(Math.round(row.val)).toLocaleString()}` : `৳${Math.round(row.val).toLocaleString()}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'income' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 border-b border-[var(--admin-border)] flex justify-between font-bold">
            <span>Income Report ({scopedOrders.length} Orders + {scopedIncome.length} Direct Entries)</span>
            <span className="font-mono text-emerald-500">Total: ৳{Math.round(metrics.totalRevenue).toLocaleString()}</span>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Source</th><th className="p-3">Date</th><th className="p-3">Party</th><th className="p-3">Category</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {scopedIncome.map((i) => (
                <tr key={i.id}>
                  <td className="p-3 font-mono text-[#831843] font-bold">{i.incomeCode}</td>
                  <td className="p-3 font-mono">{i.date}</td>
                  <td className="p-3">{i.sourceParty}</td>
                  <td className="p-3">{i.categoryName}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{i.amount.toLocaleString()}</td>
                </tr>
              ))}
              {scopedOrders.slice(0, 40).map((o) => (
                <tr key={`ord-${o.id}`}>
                  <td className="p-3 font-mono font-bold">ORD-{o.id}</td>
                  <td className="p-3 font-mono">{o.date}</td>
                  <td className="p-3">{o.customer}</td>
                  <td className="p-3">{o.source || 'Online'}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{Math.round(getOrderScopedRevenue(o, products, categoryScope)).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'expense' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 border-b border-[var(--admin-border)] flex justify-between font-bold">
            <span>Approved Expense Report ({approvedScopedExpenses.length})</span>
            <span className="font-mono text-rose-500">Total: ৳{Math.round(metrics.operatingExpense).toLocaleString()}</span>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Title</th><th className="p-3">Category</th><th className="p-3">Paid To</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {approvedScopedExpenses.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No approved expenses in selected range.</td></tr>
              ) : (
                approvedScopedExpenses.map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 font-mono">{e.date}</td>
                    <td className="p-3 font-semibold">{e.note || e.category}</td>
                    <td className="p-3">{e.category}</td>
                    <td className="p-3">{e.paidTo}</td>
                    <td className="p-3">{e.method}</td>
                    <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(e.amount).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'balance_sheet' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-2">
            <h3 className="text-sm font-bold">Assets</h3>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Cash in Register</span><span className="font-mono font-bold">৳{Math.round(metrics.cashBalance).toLocaleString()}</span></div>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Bank &amp; MFS Wallets</span><span className="font-mono font-bold">৳{Math.round(metrics.bankTotal).toLocaleString()}</span></div>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Accounts Receivable</span><span className="font-mono font-bold">৳{Math.round(metrics.receivablesDue).toLocaleString()}</span></div>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Inventory Valuation (Cost)</span><span className="font-mono font-bold">৳{Math.round(metrics.inventoryVal).toLocaleString()}</span></div>
            <div className="flex justify-between pt-2 font-bold text-sm"><span>Total Assets</span><span className="font-mono text-emerald-500">৳{Math.round(metrics.cashBalance + metrics.bankTotal + metrics.receivablesDue + metrics.inventoryVal).toLocaleString()}</span></div>
          </div>

          <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-2">
            <h3 className="text-sm font-bold">Liabilities &amp; Equity</h3>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Accounts Payable (Suppliers &amp; Bills)</span><span className="font-mono font-bold text-rose-500">৳{Math.round(metrics.payablesDue).toLocaleString()}</span></div>
            <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]"><span>Retained Period Net Profit</span><span className="font-mono font-bold text-emerald-500">৳{Math.round(metrics.netProfit).toLocaleString()}</span></div>
          </div>
        </div>
      )}

      {tab === 'trial_balance' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Code</th><th className="p-3">Account</th><th className="p-3">Category</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Credit</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {trialBalanceRows.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">No chart of accounts or posted journal entries yet.</td></tr>
              ) : (
                trialBalanceRows.map((r) => (
                  <tr key={r.code}>
                    <td className="p-3 font-mono font-bold">{r.code}</td>
                    <td className="p-3 font-semibold">{r.name}</td>
                    <td className="p-3">{r.category}</td>
                    <td className="p-3 text-right font-mono">৳{r.debit.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">৳{r.credit.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'general_ledger' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Ref</th><th className="p-3">Account</th><th className="p-3">Description</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Credit</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {generalLedgerRows.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No posted journal lines in range.</td></tr>
              ) : (
                generalLedgerRows.map((r, i) => (
                  <tr key={`${r.ref}-${i}`}>
                    <td className="p-3 font-mono">{r.date}</td>
                    <td className="p-3 font-mono font-bold text-[#831843]">{r.ref}</td>
                    <td className="p-3 font-semibold">{r.account}</td>
                    <td className="p-3">{r.desc}</td>
                    <td className="p-3 text-right font-mono text-rose-500">{r.debit > 0 ? `৳${r.debit.toLocaleString()}` : '—'}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">{r.credit > 0 ? `৳${r.credit.toLocaleString()}` : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'accounts_balance' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Provider</th><th className="p-3">Account Title</th><th className="p-3">Account No</th><th className="p-3">Kind</th><th className="p-3">Status</th><th className="p-3 text-right">Balance</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              <tr>
                <td className="p-3 font-bold">Cash Register</td>
                <td className="p-3">Live Physical Cash Drawer</td>
                <td className="p-3 font-mono">CASH-MAIN</td>
                <td className="p-3">Cash</td>
                <td className="p-3">Active</td>
                <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{Math.round(metrics.cashBalance).toLocaleString()}</td>
              </tr>
              {bankMfsAccounts.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-bold">{a.provider}</td>
                  <td className="p-3">{a.accountTitle}</td>
                  <td className="p-3 font-mono">{maskAccountNumber(a.accountNumber)}</td>
                  <td className="p-3">{a.kind}</td>
                  <td className="p-3">{a.status}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{Number(a.balance || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'cash_flow' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Operating Inflows</div>
              <div className="text-2xl font-bold font-mono text-emerald-500 mt-1">৳{Math.round(metrics.totalRevenue).toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Operating Outflows (Expenses + Refunds)</div>
              <div className="text-2xl font-bold font-mono text-rose-500 mt-1">৳{Math.round(metrics.operatingExpense + metrics.refundsTotal).toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Cash + Bank Liquidity (Transfers Excluded: {financeAccountTransfers.length})</div>
              <div className="text-2xl font-bold font-mono text-sky-500 mt-1">৳{Math.round(metrics.cashBalance + metrics.bankTotal).toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'payables' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Bill #</th><th className="p-3">Vendor</th><th className="p-3">Due Date</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Due</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {financePayables.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No payable bills recorded.</td></tr>
              ) : (
                financePayables.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono font-bold text-[#831843]">{p.billNumber}</td>
                    <td className="p-3 font-semibold">{p.vendorName}</td>
                    <td className="p-3 font-mono">{p.dueDate}</td>
                    <td className="p-3 text-right font-mono">৳{p.totalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">৳{p.paidAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-rose-500 font-bold">৳{p.remainingDue.toLocaleString()}</td>
                    <td className="p-3">{p.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'receivables' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Invoice #</th><th className="p-3">Party</th><th className="p-3">Due Date</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Collected</th><th className="p-3 text-right">Due</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {financeReceivables.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No manual receivable invoices recorded.</td></tr>
              ) : (
                financeReceivables.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono font-bold text-[#831843]">{r.invoiceNumber}</td>
                    <td className="p-3 font-semibold">{r.partyName}</td>
                    <td className="p-3 font-mono">{r.dueDate}</td>
                    <td className="p-3 text-right font-mono">৳{r.totalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">৳{r.receivedAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-amber-500 font-bold">৳{r.remainingDue.toLocaleString()}</td>
                    <td className="p-3">{r.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'refunds' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Refund ID</th><th className="p-3">Order #</th><th className="p-3">Customer</th><th className="p-3">Reason</th><th className="p-3 text-right">Amount</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {returns.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No refund records found.</td></tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono font-bold">RET-{r.id}</td>
                    <td className="p-3 font-mono">#{r.orderId}</td>
                    <td className="p-3">{r.customer}</td>
                    <td className="p-3">{r.reason}</td>
                    <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(r.refundAmount || 0).toLocaleString()}</td>
                    <td className="p-3">{r.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'tax' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Period</th><th className="p-3">Rule</th><th className="p-3 text-right">Taxable Sales</th><th className="p-3 text-right">Collected</th><th className="p-3 text-right">Credit</th><th className="p-3 text-right">Net Payable</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {taxRecords.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No tax filing records yet.</td></tr>
              ) : (
                taxRecords.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3 font-mono font-bold">{t.period}</td>
                    <td className="p-3">{t.ruleName}</td>
                    <td className="p-3 text-right font-mono">৳{t.taxableSales.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">৳{t.taxCollected.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">৳{t.inputTaxCredit.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono font-bold text-amber-500">৳{t.netPayable.toLocaleString()}</td>
                    <td className="p-3">{t.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'budget' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Plan Title</th><th className="p-3">Period</th><th className="p-3">Type</th><th className="p-3">Category</th><th className="p-3 text-right">Allocated</th><th className="p-3 text-right">Actual (Approved)</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {financeBudgets.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No budgets configured yet.</td></tr>
              ) : (
                financeBudgets.map((b) => {
                  const actual =
                    b.budgetType === 'Revenue Target'
                      ? metrics.totalRevenue
                      : approvedScopedExpenses
                          .filter((e) => b.category === 'All Operating Expenses' || e.category === b.category)
                          .reduce((s, e) => s + Number(e.amount || 0), 0);
                  return (
                    <tr key={b.id}>
                      <td className="p-3 font-bold">{b.title}</td>
                      <td className="p-3 font-mono">{b.period}</td>
                      <td className="p-3">{b.budgetType}</td>
                      <td className="p-3">{b.category}</td>
                      <td className="p-3 text-right font-mono">৳{b.allocatedAmount.toLocaleString()}</td>
                      <td className="p-3 text-right font-mono font-bold">৳{Math.round(actual).toLocaleString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payment_method' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Payment Method</th><th className="p-3 text-right">Orders / Bookings</th><th className="p-3 text-right">Total Volume</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paymentMethodRows.length === 0 ? (
                <tr><td colSpan={3} className="p-8 text-center text-[var(--admin-text-muted)]">No payment method volume in selected range.</td></tr>
              ) : (
                paymentMethodRows.map((m) => (
                  <tr key={m.method}>
                    <td className="p-3 font-bold">{m.method}</td>
                    <td className="p-3 text-right font-mono">{m.count}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{Math.round(m.total).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {(tab === 'transactions' || tab === 'statement') && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="font-bold">{tab === 'statement' ? 'Account Statement' : 'Transactions Report'} ({filteredTransactions.length})</span>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Ref</th><th className="p-3">Type</th><th className="p-3">Party</th><th className="p-3">Method</th><th className="p-3 text-right">Net Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredTransactions.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No statement rows match selected filters.</td></tr>
              ) : (
                filteredTransactions.slice((page - 1) * pageSize, page * pageSize).map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono">{r.date}</td>
                    <td className="p-3 font-mono font-bold text-[#831843]">{r.transactionCode}</td>
                    <td className="p-3">{r.type}</td>
                    <td className="p-3">{r.partyName}</td>
                    <td className="p-3">{r.paymentMethod}</td>
                    <td className="p-3 text-right font-mono font-bold">৳{r.netAmount.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {filteredTransactions.length > pageSize && (
            <div className="p-3 flex justify-between items-center border-t border-[var(--admin-border)]">
              <span>Page {page} of {Math.ceil(filteredTransactions.length / pageSize)}</span>
              <div className="flex gap-1.5">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-2.5 py-1 rounded border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer">Prev</button>
                <button type="button" disabled={page * pageSize >= filteredTransactions.length} onClick={() => setPage((p) => p + 1)} className="px-2.5 py-1 rounded border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'reconciliation' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 border-b border-[var(--admin-border)] font-bold">
            Reconciliation Report ({reconciliations.length} records · {financeReconBatches.length} statement batches)
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Channel</th><th className="p-3">Trx Ref</th><th className="p-3 text-right">System</th><th className="p-3 text-right">Statement</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {reconciliations.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No reconciliation entries recorded.</td></tr>
              ) : (
                reconciliations.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono">{r.date}</td>
                    <td className="p-3">{r.channel}</td>
                    <td className="p-3 font-mono">{r.gatewayRefTrx}</td>
                    <td className="p-3 text-right font-mono">৳{r.systemOrderAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">৳{r.gatewayReceivedAmount.toLocaleString()}</td>
                    <td className="p-3">{r.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'activity_log' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 border-b border-[var(--admin-border)] flex justify-between items-center">
            <span className="font-bold">Finance Activity Log (Read-Only Audit Feed · {activityLogRows.length})</span>
            <span className="text-[10px] text-[var(--admin-text-muted)]">Immutable event log</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Date &amp; Time</th>
                  <th className="p-3">Actor &amp; Role</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Entity / Ref</th>
                  <th className="p-3">Details</th>
                  <th className="p-3">Device / Browser</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {activityLogRows.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No finance activity logged yet.</td></tr>
                ) : (
                  activityLogRows.slice((page - 1) * pageSize, page * pageSize).map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 font-mono whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                      <td className="p-3 font-semibold">{l.actor} <span className="text-[10px] text-[var(--admin-text-muted)]">({l.role})</span></td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] font-bold text-[10px]">{l.action}</span></td>
                      <td className="p-3 font-mono text-[#831843]">{l.entity}</td>
                      <td className="p-3">{l.details}</td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{l.device}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
