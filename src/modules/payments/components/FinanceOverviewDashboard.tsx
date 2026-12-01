import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  ExpenseRecord,
  FinanceCashMovement,
  FinanceIncomeRecord,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinancialTransactionRecord,
  Order,
  Product,
  PurchaseOrder,
  ReturnRefund,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  bookingMatchesCategoryScope,
  DateFilterPreset,
  expenseMatchesCategoryScope,
  getOrderScopedRevenue,
  matchesDatePreset,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Building2,
  Calendar,
  CreditCard,
  Layers,
  ReceiptText,
  RefreshCw,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';

interface FinanceOverviewDashboardProps {
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  returns: ReturnRefund[];
  purchases: PurchaseOrder[];
  settlements: CodSettlement[];
  bankMfsAccounts: BankMfsAccount[];
  beautyBookings?: BeautyBooking[];
  financialTransactions: FinancialTransactionRecord[];
  financeIncomeEntries: FinanceIncomeRecord[];
  financePayables: FinancePayableRecord[];
  financeReceivables: FinanceReceivableRecord[];
  financeCashMovements: FinanceCashMovement[];
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

const DATE_PRESETS: { id: DateFilterPreset; en: string; bn: string }[] = [
  { id: 'today', en: 'Today', bn: 'আজ' },
  { id: 'yesterday', en: 'Yesterday', bn: 'গতকাল' },
  { id: '7d', en: 'Last 7 Days', bn: '৭ দিন' },
  { id: '30d', en: 'Last 30 Days', bn: '৩০ দিন' },
  { id: 'this_month', en: 'This Month', bn: 'চলতি মাস' },
  { id: 'last_month', en: 'Last Month', bn: 'গত মাস' },
  { id: 'this_year', en: 'This Year', bn: 'চলতি বছর' },
  { id: 'all', en: 'All Time', bn: 'সব সময়' },
  { id: 'custom', en: 'Custom', bn: 'কাস্টম' },
];

export const FinanceOverviewDashboard: React.FC<FinanceOverviewDashboardProps> = ({
  orders,
  products,
  expenses,
  returns,
  purchases,
  bankMfsAccounts,
  beautyBookings = [],
  financialTransactions,
  financeIncomeEntries,
  financePayables,
  financeReceivables,
  financeCashMovements,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const scopedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.deletedAt &&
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

  const scopedManualTx = useMemo(
    () =>
      financialTransactions.filter(
        (t) =>
          t.status !== 'Reversed' &&
          (categoryScope === 'All' || t.businessCategory === categoryScope) &&
          matchesDatePreset(t.date, datePreset, customFrom, customTo)
      ),
    [financialTransactions, categoryScope, datePreset, customFrom, customTo]
  );

  const scopedReturns = useMemo(
    () =>
      returns.filter((r) => {
        const linked = orders.find((o) => String(o.id) === String(r.orderId) || o.orderNumber === r.orderId);
        if (linked && !orderMatchesCategoryScope(linked, products, categoryScope)) return false;
        return matchesDatePreset(r.createdAt, datePreset, customFrom, customTo);
      }),
    [returns, orders, products, categoryScope, datePreset, customFrom, customTo]
  );

  const kpis = useMemo(() => {
    const validOrders = scopedOrders.filter(
      (o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status)
    );
    const salesRevenue = validOrders.reduce(
      (sum, o) => sum + getOrderScopedRevenue(o, products, categoryScope),
      0
    );
    const beautyRevenue = scopedBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    const otherIncome = scopedIncome.reduce((s, i) => s + Number(i.amount || 0), 0);
    const totalSalesRevenue = salesRevenue + beautyRevenue;
    const totalIncome = totalSalesRevenue + otherIncome;

    const totalExpenses =
      scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) +
      scopedManualTx
        .filter((t) => t.type === 'Expense' && t.referenceType === 'Manual')
        .reduce((s, t) => s + Number(t.amount || 0), 0);

    const cogsEstimate = validOrders.reduce((sum, o) => {
      return (
        sum +
        (o.items || []).reduce((s2, it) => {
          const prod = products.find((p) => p.id === it.productId || p.name === it.name);
          const cost = Number(prod?.costPrice || Number(it.price || 0) * 0.55);
          return s2 + cost * Number(it.qty || 1);
        }, 0)
      );
    }, 0);

    const grossProfit = totalSalesRevenue - cogsEstimate;
    const netProfit = totalIncome - cogsEstimate - totalExpenses;

    const orderPaymentsReceived = validOrders.reduce((sum, o) => {
      if (o.status === 'Delivered' || o.paymentMethod === 'Paid') {
        return sum + getOrderScopedRevenue(o, products, categoryScope);
      }
      return sum + Math.min(getOrderScopedRevenue(o, products, categoryScope), Number(o.advance || 0));
    }, 0);
    const bookingPaymentsReceived = scopedBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .reduce((s, b) => s + Number(b.paidAmount || 0), 0);
    const manualReceived = scopedManualTx
      .filter((t) => (t.type === 'Sales Payment' || t.type === 'Income') && t.status === 'Completed')
      .reduce((s, t) => s + Number(t.netAmount || 0), 0);

    const totalPaymentsReceived = orderPaymentsReceived + bookingPaymentsReceived + otherIncome + manualReceived;

    const pendingOrderDue = validOrders
      .filter((o) => o.status !== 'Delivered')
      .reduce((sum, o) => sum + Math.max(0, Number(o.due ?? o.total - (o.advance || 0))), 0);
    const pendingBookingDue = scopedBookings
      .filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status))
      .reduce((s, b) => s + Math.max(0, Number(b.remainingAmount || 0)), 0);
    const pendingPayments = pendingOrderDue + pendingBookingDue;

    const totalRefunds =
      scopedReturns
        .filter((r) => r.status === 'Refunded' || r.status === 'Approved')
        .reduce((s, r) => s + Number(r.refundAmount || 0), 0) +
      scopedBookings.reduce((s, b) => s + Number(b.refundAmount || 0), 0);

    const payablesFromRecords = financePayables
      .filter((p) => (categoryScope === 'All' || p.businessCategory === categoryScope) && p.status !== 'Paid')
      .reduce((s, p) => s + Number(p.remainingDue || 0), 0);
    const payablesFromPurchases =
      categoryScope === 'All'
        ? purchases.reduce((s, p) => s + Math.max(0, Number(p.totalCost || 0) - Number(p.paidAmount || 0)), 0)
        : 0;
    const accountsPayable = payablesFromRecords + payablesFromPurchases;

    const receivablesFromRecords = financeReceivables
      .filter((r) => (categoryScope === 'All' || r.businessCategory === categoryScope) && r.status !== 'Paid')
      .reduce((s, r) => s + Number(r.remainingDue || 0), 0);
    const accountsReceivable = receivablesFromRecords + pendingPayments;

    const totalCashBalance = financeCashMovements
      .filter((m) => categoryScope === 'All' || m.businessCategory === categoryScope)
      .reduce((sum, m) => {
        if (m.type === 'Opening Balance' || m.type === 'Cash In' || m.type === 'Bank Withdrawal') {
          return sum + Number(m.amount || 0);
        }
        if (m.type === 'Cash Out' || m.type === 'Bank Deposit') {
          return sum - Number(m.amount || 0);
        }
        return sum;
      }, 0);

    const totalBankBalance = bankMfsAccounts
      .filter((a) => a.status === 'Active')
      .reduce((s, a) => s + Number(a.balance || 0), 0);

    return {
      totalIncome,
      totalExpenses,
      totalSalesRevenue,
      netProfit,
      grossProfit,
      totalPaymentsReceived,
      pendingPayments,
      totalRefunds,
      accountsPayable,
      accountsReceivable,
      totalCashBalance,
      totalBankBalance,
    };
  }, [
    scopedOrders,
    scopedBookings,
    scopedIncome,
    scopedExpenses,
    scopedManualTx,
    scopedReturns,
    financePayables,
    financeReceivables,
    financeCashMovements,
    purchases,
    bankMfsAccounts,
    products,
    categoryScope,
  ]);

  const methodBreakdown = useMemo(() => {
    const map = new Map<string, { method: string; count: number; amount: number }>();
    scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status))
      .forEach((o) => {
        const m = o.paymentMethod || 'Cash on Delivery';
        const cur = map.get(m) || { method: m, count: 0, amount: 0 };
        cur.count += 1;
        cur.amount += getOrderScopedRevenue(o, products, categoryScope);
        map.set(m, cur);
      });
    scopedManualTx
      .filter((t) => t.type !== 'Expense' && t.type !== 'Refund')
      .forEach((t) => {
        const m = t.paymentMethod || 'Cash';
        const cur = map.get(m) || { method: m, count: 0, amount: 0 };
        cur.count += 1;
        cur.amount += Number(t.netAmount || t.amount || 0);
        map.set(m, cur);
      });
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [scopedOrders, scopedManualTx, products, categoryScope]);

  const expenseCategoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    scopedExpenses.forEach((e) => {
      const cat = e.category || 'Operational';
      map.set(cat, (map.get(cat) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [scopedExpenses]);

  const recentFeed = useMemo(() => {
    const items: { id: string; title: string; subtitle: string; amount: number; sign: '+' | '-' | '•'; date: string }[] = [];
    scopedOrders.slice(0, 6).forEach((o) => {
      items.push({
        id: `ord-${o.id}`,
        title: `${o.invoiceNo || o.orderNumber || `#${o.id}`} · ${o.customer}`,
        subtitle: `${o.paymentMethod} · ${o.status}`,
        amount: getOrderScopedRevenue(o, products, categoryScope),
        sign: ['Cancelled', 'Return', 'Returned'].includes(o.status) ? '-' : '+',
        date: o.date,
      });
    });
    scopedExpenses.slice(0, 5).forEach((e) => {
      items.push({
        id: `exp-${e.id}`,
        title: e.note || e.paidTo || e.category,
        subtitle: `Expense · ${e.category}`,
        amount: Number(e.amount || 0),
        sign: '-',
        date: e.date,
      });
    });
    scopedIncome.slice(0, 5).forEach((i) => {
      items.push({
        id: `inc-${i.id}`,
        title: i.title,
        subtitle: `Income · ${i.categoryName}`,
        amount: Number(i.amount || 0),
        sign: '+',
        date: i.date,
      });
    });
    return items.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)).slice(0, 10);
  }, [scopedOrders, scopedExpenses, scopedIncome, products, categoryScope]);

  const maxFlowBar = Math.max(1, kpis.totalIncome, kpis.totalExpenses, Math.abs(kpis.netProfit));

  const kpiCards = [
    { label: isBn ? 'মোট আয়' : 'Total Income', value: kpis.totalIncome, icon: TrendingUp, tone: 'text-emerald-500' },
    { label: isBn ? 'মোট খরচ' : 'Total Expenses', value: kpis.totalExpenses, icon: TrendingDown, tone: 'text-rose-500' },
    { label: isBn ? 'বিক্রয় রাজস্ব' : 'Sales Revenue', value: kpis.totalSalesRevenue, icon: ReceiptText, tone: 'text-sky-500' },
    { label: isBn ? 'নিট মুনাফা' : 'Net Profit', value: kpis.netProfit, icon: Scale, tone: kpis.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500' },
    { label: isBn ? 'গ্রস মুনাফা' : 'Gross Profit', value: kpis.grossProfit, icon: ArrowUpRight, tone: 'text-emerald-500' },
    { label: isBn ? 'প্রাপ্ত পেমেন্ট' : 'Payments Received', value: kpis.totalPaymentsReceived, icon: Wallet, tone: 'text-emerald-500' },
    { label: isBn ? 'বকেয়া পেমেন্ট' : 'Pending Payments', value: kpis.pendingPayments, icon: CreditCard, tone: 'text-amber-500' },
    { label: isBn ? 'মোট রিফান্ড' : 'Total Refunds', value: kpis.totalRefunds, icon: RefreshCw, tone: 'text-rose-500' },
    { label: isBn ? 'প্রদেয় হিসাব (Payables)' : 'Accounts Payable', value: kpis.accountsPayable, icon: ArrowDownRight, tone: 'text-amber-500' },
    { label: isBn ? 'প্রাপ্য হিসাব (Receivables)' : 'Accounts Receivable', value: kpis.accountsReceivable, icon: ArrowUpRight, tone: 'text-sky-500' },
    { label: isBn ? 'ক্যাশ ব্যালেন্স' : 'Cash Balance', value: kpis.totalCashBalance, icon: Banknote, tone: 'text-emerald-500' },
    { label: isBn ? 'ব্যাংক ও এমএফএস ব্যালেন্স' : 'Bank & MFS Balance', value: kpis.totalBankBalance, icon: Building2, tone: 'text-sky-500' },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Quick Navigation */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Overview
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <Wallet className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ফাইন্যান্স ও পেমেন্টস ওভারভিউ' : 'Financial Operations Dashboard'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="px-3 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
            >
              {isBn ? 'লেনদেন লেজার' : 'Transactions'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bank_settlement_accounts')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'ব্যাংক ও এমএফএস' : 'Accounts & Transfer'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('payables')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'প্রদেয় (Payables)' : 'Payables'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('receivables')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'প্রাপ্য ও সিওডি' : 'Receivables & COD'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('financial_reports')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'ফাইন্যান্স রিপোর্টস' : 'Financial Reports'}
            </button>
          </div>
        </div>

        {/* Category Isolation & Date Range Bar */}
        <div className="pt-3 border-t border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[var(--admin-text-muted)] font-semibold mr-1">
              <Layers className="w-3.5 h-3.5 text-[#EC4899]" />
              {isBn ? 'বিভাগ:' : 'Division:'}
            </span>
            {BUSINESS_CATEGORY_SCOPES.map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => setCategoryScope(scope)}
                className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                  categoryScope === scope
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
                }`}
              >
                {scope}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {isBn ? p.bn : p.en}
                </option>
              ))}
            </select>
            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <span>–</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 12 Executive Finance KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--admin-text-muted)]">
                <span>{c.label}</span>
                <Icon className={`w-4 h-4 ${c.tone}`} />
              </div>
              <div className={`text-xl font-bold font-mono tabular-nums mt-1.5 ${c.tone}`}>
                ৳{Math.round(c.value).toLocaleString()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts + Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        {/* Income vs Expense vs Profit Bar Summary */}
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'আয় বনাম ব্যয় ও মুনাফা' : 'Income vs Expense & Profit Flow'}
          </h3>
          {[
            { label: isBn ? 'মোট আয়' : 'Total Income', val: kpis.totalIncome, bar: 'bg-emerald-500' },
            { label: isBn ? 'বিক্রয় রাজস্ব' : 'Sales Revenue', val: kpis.totalSalesRevenue, bar: 'bg-sky-500' },
            { label: isBn ? 'মোট খরচ' : 'Total Expenses', val: kpis.totalExpenses, bar: 'bg-rose-500' },
            { label: isBn ? 'নিট মুনাফা' : 'Net Profit', val: Math.max(0, kpis.netProfit), bar: 'bg-[#EC4899]' },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--admin-text)]">{row.label}</span>
                <span className="font-mono font-bold tabular-nums">৳{Math.round(row.val).toLocaleString()}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                <div
                  className={`h-full rounded-full ${row.bar}`}
                  style={{ width: `${Math.min(100, Math.round((Math.max(0, row.val) / maxFlowBar) * 100))}%` }}
                />
              </div>
            </div>
          ))}

          {expenseCategoryBreakdown.length > 0 && (
            <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
              <div className="text-[11px] font-bold text-[var(--admin-text-muted)] uppercase">
                {isBn ? 'খরচের খাতসমূহ' : 'Expense Category Breakdown'}
              </div>
              {expenseCategoryBreakdown.slice(0, 5).map((item) => (
                <div key={item.category} className="flex items-center justify-between">
                  <span className="truncate text-[var(--admin-text)]">{item.category}</span>
                  <span className="font-mono font-bold text-rose-500 tabular-nums">
                    ৳{item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Method Breakdown */}
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'পেমেন্ট মাধ্যম বিশ্লেষণ' : 'Payment Method Breakdown'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('payment_methods')}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              {isBn ? 'কনফিগার →' : 'Methods →'}
            </button>
          </div>
          {methodBreakdown.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">
              {isBn ? 'নির্বাচিত সময়ে কোনো পেমেন্ট নেই।' : 'No payment entries for selected filters.'}
            </div>
          ) : (
            <div className="space-y-2">
              {methodBreakdown.map((m) => (
                <div
                  key={m.method}
                  className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PaymentBrandIcon provider={m.method} size="sm" />
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)] truncate">{m.method}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{m.count} entries</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-500 tabular-nums">
                    ৳{Math.round(m.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Live Financial Activity */}
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সাম্প্রতিক আর্থিক কার্যক্রম' : 'Recent Financial Activity'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              {isBn ? 'সব দেখুন →' : 'All Ledger →'}
            </button>
          </div>
          {recentFeed.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">
              {isBn ? 'কোনো সাম্প্রতিক লেনদেন নেই।' : 'No live financial activity yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)] max-h-80 overflow-y-auto">
              {recentFeed.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--admin-text)] truncate">{item.title}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {item.subtitle} · {(item.date || '').slice(0, 10)}
                    </div>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums shrink-0 ${
                      item.sign === '+' ? 'text-emerald-500' : item.sign === '-' ? 'text-rose-500' : 'text-[var(--admin-text)]'
                    }`}
                  >
                    {item.sign}৳{Math.round(item.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
