import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  BusinessCategoryScope,
  ExpenseRecord,
  GuestCartSession,
  LandingAnalyticsEvent,
  LandingPage,
  Order,
  Product,
  ReturnRefund,
} from '../../../types';
import {
  classifyProductDivision,
  expenseMatchesCategoryScope,
  getOrderScopedRevenue,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  buildTrendBuckets,
  computeGrowthPct,
  formatMoney,
  getOrderItemsCogs,
  matchesPreviousWindow,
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
} from './ReportPrimitives';

interface BusinessOverviewReportProps {
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  returns: ReturnRefund[];
  beautyBookings: BeautyBooking[];
  guestCartSessions: GuestCartSession[];
  landings: LandingPage[];
  landingAnalyticsEvents: LandingAnalyticsEvent[];
  unifiedCustomersCount: number;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  categoryScope: BusinessCategoryScope;
  canViewProfit: boolean;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const BusinessOverviewReport: React.FC<BusinessOverviewReportProps> = ({
  orders,
  products,
  expenses,
  returns,
  beautyBookings,
  guestCartSessions,
  landings,
  landingAnalyticsEvents,
  unifiedCustomersCount,
  dateRange,
  customFrom,
  customTo,
  categoryScope,
  canViewProfit,
  isBn,
  onExportStateChange,
}) => {
  const [search, setSearch] = useState('');

  const scoped = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const ordersInWindow = activeOrders.filter((o) => matchesReportDate(o.date, dateRange, customFrom, customTo));
    const prevOrders = activeOrders.filter((o) => matchesPreviousWindow(o.date, dateRange, customFrom, customTo));

    const beautyInWindow = beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo));
    const prevBeauty = beautyBookings.filter((b) => matchesPreviousWindow(b.date, dateRange, customFrom, customTo));

    const expensesInWindow = expenses
      .filter((e) => matchesReportDate(e.date, dateRange, customFrom, customTo))
      .filter((e) => expenseMatchesCategoryScope(e, categoryScope));

    const filteredOrders =
      categoryScope === 'Beauty Parlour'
        ? []
        : ordersInWindow.filter((o) => orderMatchesCategoryScope(o, products, categoryScope));
    const filteredPrevOrders =
      categoryScope === 'Beauty Parlour'
        ? []
        : prevOrders.filter((o) => orderMatchesCategoryScope(o, products, categoryScope));

    const filteredBeauty =
      categoryScope === 'Dress' || categoryScope === 'Skincare' ? [] : beautyInWindow;
    const filteredPrevBeauty =
      categoryScope === 'Dress' || categoryScope === 'Skincare' ? [] : prevBeauty;

    const validOrders = filteredOrders.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
    const validPrevOrders = filteredPrevOrders.filter((o) => !['Cancelled', 'Returned'].includes(o.status));

    const validBeauty = filteredBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));
    const validPrevBeauty = filteredPrevBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));

    const retailGross = validOrders.reduce(
      (s, o) => s + getOrderScopedRevenue(o, products, categoryScope) + Number(o.discount || 0),
      0
    );
    const retailRevenue = validOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, categoryScope), 0);
    const beautyRevenue = validBeauty.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const beautyGross = validBeauty.reduce((s, b) => s + Number(b.totalAmount || 0) + Number(b.discountAmount || 0), 0);

    const totalSales = retailGross + beautyGross;
    const totalRevenue = retailRevenue + beautyRevenue;

    const prevRevenue =
      validPrevOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, categoryScope), 0) +
      validPrevBeauty.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const salesGrowth = computeGrowthPct(totalRevenue, prevRevenue);

    const refundAmount = returns
      .filter((r) => matchesReportDate(r.createdAt || r.acceptedAt, dateRange, customFrom, customTo))
      .filter((r) => categoryScope === 'All' || !r.division || r.division === categoryScope)
      .filter((r) => r.status === 'Approved' || r.status === 'Refunded')
      .reduce((s, r) => s + Number(r.refundAmount || 0), 0);

    const netRevenue = Math.max(0, totalRevenue - refundAmount);
    const cogs = validOrders.reduce((s, o) => s + getOrderItemsCogs(o, products, categoryScope), 0);
    const totalExp = expensesInWindow.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalProfit = netRevenue - cogs - totalExp;

    // Division shares across Dress, Skincare & Beauty Parlour
    const allValidWindowOrders = ordersInWindow.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
    const dressRev = allValidWindowOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, 'Dress'), 0);
    const skincareRev = allValidWindowOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, 'Skincare'), 0);
    const beautyAllRev = beautyInWindow
      .filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status))
      .reduce((s, b) => s + Number(b.totalAmount || 0), 0);

    // Order Status Counts
    const pendingOrders =
      filteredOrders.filter((o) =>
        ['Pending', 'Confirmed', 'Processing', 'Packaging', 'RTS', 'RTS — Ready To Ship', 'Courier Booked', 'Shipped', 'Courier Sent', 'Picked Up', 'Out for Delivery', 'Out For Delivery', 'In Transit', 'Advance Payment', 'On Hold'].includes(
          o.status
        )
      ).length +
      filteredBeauty.filter((b) => ['Pending', 'Confirmed', 'Checked In', 'In Progress'].includes(b.status)).length;

    const completedOrders =
      filteredOrders.filter((o) => o.status === 'Delivered').length +
      filteredBeauty.filter((b) => b.status === 'Completed').length;

    const cancelledOrders =
      filteredOrders.filter((o) => ['Cancelled', 'Pending Cancel', 'Approved Cancel', 'Cancelled Delivery'].includes(o.status)).length +
      filteredBeauty.filter((b) => ['Cancelled', 'Rejected', 'No Show'].includes(b.status)).length;

    const returnOrders = filteredOrders.filter((o) =>
      ['Returned', 'Pending Return', 'Return', 'Return Request', 'Return RCL', 'Exchange', 'Exchanged', 'Exchange Request'].includes(
        o.status
      )
    ).length;

    // Website Visitors (real guest sessions + landing views/events)
    const sessionVisitors = guestCartSessions.filter((g) =>
      matchesReportDate(g.timestamp || g.updatedAt, dateRange, customFrom, customTo)
    ).length;
    const landingEventViews = landingAnalyticsEvents.filter(
      (ev) => ev.eventType === 'view' && matchesReportDate(ev.timestamp, dateRange, customFrom, customTo)
    ).length;
    const landingPageViews = landings.reduce((s, l) => s + Number(l.views || 0), 0);
    const websiteVisitors = sessionVisitors + Math.max(landingEventViews, landingPageViews);

    // Top Selling Products / Services
    const topMap = new Map<string, { name: string; division: string; category: string; qty: number; revenue: number }>();
    if (categoryScope !== 'Beauty Parlour') {
      validOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          const prod = products.find(
            (p) => Number(p.id) === Number(it.productId) || p.name.toLowerCase() === String(it.name || '').toLowerCase()
          );
          const div = classifyProductDivision(prod, it.name);
          if (categoryScope !== 'All' && div !== categoryScope) return;
          const key = `P-${it.productId || it.name}`;
          const prev = topMap.get(key) || {
            name: it.name,
            division: div,
            category: prod?.category || div,
            qty: 0,
            revenue: 0,
          };
          prev.qty += Math.max(1, Number(it.qty || 1));
          prev.revenue += Number(it.price || 0) * Math.max(1, Number(it.qty || 1));
          topMap.set(key, prev);
        });
      });
    }
    if (categoryScope === 'All' || categoryScope === 'Beauty Parlour') {
      validBeauty.forEach((b) => {
        const label =
          b.packageNameEn || (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ') || 'Beauty Service';
        const key = `B-${label}`;
        const prev = topMap.get(key) || {
          name: label,
          division: 'Beauty Parlour',
          category: 'Parlour Service',
          qty: 0,
          revenue: 0,
        };
        prev.qty += 1;
        prev.revenue += Number(b.totalAmount || 0);
        topMap.set(key, prev);
      });
    }
    const topProducts = Array.from(topMap.values()).sort((a, b) => b.revenue - a.revenue);

    const trend = buildTrendBuckets({
      range: dateRange,
      orders: ordersInWindow,
      beautyBookings: beautyInWindow,
      expenses: expensesInWindow,
      products,
      scope: categoryScope,
    });

    return {
      totalOrders: filteredOrders.length + filteredBeauty.length,
      totalSales,
      totalRevenue,
      netRevenue,
      totalProfit,
      totalExp,
      cogs,
      salesGrowth,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      returnOrders,
      websiteVisitors,
      dressRev,
      skincareRev,
      beautyAllRev,
      topProducts,
      trend,
    };
  }, [
    orders,
    products,
    expenses,
    returns,
    beautyBookings,
    guestCartSessions,
    landings,
    landingAnalyticsEvents,
    dateRange,
    customFrom,
    customTo,
    categoryScope,
  ]);

  const kpiCards: KpiCardItem[] = useMemo(
    () => [
      {
        label: isBn ? 'মোট বিক্রয় (Total Sales)' : 'Total Sales',
        value: formatMoney(scoped.totalSales),
        sublabel: `${isBn ? 'গ্রোথ:' : 'Growth:'} ${scoped.salesGrowth.label}`,
        tone: 'emerald',
      },
      {
        label: isBn ? 'মোট অর্ডার ও বুকিং' : 'Total Orders & Bookings',
        value: String(scoped.totalOrders),
        sublabel: `${scoped.completedOrders} ${isBn ? 'সম্পন্ন' : 'completed'}`,
      },
      {
        label: isBn ? 'মোট রেভিনিউ' : 'Total Revenue',
        value: formatMoney(scoped.totalRevenue),
        tone: 'sky',
      },
      {
        label: isBn ? 'নিট রেভিনিউ' : 'Net Revenue',
        value: formatMoney(scoped.netRevenue),
        sublabel: isBn ? 'রিফান্ড বাদে' : 'After approved refunds',
        tone: 'pink',
      },
      {
        label: isBn ? 'নিট লাভ' : 'Total Profit',
        value: canViewProfit ? formatMoney(scoped.totalProfit) : isBn ? 'সীমাবদ্ধ' : 'Restricted',
        sublabel: canViewProfit ? `${isBn ? 'ব্যয়:' : 'OPEX:'} ${formatMoney(scoped.totalExp)}` : undefined,
        tone: scoped.totalProfit >= 0 ? 'emerald' : 'rose',
      },
      {
        label: isBn ? 'পেন্ডিং / চলমান' : 'Pending Orders',
        value: String(scoped.pendingOrders),
        tone: 'amber',
      },
      {
        label: isBn ? 'সম্পন্ন অর্ডার' : 'Completed Orders',
        value: String(scoped.completedOrders),
        tone: 'emerald',
      },
      {
        label: isBn ? 'বাতিল অর্ডার' : 'Cancelled Orders',
        value: String(scoped.cancelledOrders),
        tone: 'rose',
      },
      {
        label: isBn ? 'রিটার্ন অর্ডার' : 'Return Orders',
        value: String(scoped.returnOrders),
        tone: 'amber',
      },
      {
        label: isBn ? 'কাস্টমার / ভিজিটর' : 'Customers / Visitors',
        value: `${unifiedCustomersCount} / ${scoped.websiteVisitors.toLocaleString()}`,
        sublabel: `${isBn ? 'সেলস গ্রোথ:' : 'Sales Growth:'} ${scoped.salesGrowth.label}`,
        tone: 'pink',
      },
    ],
    [scoped, canViewProfit, unifiedCustomersCount, isBn]
  );

  const columns = useMemo(
    () => [
      { key: 'name', label: isBn ? 'শীর্ষ বিক্রিত পণ্য / সার্ভিস' : 'Top Selling Product / Service' },
      { key: 'division', label: isBn ? 'ব্যবসার বিভাগ' : 'Division' },
      { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
      { key: 'qty', label: isBn ? 'বিক্রিত পরিমাণ' : 'Units / Sessions', align: 'right' as const },
      { key: 'revenue', label: isBn ? 'মোট আয় (৳)' : 'Revenue (BDT)', align: 'right' as const },
    ],
    [isBn]
  );

  const rows = useMemo(
    () =>
      scoped.topProducts.map((p) => ({
        name: p.name,
        division: p.division,
        category: p.category,
        qty: p.qty,
        revenue: formatMoney(p.revenue),
      })),
    [scoped.topProducts]
  );

  useEffect(() => {
    onExportStateChange({
      filenameBase: `alvina_business_overview_${categoryScope.toLowerCase().replace(/\s+/g, '_')}`,
      title: isBn ? 'বিজনেস ওভারভিউ রিপোর্ট' : 'Business Overview Report',
      subtitle: isBn
        ? 'ড্রেস, স্কিনকেয়ার ও বিউটি পার্লার সমন্বিত সারাংশ'
        : 'Combined Summary across Dress, Skincare & Beauty Parlour',
      scopeLabel: categoryScope,
      dateRangeLabel: dateRange,
      kpis: kpiCards.slice(0, 8).map((k) => ({ label: k.label, value: k.value })),
      columns,
      rows,
    });
  }, [categoryScope, dateRange, kpiCards, columns, rows, isBn, onExportStateChange]);

  return (
    <div className="space-y-4">
      <ReportKpiGrid items={kpiCards} cols={5} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ReportDonutShareCard
          title={isBn ? 'রেভিনিউ ওভারভিউ (বিভাগভিত্তিক)' : 'Revenue Overview by Division'}
          subtitle={
            isBn
              ? 'Dress, Skincare ও Beauty Parlour-এর প্রকৃত লাইভ রেভিনিউ শেয়ার'
              : 'Live combined revenue contribution across Dress, Skincare & Beauty Parlour'
          }
          segments={[
            { label: 'Dress', value: scoped.dressRev, color: '#9D174D' },
            { label: 'Skincare', value: scoped.skincareRev, color: '#0F766E' },
            { label: 'Beauty Parlour', value: scoped.beautyAllRev, color: '#6D28D9' },
          ]}
        />

        <ReportBarChart
          title={isBn ? 'বিজনেস পারফরম্যান্স চার্ট (আয় বনাম ব্যয়)' : 'Business Performance Chart (Revenue vs Expenses)'}
          subtitle={
            isBn
              ? `সেলস গ্রোথ: ${scoped.salesGrowth.label} (পূর্ববর্তী সময়কালের তুলনায়)`
              : `Sales Growth vs Prior Period: ${scoped.salesGrowth.label}`
          }
          items={scoped.trend.map((t) => ({
            label: t.label,
            value: t.revenue,
            secondaryValue: t.expenses,
          }))}
          primaryLabel={isBn ? 'আয়' : 'Revenue'}
          secondaryLabel={isBn ? 'ব্যয়' : 'Expenses'}
          primaryColor="#9D174D"
          secondaryColor="#D97706"
        />
      </div>

      <ReportDataTable
        title={isBn ? 'শীর্ষ বিক্রিত পণ্য ও সার্ভিস' : 'Top Selling Products & Services'}
        columns={columns}
        rows={rows}
        search={search}
        onSearchChange={setSearch}
        scopeBadge={categoryScope}
        isBn={isBn}
      />
    </div>
  );
};
