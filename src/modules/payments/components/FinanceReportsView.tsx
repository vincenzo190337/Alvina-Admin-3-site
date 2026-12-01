import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  ExpenseRecord,
  FinanceAccountRecord,
  FinanceCashMovement,
  FinanceIncomeRecord,
  FinanceJournalEntry,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinancialTransactionRecord,
  Order,
  Product,
  PurchaseOrder,
  ReturnRefund,
} from '../../../types';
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
import {
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Printer,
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
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

type ReportTab =
  | 'summary'
  | 'pnl'
  | 'balance_sheet'
  | 'trial_balance'
  | 'cash_flow'
  | 'pay_rec'
  | 'statement';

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

  const scopedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.deletedAt &&
          !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status) &&
          orderMatchesCategoryScope(o, products, categoryScope) &&
          matchesDatePreset(o.date, datePreset, customFrom, customTo)
      ),
    [orders, products, categoryScope, datePreset, customFrom, customTo]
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

  const scopedExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          expenseMatchesCategoryScope(e, categoryScope) &&
          matchesDatePreset(e.date, datePreset, customFrom, customTo)
      ),
    [expenses, categoryScope, datePreset, customFrom, customTo]
  );

  const scopedIncome = useMemo(
    () =>
      financeIncomeEntries.filter(
        (i) =>
          (categoryScope === 'All' || i.businessCategory === categoryScope) &&
          matchesDatePreset(i.date, datePreset, customFrom, customTo)
      ),
    [financeIncomeEntries, categoryScope, datePreset, customFrom, customTo]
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
    const operatingExpense = scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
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
  }, [scopedOrders, scopedBookings, scopedIncome, scopedExpenses, returns, financeCashMovements, bankMfsAccounts, products, financePayables, financeReceivables, purchases, categoryScope, datePreset, customFrom, customTo]);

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

  const accountStatementRows = useMemo(() => {
    return financialTransactions
      .filter(
        (t) =>
          t.status !== 'Reversed' &&
          (!selectedAccountId || t.accountId === selectedAccountId) &&
          matchesDatePreset(t.date, datePreset, customFrom, customTo)
      )
      .slice(0, 100);
  }, [financialTransactions, selectedAccountId, datePreset, customFrom, customTo]);

  const buildReportExport = (): { headers: string[]; rows: any[][] } => {
    if (tab === 'pnl' || tab === 'summary') {
      return {
        headers: ['Line Item', 'Amount (BDT)'],
        rows: [
          ['Product Sales Revenue', Math.round(metrics.productSales)],
          ['Beauty Parlour Revenue', Math.round(metrics.beautySales)],
          ['Other Operating Income', Math.round(metrics.otherIncome)],
          ['Total Revenue', Math.round(metrics.totalRevenue)],
          ['Cost of Goods Sold (COGS)', Math.round(metrics.cogs)],
          ['Gross Profit', Math.round(metrics.grossProfit)],
          ['Operating Expenses', Math.round(metrics.operatingExpense)],
          ['Refunds Processed', Math.round(metrics.refundsTotal)],
          ['Net Profit / (Loss)', Math.round(metrics.netProfit)],
        ],
      };
    }
    if (tab === 'balance_sheet') {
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
    }
    if (tab === 'trial_balance') {
      return {
        headers: ['Code', 'Account', 'Category', 'Debit', 'Credit'],
        rows: trialBalanceRows.map((r) => [r.code, r.name, r.category, r.debit, r.credit]),
      };
    }
    if (tab === 'statement') {
      return {
        headers: ['Code', 'Date', 'Type', 'Party', 'Method', 'Net Amount'],
        rows: accountStatementRows.map((r) => [r.transactionCode, r.date, r.type, r.partyName, r.paymentMethod, r.netAmount]),
      };
    }
    return {
      headers: ['Metric', 'Amount (BDT)'],
      rows: [
        ['Cash & Bank Liquid Total', Math.round(metrics.cashBalance + metrics.bankTotal)],
        ['Accounts Receivable', Math.round(metrics.receivablesDue)],
        ['Accounts Payable', Math.round(metrics.payablesDue)],
      ],
    };
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Financial Statements
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <FileBarChart2 className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'আর্থিক প্রতিবেদন ও স্টেটমেন্টস' : 'Financial Reports & Statements'}</span>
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
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
          </div>
        </div>

        {/* Report Selector + Division & Date Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--admin-border)] text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['summary', 'Summary'],
                ['pnl', 'Profit & Loss'],
                ['balance_sheet', 'Balance Sheet'],
                ['trial_balance', 'Trial Balance'],
                ['cash_flow', 'Cash Flow'],
                ['pay_rec', 'Payables & Receivables'],
                ['statement', 'Account Statement'],
              ] as [ReportTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
                  tab === id ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select value={categoryScope} onChange={(e) => setCategoryScope(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
            </select>
            <select value={datePreset} onChange={(e) => setDatePreset(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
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
      </div>

      {/* Report Content Panels */}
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
              { label: 'Less: Recorded Operating Expenses', val: -metrics.operatingExpense, bold: false },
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

      {(tab === 'cash_flow' || tab === 'pay_rec') && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Cash + Bank &amp; MFS Liquidity</div>
            <div className="text-2xl font-bold font-mono text-emerald-500 mt-1">৳{Math.round(metrics.cashBalance + metrics.bankTotal).toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Total Accounts Receivable</div>
            <div className="text-2xl font-bold font-mono text-sky-500 mt-1">৳{Math.round(metrics.receivablesDue).toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Total Accounts Payable</div>
            <div className="text-2xl font-bold font-mono text-rose-500 mt-1">৳{Math.round(metrics.payablesDue).toLocaleString()}</div>
          </div>
        </div>
      )}

      {tab === 'statement' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="font-bold">Account Statement</span>
            <select value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <option value="">All Accounts / Transactions</option>
              {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>)}
            </select>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Ref</th><th className="p-3">Type</th><th className="p-3">Party</th><th className="p-3">Method</th><th className="p-3 text-right">Net Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {accountStatementRows.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No statement rows match selected filters.</td></tr>
              ) : (
                accountStatementRows.map((r) => (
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
        </div>
      )}
    </div>
  );
};
