import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  ExpenseRecord,
  FinanceAccountTransfer,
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
  DateFilterPreset,
  expenseMatchesCategoryScope,
  getOrderScopedRevenue,
  matchesDatePreset,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import { isExpenseApproved } from '../utils/financeHelpers';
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
  financeAccountTransfers?: FinanceAccountTransfer[];
  journalEntries?: FinanceJournalEntry[];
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
  financeAccountTransfers = [],
  journalEntries = [],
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

  const scopedExpensesAll = useMemo(
    () =>
      expenses.filter(
        (e) =>
          expenseMatchesCategoryScope(e, categoryScope) &&
          matchesDatePreset(e.date, datePreset, customFrom, customTo)
      ),
    [expenses, categoryScope, datePreset, customFrom, customTo]
  );

  const scopedApprovedExpenses = useMemo(
    () => scopedExpensesAll.filter((e) => isExpenseApproved(e)),
    [scopedExpensesAll]
  );

  const pendingExpenseCount = useMemo(
    () => scopedExpensesAll.filter((e) => e.approvalStatus === 'Pending').length,
    [scopedExpensesAll]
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
      scopedApprovedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) +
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

    const operatingOutflow =
      totalExpenses +
      totalRefunds +
      scopedManualTx
        .filter((t) => t.type === 'Purchase Payment')
        .reduce((s, t) => s + Number(t.amount || 0), 0);

    return {
      totalIncome,
      totalExpenses,
      totalSalesRevenue,
      cogsEstimate,
      netProfit,
      grossProfit,
      totalPaymentsReceived,
      pendingPayments,
      totalRefunds,
      accountsPayable,
      accountsReceivable,
      totalCashBalance,
      totalBankBalance,
      operatingOutflow,
      netCashFlow: totalPaymentsReceived - operatingOutflow,
    };
  }, [
    scopedOrders,
    scopedBookings,
    scopedIncome,
    scopedApprovedExpenses,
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

  // Chart 3: Daily Activity (last 10 active dates in scope)
  const dailyActivitySeries = useMemo(() => {
    const map = new Map<string, { date: string; inflow: number; expense: number }>();
    const bump = (dateRaw: string | undefined, key: 'inflow' | 'expense', val: number) => {
      const d = String(dateRaw || '').slice(0, 10);
      if (!d || d.length < 10) return;
      const cur = map.get(d) || { date: d, inflow: 0, expense: 0 };
      cur[key] += val;
      map.set(d, cur);
    };
    scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status))
      .forEach((o) => bump(o.date, 'inflow', getOrderScopedRevenue(o, products, categoryScope)));
    scopedBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .forEach((b) => bump(b.date || b.createdAt, 'inflow', Number(b.totalAmount || 0)));
    scopedIncome.forEach((i) => bump(i.date, 'inflow', Number(i.amount || 0)));
    scopedApprovedExpenses.forEach((e) => bump(e.date, 'expense', Number(e.amount || 0)));

    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10);
  }, [scopedOrders, scopedBookings, scopedIncome, scopedApprovedExpenses, products, categoryScope]);

  // Chart 4: Monthly Overview (last 6 months across full dataset)
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expense: number; net: number }>();
    const bump = (dateRaw: string | undefined, key: 'income' | 'expense', val: number) => {
      const ym = String(dateRaw || '').slice(0, 7);
      if (!ym || ym.length < 7) return;
      const cur = map.get(ym) || { month: ym, income: 0, expense: 0, net: 0 };
      cur[key] += val;
      cur.net = cur.income - cur.expense;
      map.set(ym, cur);
    };
    orders
      .filter((o) => !o.deletedAt && !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status) && orderMatchesCategoryScope(o, products, categoryScope))
      .forEach((o) => bump(o.date, 'income', getOrderScopedRevenue(o, products, categoryScope)));
    beautyBookings
      .filter((b) => bookingMatchesCategoryScope(b, categoryScope) && b.status !== 'Cancelled' && b.status !== 'Rejected')
      .forEach((b) => bump(b.date || b.createdAt, 'income', Number(b.totalAmount || 0)));
    financeIncomeEntries
      .filter((i) => categoryScope === 'All' || i.businessCategory === categoryScope)
      .forEach((i) => bump(i.date, 'income', Number(i.amount || 0)));
    expenses
      .filter((e) => isExpenseApproved(e) && expenseMatchesCategoryScope(e, categoryScope))
      .forEach((e) => bump(e.date, 'expense', Number(e.amount || 0)));

    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [orders, beautyBookings, financeIncomeEntries, expenses, products, categoryScope]);

  // Chart 6: Payment Method Breakdown (with share %)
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
    scopedBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected' && Number(b.paidAmount || 0) > 0)
      .forEach((b) => {
        const m = b.paymentRecords?.[0]?.method || 'Pay at Parlour';
        const cur = map.get(m) || { method: m, count: 0, amount: 0 };
        cur.count += 1;
        cur.amount += Number(b.paidAmount || 0);
        map.set(m, cur);
      });
    scopedManualTx
      .filter((t) => t.type !== 'Expense' && t.type !== 'Refund' && t.type !== 'Account Transfer')
      .forEach((t) => {
        const m = t.paymentMethod || 'Cash';
        const cur = map.get(m) || { method: m, count: 0, amount: 0 };
        cur.count += 1;
        cur.amount += Number(t.netAmount || t.amount || 0);
        map.set(m, cur);
      });
    const list = Array.from(map.values()).sort((a, b) => b.amount - a.amount);
    const sum = list.reduce((s, x) => s + x.amount, 0) || 1;
    return list.map((x) => ({ ...x, share: Math.round((x.amount / sum) * 100) }));
  }, [scopedOrders, scopedBookings, scopedManualTx, products, categoryScope]);

  // Chart 7: Category-wise Income & Expenses
  const incomeCategoryBreakdown = useMemo(() => {
    const dressSales = scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status))
      .reduce((s, o) => s + getOrderScopedRevenue(o, products, 'Dress'), 0);
    const skinSales = scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status))
      .reduce((s, o) => s + getOrderScopedRevenue(o, products, 'Skincare'), 0);
    const parlourSales = scopedBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const map = new Map<string, number>();
    if ((categoryScope === 'All' || categoryScope === 'Dress') && dressSales > 0) map.set('Dress Sales', dressSales);
    if ((categoryScope === 'All' || categoryScope === 'Skincare') && skinSales > 0) map.set('Skincare Sales', skinSales);
    if ((categoryScope === 'All' || categoryScope === 'Beauty Parlour') && parlourSales > 0) map.set('Beauty Parlour', parlourSales);
    scopedIncome.forEach((i) => {
      const cat = i.categoryName || 'Other Income';
      map.set(cat, (map.get(cat) || 0) + Number(i.amount || 0));
    });
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [scopedOrders, scopedBookings, scopedIncome, products, categoryScope]);

  const expenseCategoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    scopedApprovedExpenses.forEach((e) => {
      const cat = e.category || 'Operational';
      map.set(cat, (map.get(cat) || 0) + Number(e.amount || 0));
    });
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [scopedApprovedExpenses]);

  // 7 Lower Data Tables
  const recentTransactionsTable = useMemo(() => {
    const items: { id: string; code: string; type: string; party: string; amount: number; status: string; date: string }[] = [];
    scopedManualTx.slice(0, 6).forEach((t) =>
      items.push({ id: t.id, code: t.transactionCode, type: t.type, party: t.partyName, amount: t.netAmount, status: t.status, date: t.date })
    );
    scopedOrders.slice(0, 6).forEach((o) =>
      items.push({
        id: `ord-${o.id}`,
        code: o.invoiceNo || o.orderNumber || `#${o.id}`,
        type: 'Sales',
        party: o.customer,
        amount: getOrderScopedRevenue(o, products, categoryScope),
        status: o.status,
        date: (o.date || '').slice(0, 10),
      })
    );
    return items.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)).slice(0, 6);
  }, [scopedManualTx, scopedOrders, products, categoryScope]);

  const recentPaymentsTable = useMemo(() => {
    const rows: { id: string; ref: string; party: string; method: string; amount: number; date: string }[] = [];
    scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Return', 'Returned'].includes(o.status) && (o.status === 'Delivered' || Number(o.advance || 0) > 0))
      .slice(0, 6)
      .forEach((o) => {
        const amt = o.status === 'Delivered' ? getOrderScopedRevenue(o, products, categoryScope) : Number(o.advance || 0);
        rows.push({
          id: `pay-ord-${o.id}`,
          ref: o.invoiceNo || o.orderNumber || `#${o.id}`,
          party: o.customer,
          method: o.paymentMethod,
          amount: amt,
          date: (o.date || '').slice(0, 10),
        });
      });
    scopedBookings
      .filter((b) => Number(b.paidAmount || 0) > 0)
      .slice(0, 4)
      .forEach((b) =>
        rows.push({
          id: `pay-bp-${b.id}`,
          ref: b.bookingNumber,
          party: b.customerName,
          method: b.paymentRecords?.[0]?.method || 'Parlour',
          amount: Number(b.paidAmount || 0),
          date: (b.date || b.createdAt).slice(0, 10),
        })
      );
    return rows.slice(0, 6);
  }, [scopedOrders, scopedBookings, products, categoryScope]);

  const maxFlowBar = Math.max(1, kpis.totalIncome, kpis.totalExpenses, Math.abs(kpis.netProfit));
  const maxDaily = Math.max(1, ...dailyActivitySeries.flatMap((d) => [d.inflow, d.expense]));
  const maxMonthly = Math.max(1, ...monthlySeries.flatMap((m) => [m.income, m.expense]));

  const kpiCards = [
    { label: isBn ? 'মোট আয়' : 'Total Income', value: kpis.totalIncome, icon: TrendingUp, tone: 'text-emerald-500' },
    {
      label: isBn ? 'মোট অনুমোদিত খরচ' : 'Approved Expenses',
      value: kpis.totalExpenses,
      icon: TrendingDown,
      tone: 'text-rose-500',
      sub: pendingExpenseCount > 0 ? `${pendingExpenseCount} pending approval` : undefined,
    },
    { label: isBn ? 'বিক্রয় রাজস্ব' : 'Total Sales Revenue', value: kpis.totalSalesRevenue, icon: ReceiptText, tone: 'text-sky-500' },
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
              <span>{isBn ? 'ফাইন্যান্স ও পেমেন্টস ওভারভিউ' : 'Financial Operations Overview'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="px-3 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold cursor-pointer"
            >
              {isBn ? 'লেনদেন লেজার' : 'Transactions'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bank_settlement_accounts')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'ব্যাংক ও এমএফএস' : 'Cash & Banking'}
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
              {isBn ? 'ফাইন্যান্স রিপোর্টস' : 'Reports'}
            </button>
          </div>
        </div>

        {/* Category Isolation & Date Range Bar */}
        <div className="pt-3 border-t border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[var(--admin-text-muted)] font-semibold mr-1">
              <Layers className="w-3.5 h-3.5 text-[#EC4899]" />
              {isBn ? 'বিভাগ:' : 'Category:'}
            </span>
            {BUSINESS_CATEGORY_SCOPES.map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => setCategoryScope(scope)}
                className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                  categoryScope === scope
                    ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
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
              {c.sub && (
                <div className="text-[10px] text-amber-500 font-semibold mt-0.5">{c.sub}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Charts Row 1: 1) Income vs Expenses, 2) Profit & Loss Waterfall, 5) Cash Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'আয় বনাম ব্যয়' : 'Income vs Expenses'}
          </h3>
          {[
            { label: isBn ? 'মোট আয়' : 'Total Income', val: kpis.totalIncome, bar: 'bg-emerald-500' },
            { label: isBn ? 'বিক্রয় রাজস্ব' : 'Sales Revenue', val: kpis.totalSalesRevenue, bar: 'bg-sky-500' },
            { label: isBn ? 'অনুমোদিত ব্যয়' : 'Approved Expenses', val: kpis.totalExpenses, bar: 'bg-rose-500' },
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
        </div>

        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'লাভ ও ক্ষতি বিশ্লেষণ' : 'Profit & Loss Snapshot'}
          </h3>
          {[
            { label: 'Total Income', val: kpis.totalIncome, tone: 'text-emerald-500' },
            { label: 'Less: Cost of Goods Sold (COGS)', val: -kpis.cogsEstimate, tone: 'text-[var(--admin-text-muted)]' },
            { label: 'Gross Profit', val: kpis.grossProfit, tone: 'text-sky-500', bold: true },
            { label: 'Less: Approved Operating Expenses', val: -kpis.totalExpenses, tone: 'text-rose-500' },
            { label: 'Net Profit / (Loss)', val: kpis.netProfit, tone: kpis.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500', bold: true },
          ].map((r) => (
            <div key={r.label} className={`flex items-center justify-between py-1 border-b border-[var(--admin-border)] last:border-b-0 ${r.bold ? 'font-bold' : ''}`}>
              <span>{r.label}</span>
              <span className={`font-mono tabular-nums ${r.tone}`}>
                {r.val < 0 ? `-৳${Math.abs(Math.round(r.val)).toLocaleString()}` : `৳${Math.round(r.val).toLocaleString()}`}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'নগদ প্রবাহ (Cash Flow)' : 'Cash Flow Summary'}
          </h3>
          {[
            { label: 'Operating Cash Inflow', val: kpis.totalPaymentsReceived, tone: 'text-emerald-500' },
            { label: 'Operating Cash Outflow', val: kpis.operatingOutflow, tone: 'text-rose-500' },
            { label: 'Net Period Cash Flow', val: kpis.netCashFlow, tone: kpis.netCashFlow >= 0 ? 'text-emerald-500' : 'text-rose-500' },
            { label: 'Total Cash + Bank Liquidity', val: kpis.totalCashBalance + kpis.totalBankBalance, tone: 'text-sky-500' },
          ].map((c) => (
            <div key={c.label} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
              <span className="font-semibold">{c.label}</span>
              <span className={`font-mono font-bold tabular-nums ${c.tone}`}>
                {c.val < 0 ? `-৳${Math.abs(Math.round(c.val)).toLocaleString()}` : `৳${Math.round(c.val).toLocaleString()}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row 2: 3) Daily Activity SVG Bar Chart, 4) Monthly Overview SVG Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'দৈনিক আর্থিক কার্যক্রম' : 'Daily Activity (Inflow vs Approved Expense)'}
            </h3>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Inflow</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Expense</span>
            </div>
          </div>
          {dailyActivitySeries.length === 0 ? (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">No daily financial events in selected range.</div>
          ) : (
            <svg viewBox="0 0 520 170" className="w-full h-44">
              {dailyActivitySeries.map((d, i) => {
                const slotW = 500 / dailyActivitySeries.length;
                const xBase = 12 + i * slotW;
                const hIn = Math.max(2, Math.round((d.inflow / maxDaily) * 120));
                const hEx = Math.max(2, Math.round((d.expense / maxDaily) * 120));
                return (
                  <g key={d.date}>
                    <rect x={xBase} y={132 - hIn} width={Math.max(6, slotW * 0.35)} height={hIn} rx="3" fill="#10b981" />
                    <rect x={xBase + Math.max(8, slotW * 0.38)} y={132 - hEx} width={Math.max(6, slotW * 0.35)} height={hEx} rx="3" fill="#f43f5e" />
                    <text x={xBase + slotW * 0.35} y={152} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.65">
                      {d.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'মাসিক ওভারভিউ (৬ মাস)' : 'Monthly Overview (6-Month Trend)'}
            </h3>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#EC4899] inline-block" /> Income</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Expense</span>
            </div>
          </div>
          {monthlySeries.length === 0 ? (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">No monthly history recorded yet.</div>
          ) : (
            <svg viewBox="0 0 520 170" className="w-full h-44">
              {monthlySeries.map((m, i) => {
                const slotW = 500 / monthlySeries.length;
                const xBase = 16 + i * slotW;
                const hInc = Math.max(2, Math.round((m.income / maxMonthly) * 120));
                const hExp = Math.max(2, Math.round((m.expense / maxMonthly) * 120));
                return (
                  <g key={m.month}>
                    <rect x={xBase} y={132 - hInc} width={Math.max(10, slotW * 0.34)} height={hInc} rx="3" fill="#EC4899" />
                    <rect x={xBase + Math.max(12, slotW * 0.38)} y={132 - hExp} width={Math.max(10, slotW * 0.34)} height={hExp} rx="3" fill="#f43f5e" />
                    <text x={xBase + slotW * 0.35} y={152} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                      {m.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Charts Row 3: 6) Payment Method Breakdown & 7) Category-wise Income & Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'পেমেন্ট মাধ্যম বিশ্লেষণ' : 'Payment Method Breakdown'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('payment_verification')}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              {isBn ? 'মেথড ও রিকনসিল →' : 'Methods & Recon →'}
            </button>
          </div>
          {methodBreakdown.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">No payment entries for selected filters.</div>
          ) : (
            <div className="space-y-2.5">
              {methodBreakdown.map((m) => (
                <div key={m.method} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PaymentBrandIcon provider={m.method} size="sm" />
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--admin-text)] truncate">{m.method}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{m.count} entries · {m.share}% share</div>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-emerald-500 tabular-nums">
                      ৳{Math.round(m.amount).toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--admin-surface)] overflow-hidden">
                    <div className="h-full bg-[#EC4899] rounded-full" style={{ width: `${m.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ক্যাটাগরি অনুযায়ী আয় ও ব্যয়' : 'Category-wise Income & Expenses'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('income_entries')}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              Income &amp; Expenses →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase text-emerald-500">Income Sources</div>
              {incomeCategoryBreakdown.length === 0 ? (
                <div className="text-[var(--admin-text-muted)]">No income data</div>
              ) : (
                incomeCategoryBreakdown.slice(0, 6).map((item) => (
                  <div key={item.category} className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                    <span className="truncate pr-2">{item.category}</span>
                    <span className="font-mono font-bold text-emerald-500 tabular-nums">৳{Math.round(item.amount).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase text-rose-500">Expense Categories</div>
              {expenseCategoryBreakdown.length === 0 ? (
                <div className="text-[var(--admin-text-muted)]">No approved expenses</div>
              ) : (
                expenseCategoryBreakdown.slice(0, 6).map((item) => (
                  <div key={item.category} className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                    <span className="truncate pr-2">{item.category}</span>
                    <span className="font-mono font-bold text-rose-500 tabular-nums">৳{Math.round(item.amount).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 7 Lower Live Feed Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* 1. Recent Transactions */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Recent Transactions</h3>
            <button type="button" onClick={() => onNavigate('transactions')} className="text-[11px] font-bold text-[#831843] cursor-pointer">View All →</button>
          </div>
          {recentTransactionsTable.length === 0 ? (
            <div className="py-6 text-center text-[var(--admin-text-muted)]">No transactions in period.</div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {recentTransactionsTable.map((t) => (
                <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-[#831843] truncate">{t.code} · {t.type}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] truncate">{t.party} · {t.date}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold tabular-nums">৳{Math.round(t.amount).toLocaleString()}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{t.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Recent Payments */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Payments Received</h3>
            <button type="button" onClick={() => onNavigate('payment_verification')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Reconcile →</button>
          </div>
          {recentPaymentsTable.length === 0 ? (
            <div className="py-6 text-center text-[var(--admin-text-muted)]">No received payments in period.</div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {recentPaymentsTable.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{p.party}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{p.ref} · {p.method} · {p.date}</div>
                  </div>
                  <span className="font-mono font-bold text-emerald-500 tabular-nums">+৳{Math.round(p.amount).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Refunds */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Refunds</h3>
            <button type="button" onClick={() => onNavigate('refunds')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Manage →</button>
          </div>
          {scopedReturns.length === 0 ? (
            <div className="py-6 text-center text-[var(--admin-text-muted)]">No refunds recorded in period.</div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {scopedReturns.slice(0, 5).map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">RF-{r.id} · {r.customer || `Order #${r.orderId}`}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{r.refundMethod || 'Cash'} · {r.status}</div>
                  </div>
                  <span className="font-mono font-bold text-rose-500 tabular-nums">-৳{Number(r.refundAmount || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Expenses */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Expenses</h3>
            <button type="button" onClick={() => onNavigate('expense_entries')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Manage →</button>
          </div>
          {scopedExpensesAll.length === 0 ? (
            <div className="py-6 text-center text-[var(--admin-text-muted)]">No expenses in period.</div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {scopedExpensesAll.slice(0, 5).map((e) => {
                const st = e.approvalStatus || (e.status === 'Pending' ? 'Pending' : 'Approved');
                return (
                  <div key={e.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{e.note || e.paidTo || e.category}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{e.category} · {e.date} · <span className={st === 'Approved' ? 'text-emerald-500 font-bold' : st === 'Rejected' ? 'text-rose-500 font-bold' : 'text-amber-500 font-bold'}>{st}</span></div>
                    </div>
                    <span className="font-mono font-bold text-rose-500 tabular-nums">-৳{Number(e.amount || 0).toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 5. Income */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Other Income</h3>
            <button type="button" onClick={() => onNavigate('income_entries')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Manage →</button>
          </div>
          {scopedIncome.length === 0 ? (
            <div className="py-6 text-center text-[var(--admin-text-muted)]">No non-order income entries in period.</div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {scopedIncome.slice(0, 5).map((i) => (
                <div key={i.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{i.title}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{i.categoryName} · {i.date}</div>
                  </div>
                  <span className="font-mono font-bold text-emerald-500 tabular-nums">+৳{i.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6. Account Transfers & 7. Journal Entries */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="font-bold text-sm">Account Transfers</h3>
              <button type="button" onClick={() => onNavigate('bank_settlement_accounts')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Accounts →</button>
            </div>
            {financeAccountTransfers.length === 0 ? (
              <div className="text-[var(--admin-text-muted)] py-2">No internal transfers recorded yet.</div>
            ) : (
              <div className="divide-y divide-[var(--admin-border)]">
                {financeAccountTransfers.slice(0, 3).map((tr) => (
                  <div key={tr.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="truncate">{tr.fromAccountName} → {tr.toAccountName}</span>
                    <span className="font-mono font-bold shrink-0">৳{tr.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[var(--admin-border)]">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="font-bold text-sm">Journal Entries</h3>
              <button type="button" onClick={() => onNavigate('journal_entries')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Journals →</button>
            </div>
            {journalEntries.length === 0 ? (
              <div className="text-[var(--admin-text-muted)] py-2">No double-entry journal vouchers yet.</div>
            ) : (
              <div className="divide-y divide-[var(--admin-border)]">
                {journalEntries.slice(0, 3).map((je) => (
                  <div key={je.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="truncate"><strong className="font-mono">{je.entryNumber}</strong> · {je.memo}</span>
                    <span className="font-mono font-bold shrink-0">৳{je.totalDebit.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
