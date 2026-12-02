import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  CodSettlement,
  ExpenseRecord,
  FinanceIncomeRecord,
  FinancialTransactionRecord,
  Order,
  Product,
  ReturnRefund,
} from '../../../types';
import {
  classifyProductDivision,
  expenseMatchesCategoryScope,
  getOrderScopedRevenue,
  normalizeDateOnly,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  buildTrendBuckets,
  formatMoney,
  formatPct,
  getOrderItemsCogs,
  IsolatedDivision,
  matchesReportDate,
  ReportDateRange,
  ReportExportPayload,
} from '../utils/reportHelpers';
import {
  KpiCardItem,
  ReportBarChart,
  ReportDataTable,
  ReportDonutShareCard,
  ReportKpiGrid,
  ReportSubPageTabs,
} from './ReportPrimitives';
import { Scale, Wallet } from 'lucide-react';

export type FinanceSubPage = 'pnl_report' | 'financial_report';

interface FinanceReportProps {
  initialSubPage?: FinanceSubPage;
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  returns: ReturnRefund[];
  settlements: CodSettlement[];
  financialTransactions: FinancialTransactionRecord[];
  financeIncomeEntries: FinanceIncomeRecord[];
  beautyBookings: BeautyBooking[];
  division: IsolatedDivision;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  canViewProfit: boolean;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const FinanceReport: React.FC<FinanceReportProps> = ({
  initialSubPage = 'pnl_report',
  orders,
  products,
  expenses,
  returns,
  settlements,
  financialTransactions,
  financeIncomeEntries,
  beautyBookings,
  division,
  dateRange,
  customFrom,
  customTo,
  canViewProfit,
  isBn,
  onExportStateChange,
}) => {
  const [subPage, setSubPage] = useState<FinanceSubPage>(initialSubPage);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const finance = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const windowOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesReportDate(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    const validOrders = windowOrders.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
    const windowBeauty =
      division === 'Beauty Parlour'
        ? beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo))
        : [];
    const validBeauty = windowBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));

    const scopedExpenses = expenses
      .filter((e) => matchesReportDate(e.date, dateRange, customFrom, customTo))
      .filter((e) => expenseMatchesCategoryScope(e, division));

    const scopedIncomeEntries = financeIncomeEntries
      .filter((inc) => matchesReportDate(inc.date, dateRange, customFrom, customTo))
      .filter((inc) => inc.businessCategory === 'All' || inc.businessCategory === division);

    const scopedReturns = returns
      .filter((r) => matchesReportDate(r.createdAt || r.acceptedAt, dateRange, customFrom, customTo))
      .filter((r) => (r.division || 'Dress') === division);

    const retailRev = validOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
    const beautyRev = validBeauty.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const otherIncome = scopedIncomeEntries.reduce((s, i) => s + Number(i.amount || 0), 0);
    const totalRevenue = retailRev + beautyRev;
    const totalIncome = totalRevenue + otherIncome;

    const cogs = validOrders.reduce((s, o) => s + getOrderItemsCogs(o, products, division), 0);
    const grossProfit = totalRevenue - cogs;
    const operatingExpenses = scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = grossProfit - operatingExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // Product-wise profit
    const prodProfitMap = new Map<
      string,
      { sku: string; name: string; category: string; qty: number; revenue: number; cogs: number; profit: number }
    >();
    if (division !== 'Beauty Parlour') {
      validOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          const prod = products.find(
            (p) => Number(p.id) === Number(it.productId) || p.name.toLowerCase() === String(it.name || '').toLowerCase()
          );
          if (classifyProductDivision(prod, it.name) !== division) return;
          const qty = Math.max(1, Number(it.qty || 1));
          const rev = Number(it.price || 0) * qty;
          const cost = Number(it.costPrice || prod?.costPrice || prod?.buyingPrice || Number(it.price || 0) * 0.58) * qty;
          const key = String(it.productId || it.name);
          const cur = prodProfitMap.get(key) || {
            sku: prod?.sku || it.sku || `SKU-${key}`,
            name: it.name,
            category: prod?.category || division,
            qty: 0,
            revenue: 0,
            cogs: 0,
            profit: 0,
          };
          cur.qty += qty;
          cur.revenue += rev;
          cur.cogs += cost;
          cur.profit += rev - cost;
          prodProfitMap.set(key, cur);
        });
      });
    } else {
      validBeauty.forEach((b) => {
        (b.serviceSnapshots || []).forEach((s) => {
          const rev = Number(s.price || 0);
          const key = s.serviceId;
          const cur = prodProfitMap.get(key) || {
            sku: s.serviceId,
            name: s.nameEn,
            category: s.tierLabelEn || 'Beauty Service',
            qty: 0,
            revenue: 0,
            cogs: 0,
            profit: 0,
          };
          cur.qty += 1;
          cur.revenue += rev;
          cur.profit += rev;
          prodProfitMap.set(key, cur);
        });
      });
    }
    const productProfitList = Array.from(prodProfitMap.values()).sort((a, b) => b.revenue - a.revenue);

    // Category-wise P&L within selected division
    const catPnlMap = new Map<string, { category: string; revenue: number; cogs: number; grossProfit: number }>();
    productProfitList.forEach((p) => {
      const cur = catPnlMap.get(p.category) || { category: p.category, revenue: 0, cogs: 0, grossProfit: 0 };
      cur.revenue += p.revenue;
      cur.cogs += p.cogs;
      cur.grossProfit += p.profit;
      catPnlMap.set(p.category, cur);
    });
    const categoryPnlList = Array.from(catPnlMap.values()).sort((a, b) => b.revenue - a.revenue);

    // Financial Report metrics: Received, Pending, Refunds, COD Collection & Settlement, Channels
    const paymentReceived =
      validOrders.reduce((s, o) => {
        if (o.status === 'Delivered') return s + getOrderScopedRevenue(o, products, division);
        return s + Math.min(Number(o.advance || 0), getOrderScopedRevenue(o, products, division));
      }, 0) +
      validBeauty.reduce((s, b) => s + Number(b.paidAmount || 0), 0);

    const paymentPending = Math.max(0, totalRevenue - paymentReceived);
    const totalRefunds = scopedReturns
      .filter((r) => r.status === 'Approved' || r.status === 'Refunded')
      .reduce((s, r) => s + Number(r.refundAmount || 0), 0);

    const scopedSettlements =
      division === 'Beauty Parlour'
        ? []
        : settlements.filter((st) => matchesReportDate(st.settlementDate, dateRange, customFrom, customTo));
    const courierSettled = scopedSettlements.reduce((s, st) => s + Number(st.totalReceived || 0), 0);
    const codCollectedFromOrders =
      division === 'Beauty Parlour'
        ? 0
        : validOrders
            .filter((o) => o.paymentMethod === 'Cash on Delivery' && o.status === 'Delivered')
            .reduce((s, o) => s + Math.max(0, getOrderScopedRevenue(o, products, division) - Number(o.advance || 0)), 0);
    const codCollection = courierSettled > 0 ? courierSettled : codCollectedFromOrders;
    const codPending =
      division === 'Beauty Parlour'
        ? 0
        : validOrders
            .filter((o) => o.paymentMethod === 'Cash on Delivery' && o.status !== 'Delivered')
            .reduce((s, o) => s + Math.max(0, getOrderScopedRevenue(o, products, division) - Number(o.advance || 0)), 0);

    // Bank / Cash / Mobile Banking breakdown from real transactions + orders/expenses
    let cashFlow = 0;
    let bankFlow = 0;
    let mfsFlow = 0;

    const scopedTrx = financialTransactions
      .filter((t) => matchesReportDate(t.date, dateRange, customFrom, customTo))
      .filter((t) => t.businessCategory === 'All' || t.businessCategory === division);

    if (scopedTrx.length > 0) {
      scopedTrx.forEach((t) => {
        const pm = `${t.type} ${t.paymentMethod}`.toLowerCase();
        if (pm.includes('bank') || pm.includes('card')) bankFlow += Number(t.netAmount || t.amount || 0);
        else if (pm.includes('bkash') || pm.includes('nagad') || pm.includes('rocket') || pm.includes('mobile') || pm.includes('upay'))
          mfsFlow += Number(t.netAmount || t.amount || 0);
        else cashFlow += Number(t.netAmount || t.amount || 0);
      });
    } else {
      validOrders.forEach((o) => {
        const amt = getOrderScopedRevenue(o, products, division);
        const pm = String(o.paymentMethod || '').toLowerCase();
        if (pm.includes('bank')) bankFlow += amt;
        else if (pm.includes('bkash') || pm.includes('nagad') || pm.includes('rocket')) mfsFlow += amt;
        else cashFlow += amt;
      });
      validBeauty.forEach((b) => {
        const amt = Number(b.paidAmount || b.totalAmount || 0);
        const pm = String(b.paymentRecords?.[0]?.method || 'Pay at Parlour').toLowerCase();
        if (pm.includes('bank') || pm.includes('card')) bankFlow += amt;
        else if (pm.includes('bkash') || pm.includes('nagad') || pm.includes('rocket')) mfsFlow += amt;
        else cashFlow += amt;
      });
    }

    const txRows: { date: string; code: string; kind: string; party: string; method: string; status: string; amount: string }[] = [];
    scopedTrx.forEach((t) => {
      txRows.push({
        date: normalizeDateOnly(t.date),
        code: t.transactionCode,
        kind: t.type,
        party: t.partyName,
        method: t.paymentMethod,
        status: t.status,
        amount: formatMoney(t.netAmount || t.amount),
      });
    });
    scopedExpenses.forEach((e) => {
      txRows.push({
        date: normalizeDateOnly(e.date),
        code: e.receiptNo || `EXP-${e.id}`,
        kind: `Expense (${e.category})`,
        party: e.paidTo,
        method: e.method,
        status: e.status || 'Paid',
        amount: `-${formatMoney(e.amount)}`,
      });
    });
    scopedIncomeEntries.forEach((inc) => {
      txRows.push({
        date: normalizeDateOnly(inc.date),
        code: inc.incomeCode,
        kind: `Income (${inc.categoryName})`,
        party: inc.sourceParty,
        method: inc.paymentMethod,
        status: 'Completed',
        amount: formatMoney(inc.amount),
      });
    });

    if (txRows.length === 0) {
      validOrders.slice(0, 60).forEach((o) => {
        txRows.push({
          date: normalizeDateOnly(o.date),
          code: `#${o.orderNumber || o.id}`,
          kind: 'Order Revenue',
          party: o.customer,
          method: o.paymentMethod,
          status: o.status,
          amount: formatMoney(getOrderScopedRevenue(o, products, division)),
        });
      });
    }

    const trend = buildTrendBuckets({
      range: dateRange,
      orders: windowOrders,
      beautyBookings: windowBeauty,
      expenses: scopedExpenses,
      products,
      scope: division,
    });

    return {
      totalRevenue,
      totalIncome,
      cogs,
      grossProfit,
      operatingExpenses,
      netProfit,
      profitMargin,
      productProfitList,
      categoryPnlList,
      paymentReceived,
      paymentPending,
      totalRefunds,
      codCollection,
      codPending,
      courierSettled,
      cashFlow,
      bankFlow,
      mfsFlow,
      txRows: txRows.sort((a, b) => b.date.localeCompare(a.date)),
      trend,
    };
  }, [
    orders,
    products,
    expenses,
    returns,
    settlements,
    financialTransactions,
    financeIncomeEntries,
    beautyBookings,
    division,
    dateRange,
    customFrom,
    customTo,
  ]);

  const viewSpec = useMemo(() => {
    if (subPage === 'pnl_report') {
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট রেভিনিউ' : 'Total Revenue', value: formatMoney(finance.totalRevenue), tone: 'sky' },
        {
          label: isBn ? 'পণ্যের ক্রয় ব্যয় (COGS)' : 'COGS',
          value: canViewProfit ? formatMoney(finance.cogs) : isBn ? 'সীমাবদ্ধ' : 'Restricted',
        },
        {
          label: isBn ? 'গ্রস লাভ (Gross Profit)' : 'Gross Profit',
          value: canViewProfit ? formatMoney(finance.grossProfit) : isBn ? 'সীমাবদ্ধ' : 'Restricted',
          tone: 'emerald',
        },
        {
          label: isBn ? 'পরিচালন ব্যয় (OPEX)' : 'Operating Expenses',
          value: formatMoney(finance.operatingExpenses),
          tone: 'amber',
        },
        {
          label: isBn ? 'নিট লাভ (Net Profit)' : 'Net Profit',
          value: canViewProfit ? formatMoney(finance.netProfit) : isBn ? 'সীমাবদ্ধ' : 'Restricted',
          sublabel: canViewProfit ? `${isBn ? 'মার্জিন:' : 'Margin:'} ${formatPct(finance.profitMargin)}` : undefined,
          tone: finance.netProfit >= 0 ? 'emerald' : 'rose',
        },
      ];
      const columns = [
        { key: 'sku', label: 'SKU / ID' },
        { key: 'name', label: isBn ? 'পণ্য / সার্ভিস' : 'Product / Service' },
        { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
        { key: 'qty', label: isBn ? 'বিক্রিত' : 'Qty', align: 'right' as const },
        { key: 'revenue', label: isBn ? 'আয়' : 'Revenue', align: 'right' as const },
        { key: 'cogs', label: 'COGS', align: 'right' as const },
        { key: 'profit', label: isBn ? 'লাভ' : 'Profit', align: 'right' as const },
        { key: 'margin', label: isBn ? 'মার্জিন %' : 'Margin %', align: 'right' as const },
      ];
      const rows = finance.productProfitList.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        qty: p.qty,
        revenue: formatMoney(p.revenue),
        cogs: canViewProfit ? formatMoney(p.cogs) : 'Restricted',
        profit: canViewProfit ? formatMoney(p.profit) : 'Restricted',
        margin: canViewProfit ? formatPct(p.revenue > 0 ? (p.profit / p.revenue) * 100 : 0) : '—',
      }));
      return {
        titleEn: `Profit & Loss Report (${division})`,
        titleBn: `লাভ-ক্ষতি রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    const kpis: KpiCardItem[] = [
      { label: isBn ? 'মোট আয় (Income)' : 'Total Income', value: formatMoney(finance.totalIncome), tone: 'emerald' },
      { label: isBn ? 'মোট ব্যয় (Expenses)' : 'Total Expenses', value: formatMoney(finance.operatingExpenses), tone: 'rose' },
      {
        label: isBn ? 'প্রাপ্ত / বকেয়া পেমেন্ট' : 'Payment Received / Pending',
        value: `${formatMoney(finance.paymentReceived)} / ${formatMoney(finance.paymentPending)}`,
        tone: 'sky',
      },
      {
        label: isBn ? 'রিফান্ড ও COD সেটেলমেন্ট' : 'Refunds / Courier Settlement',
        value: `${formatMoney(finance.totalRefunds)} / ${formatMoney(finance.courierSettled)}`,
        sublabel: `${isBn ? 'COD সংগ্রহ / বকেয়া:' : 'COD Coll / Pend:'} ${formatMoney(finance.codCollection)} / ${formatMoney(
          finance.codPending
        )}`,
        tone: 'pink',
      },
    ];
    const columns = [
      { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
      { key: 'code', label: isBn ? 'রেফারেন্স' : 'Ref Code' },
      { key: 'kind', label: isBn ? 'ধরন' : 'Transaction Type' },
      { key: 'party', label: isBn ? 'পার্টি / প্রাপক' : 'Party' },
      { key: 'method', label: isBn ? 'মাধ্যম' : 'Channel' },
      { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
      { key: 'amount', label: isBn ? 'পরিমাণ (৳)' : 'Amount (BDT)', align: 'right' as const },
    ];
    return {
      titleEn: `Financial Report (${division})`,
      titleBn: `ফাইন্যান্সিয়াল রিপোর্ট (${division})`,
      kpis,
      columns,
      rows: finance.txRows,
    };
  }, [subPage, finance, canViewProfit, division, isBn]);

  useEffect(() => {
    onExportStateChange({
      filenameBase: `alvina_${subPage}_${division.toLowerCase().replace(/\s+/g, '_')}`,
      title: isBn ? viewSpec.titleBn : viewSpec.titleEn,
      subtitle: `${isBn ? 'বিভাগ:' : 'Division:'} ${division}`,
      scopeLabel: division,
      dateRangeLabel: dateRange,
      kpis: viewSpec.kpis.map((k) => ({ label: k.label, value: k.value })),
      columns: viewSpec.columns,
      rows: viewSpec.rows,
    });
  }, [subPage, division, dateRange, viewSpec, isBn, onExportStateChange]);

  return (
    <div className="space-y-4">
      <ReportSubPageTabs
        tabs={[
          { id: 'pnl_report', labelEn: 'Profit & Loss Report', labelBn: 'লাভ-ক্ষতি রিপোর্ট', icon: Scale },
          { id: 'financial_report', labelEn: 'Financial Report', labelBn: 'ফাইন্যান্সিয়াল রিপোর্ট', icon: Wallet },
        ]}
        activeTab={subPage}
        onChange={setSubPage}
        isBn={isBn}
      />

      <ReportKpiGrid items={viewSpec.kpis} cols={subPage === 'pnl_report' ? 5 : 4} />

      {subPage === 'pnl_report' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportBarChart
            title={isBn ? 'বিক্রয় বনাম ব্যয় (Sales vs Expenses)' : `Sales vs Expenses (${division})`}
            items={finance.trend.map((t) => ({
              label: t.label,
              value: t.revenue,
              secondaryValue: t.expenses,
            }))}
            primaryLabel={isBn ? 'বিক্রয়' : 'Sales'}
            secondaryLabel={isBn ? 'ব্যয়' : 'Expenses'}
            primaryColor="#0F766E"
            secondaryColor="#DC2626"
          />

          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? `ক্যাটাগরিভিত্তিক লাভ-ক্ষতি (${division})` : `Category-wise P&L (${division})`}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="p-2">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                    <th className="p-2 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                    <th className="p-2 text-right">COGS</th>
                    <th className="p-2 text-right">{isBn ? 'গ্রস লাভ' : 'Gross Profit'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {finance.categoryPnlList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো তথ্য পাওয়া যায়নি' : 'No category P&L entries'}
                      </td>
                    </tr>
                  ) : (
                    finance.categoryPnlList.map((c) => (
                      <tr key={c.category}>
                        <td className="p-2 font-semibold text-[var(--admin-text)]">{c.category}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{formatMoney(c.revenue)}</td>
                        <td className="p-2 text-right font-mono tabular-nums">
                          {canViewProfit ? formatMoney(c.cogs) : 'Restricted'}
                        </td>
                        <td className="p-2 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {canViewProfit ? formatMoney(c.grossProfit) : 'Restricted'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportDonutShareCard
            title={isBn ? 'ব্যাংক / ক্যাশ / মোবাইল ব্যাংকিং লেনদেন' : 'Bank / Cash / Mobile Banking Split'}
            segments={[
              { label: 'Cash', value: Math.max(0, finance.cashFlow), color: '#0F766E' },
              { label: 'Bank & Card', value: Math.max(0, finance.bankFlow), color: '#2563EB' },
              { label: 'Mobile Banking (bKash/Nagad/Rocket)', value: Math.max(0, finance.mfsFlow), color: '#9D174D' },
            ]}
          />
          <ReportBarChart
            title={isBn ? 'আয় ও ব্যয় প্রবাহ চার্ট' : `Income vs Expenses Trend (${division})`}
            items={finance.trend.map((t) => ({
              label: t.label,
              value: t.revenue,
              secondaryValue: t.expenses,
            }))}
            primaryLabel={isBn ? 'আয়' : 'Income'}
            secondaryLabel={isBn ? 'ব্যয়' : 'Expenses'}
            primaryColor="#0F766E"
            secondaryColor="#D97706"
          />
        </div>
      )}

      <ReportDataTable
        title={isBn ? viewSpec.titleBn : viewSpec.titleEn}
        columns={viewSpec.columns}
        rows={viewSpec.rows}
        search={search}
        onSearchChange={setSearch}
        scopeBadge={division}
        isBn={isBn}
      />
    </div>
  );
};
