import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  CashierSessionRecord,
  ExchangeRecord,
  Order,
  Product,
  PromoCode,
  ReturnRefund,
} from '../../../types';
import {
  classifyProductDivision,
  getOrderScopedRevenue,
  normalizeDateOnly,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  buildTrendBuckets,
  computeGrowthPct,
  formatMoney,
  IsolatedDivision,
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
  ReportSubPageTabs,
} from './ReportPrimitives';
import { RotateCcw, ShoppingCart, Store, TrendingUp } from 'lucide-react';

export type SalesOrdersSubPage = 'sales_report' | 'order_report' | 'pos_report';

interface SalesAndOrdersReportProps {
  initialSubPage?: SalesOrdersSubPage;
  orders: Order[];
  products: Product[];
  coupons: PromoCode[];
  returns: ReturnRefund[];
  exchanges: ExchangeRecord[];
  beautyBookings: BeautyBooking[];
  cashierSessions: CashierSessionRecord[];
  division: IsolatedDivision;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const SalesAndOrdersReport: React.FC<SalesAndOrdersReportProps> = ({
  initialSubPage = 'sales_report',
  orders,
  products,
  coupons,
  returns,
  exchanges,
  beautyBookings,
  division,
  dateRange,
  customFrom,
  customTo,
  isBn,
  onExportStateChange,
}) => {
  const [subPage, setSubPage] = useState<SalesOrdersSubPage>(initialSubPage);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const scopedData = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const windowOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesReportDate(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    const prevWindowOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesPreviousWindow(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    const windowBeauty =
      division === 'Beauty Parlour'
        ? beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo))
        : [];
    const prevWindowBeauty =
      division === 'Beauty Parlour'
        ? beautyBookings.filter((b) => matchesPreviousWindow(b.date, dateRange, customFrom, customTo))
        : [];

    const validOrders = windowOrders.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
    const validPrevOrders = prevWindowOrders.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
    const validBeauty = windowBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));
    const validPrevBeauty = prevWindowBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));

    // Returns & Exchanges scoped strictly by division
    const scopedReturns = returns
      .filter((r) => matchesReportDate(r.createdAt || r.acceptedAt, dateRange, customFrom, customTo))
      .filter((r) => (r.division || 'Dress') === division);

    const scopedExchanges =
      division === 'Beauty Parlour'
        ? []
        : exchanges.filter((ex) => {
            if (!matchesReportDate(ex.createdAt || ex.acceptedAt, dateRange, customFrom, customTo)) return false;
            const origOrder = activeOrders.find((o) => String(o.id) === String(ex.orderId) || o.orderNumber === ex.orderId);
            if (!origOrder) return division === 'Dress';
            return orderMatchesCategoryScope(origOrder, products, division);
          });

    // Sales Report calculations
    const retailRev = validOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
    const retailDiscounts = validOrders.reduce((s, o) => s + Number(o.discount || 0), 0);
    const beautyRev = validBeauty.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const beautyDiscounts = validBeauty.reduce((s, b) => s + Number(b.discountAmount || 0), 0);

    const totalDiscountGiven = retailDiscounts + beautyDiscounts;
    const totalRevenue = retailRev + beautyRev;
    const totalSales = totalRevenue + totalDiscountGiven;
    const approvedRefunds = scopedReturns
      .filter((r) => r.status === 'Approved' || r.status === 'Refunded')
      .reduce((s, r) => s + Number(r.refundAmount || 0), 0);
    const netSales = Math.max(0, totalRevenue - approvedRefunds);

    const prevRevenue =
      validPrevOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0) +
      validPrevBeauty.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const salesGrowth = computeGrowthPct(totalRevenue, prevRevenue);

    // Category-wise breakdown inside selected isolated division (e.g. Women's Clothing / Skincare subcats / Beauty Services)
    const subcatMap = new Map<string, { name: string; count: number; revenue: number }>();
    if (division !== 'Beauty Parlour') {
      validOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          const prod = products.find(
            (p) => Number(p.id) === Number(it.productId) || p.name.toLowerCase() === String(it.name || '').toLowerCase()
          );
          if (classifyProductDivision(prod, it.name) !== division) return;
          const catName = prod?.category || division;
          const cur = subcatMap.get(catName) || { name: catName, count: 0, revenue: 0 };
          cur.count += Math.max(1, Number(it.qty || 1));
          cur.revenue += Number(it.price || 0) * Math.max(1, Number(it.qty || 1));
          subcatMap.set(catName, cur);
        });
      });
    } else {
      validBeauty.forEach((b) => {
        (b.serviceSnapshots || []).forEach((s) => {
          const catName = s.tierLabelEn || 'Beauty Service';
          const cur = subcatMap.get(catName) || { name: catName, count: 0, revenue: 0 };
          cur.count += 1;
          cur.revenue += Number(s.price || 0);
          subcatMap.set(catName, cur);
        });
      });
    }
    const categorySalesList = Array.from(subcatMap.values()).sort((a, b) => b.revenue - a.revenue);

    // Discount & Coupon metrics
    const couponOrders = validOrders.filter((o) => Boolean(o.couponCode));
    const couponSalesFromOrders = couponOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
    const couponUsageMap = new Map<string, { code: string; uses: number; discount: number; revenue: number }>();
    coupons.forEach((c) => {
      couponUsageMap.set(c.code.toUpperCase(), {
        code: c.code,
        uses: Number(c.usedCount || 0),
        discount: 0,
        revenue: 0,
      });
    });
    couponOrders.forEach((o) => {
      const code = String(o.couponCode || '').toUpperCase();
      if (!code) return;
      const cur = couponUsageMap.get(code) || { code, uses: 0, discount: 0, revenue: 0 };
      cur.uses = Math.max(cur.uses, 0) + 1;
      cur.discount += Number(o.discount || 0);
      cur.revenue += getOrderScopedRevenue(o, products, division);
      couponUsageMap.set(code, cur);
    });
    const couponRows = Array.from(couponUsageMap.values()).filter((c) => c.uses > 0 || c.revenue > 0);
    const totalCouponUses = couponRows.reduce((s, c) => s + c.uses, 0);

    // Order Status summary
    const statusSummary =
      division === 'Beauty Parlour'
        ? {
            total: windowBeauty.length,
            pending: windowBeauty.filter((b) => b.status === 'Requested' || b.status === 'Rescheduled').length,
            confirmed: windowBeauty.filter((b) => b.status === 'Confirmed').length,
            processing: windowBeauty.filter((b) => ['Checked In', 'In Progress'].includes(b.status)).length,
            shipped: 0,
            delivered: windowBeauty.filter((b) => b.status === 'Completed').length,
            cancelled: windowBeauty.filter((b) => ['Cancelled', 'Rejected', 'No Show'].includes(b.status)).length,
            returned: 0,
          }
        : {
            total: windowOrders.length,
            pending: windowOrders.filter((o) => ['Pending', 'Advance Payment', 'On Hold', 'Incomplete'].includes(o.status)).length,
            confirmed: windowOrders.filter((o) => ['Confirmed', 'Approved', 'RTS', 'RTS — Ready To Ship'].includes(o.status)).length,
            processing: windowOrders.filter((o) => ['Processing', 'Packaging', 'Courier Booked'].includes(o.status)).length,
            shipped: windowOrders.filter((o) => ['Shipped', 'Courier Sent', 'Picked Up', 'Out for Delivery', 'Out For Delivery', 'In Transit'].includes(o.status)).length,
            delivered: windowOrders.filter((o) => o.status === 'Delivered').length,
            cancelled: windowOrders.filter((o) => ['Cancelled', 'Pending Cancel', 'Approved Cancel', 'Cancelled Delivery'].includes(o.status)).length,
            returned: windowOrders.filter((o) => ['Returned', 'Pending Return', 'Return', 'Return Request', 'Return RCL'].includes(o.status)).length,
          };

    // Return & Exchange Reasons summary
    const reasonMap = new Map<string, { reason: string; returns: number; exchanges: number; refundAmt: number }>();
    scopedReturns.forEach((r) => {
      const reason = r.reason || 'Other';
      const cur = reasonMap.get(reason) || { reason, returns: 0, exchanges: 0, refundAmt: 0 };
      cur.returns += 1;
      cur.refundAmt += Number(r.refundAmount || 0);
      reasonMap.set(reason, cur);
    });
    scopedExchanges.forEach((ex) => {
      const reason = ex.note || 'Size / Style Exchange';
      const cur = reasonMap.get(reason) || { reason, returns: 0, exchanges: 0, refundAmt: 0 };
      cur.exchanges += 1;
      reasonMap.set(reason, cur);
    });
    const returnReasons = Array.from(reasonMap.values()).sort(
      (a, b) => b.returns + b.exchanges - (a.returns + a.exchanges)
    );

    // POS Report metrics
    const posOrders =
      division === 'Beauty Parlour'
        ? windowBeauty.filter((b) => b.source === 'Walk-in' || b.source === 'Admin' || Number(b.paidAmount || 0) > 0)
        : windowOrders.filter(
            (o) =>
              o.source === 'Showroom POS' ||
              o.channelType === 'Showroom' ||
              o.orderType === 'showroom' ||
              (o.source || '').toLowerCase().includes('pos') ||
              (o.source || '').toLowerCase().includes('showroom')
          );

    let cashSales = 0;
    let cardSales = 0;
    let mobileBankingSales = 0;
    const posStaffMap = new Map<string, { staff: string; orders: number; cash: number; card: number; mfs: number; total: number }>();

    if (division !== 'Beauty Parlour') {
      (posOrders as Order[]).forEach((o) => {
        if (o.status === 'Cancelled') return;
        const amt = getOrderScopedRevenue(o, products, division);
        const pm = String(o.paymentMethod || 'Cash').toLowerCase();
        let isCard = false;
        let isMfs = false;
        if (pm.includes('card') || pm.includes('bank')) {
          cardSales += amt;
          isCard = true;
        } else if (pm.includes('bkash') || pm.includes('nagad') || pm.includes('rocket') || pm.includes('mobile') || pm.includes('upay')) {
          mobileBankingSales += amt;
          isMfs = true;
        } else {
          cashSales += amt;
        }
        const staffName = o.enteredBy || 'Showroom Counter';
        const cur = posStaffMap.get(staffName) || { staff: staffName, orders: 0, cash: 0, card: 0, mfs: 0, total: 0 };
        cur.orders += 1;
        if (isCard) cur.card += amt;
        else if (isMfs) cur.mfs += amt;
        else cur.cash += amt;
        cur.total += amt;
        posStaffMap.set(staffName, cur);
      });
    } else {
      (posOrders as BeautyBooking[]).forEach((b) => {
        if (['Cancelled', 'Rejected'].includes(b.status)) return;
        const amt = Number(b.paidAmount || b.totalAmount || 0);
        const pm = String(b.paymentRecords?.[0]?.method || 'Pay at Parlour').toLowerCase();
        let isCard = false;
        let isMfs = false;
        if (pm.includes('card') || pm.includes('bank')) {
          cardSales += amt;
          isCard = true;
        } else if (pm.includes('bkash') || pm.includes('nagad') || pm.includes('rocket')) {
          mobileBankingSales += amt;
          isMfs = true;
        } else {
          cashSales += amt;
        }
        const staffName = b.assignedStaffNameEn || 'Salon Desk';
        const cur = posStaffMap.get(staffName) || { staff: staffName, orders: 0, cash: 0, card: 0, mfs: 0, total: 0 };
        cur.orders += 1;
        if (isCard) cur.card += amt;
        else if (isMfs) cur.mfs += amt;
        else cur.cash += amt;
        cur.total += amt;
        posStaffMap.set(staffName, cur);
      });
    }

    const posTotalSales = cashSales + cardSales + mobileBankingSales;
    const trend = buildTrendBuckets({
      range: dateRange,
      orders: windowOrders,
      beautyBookings: windowBeauty,
      expenses: [],
      products,
      scope: division,
    });

    const posTrend =
      division === 'Beauty Parlour'
        ? buildTrendBuckets({
            range: dateRange,
            orders: [],
            beautyBookings: posOrders as BeautyBooking[],
            expenses: [],
            products,
            scope: 'Beauty Parlour',
          })
        : buildTrendBuckets({
            range: dateRange,
            orders: posOrders as Order[],
            beautyBookings: [],
            expenses: [],
            products,
            scope: division,
          });

    return {
      windowOrders,
      windowBeauty,
      totalSales,
      totalRevenue,
      netSales,
      prevRevenue,
      salesGrowth,
      totalDiscountGiven,
      totalCouponUses,
      couponSalesFromOrders,
      couponRows,
      categorySalesList,
      statusSummary,
      scopedReturns,
      scopedExchanges,
      approvedRefunds,
      returnReasons,
      posOrders,
      posTotalSales,
      cashSales,
      cardSales,
      mobileBankingSales,
      posStaffList: Array.from(posStaffMap.values()).sort((a, b) => b.total - a.total),
      trend,
      posTrend,
    };
  }, [orders, products, coupons, returns, exchanges, beautyBookings, division, dateRange, customFrom, customTo]);

  // Build KPIs, Columns, Rows based on active internal sub-page
  const viewSpec = useMemo(() => {
    if (subPage === 'sales_report') {
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট বিক্রয় (Total Sales)' : 'Total Sales', value: formatMoney(scopedData.totalSales), tone: 'emerald' },
        { label: isBn ? 'মোট রেভিনিউ' : 'Total Revenue', value: formatMoney(scopedData.totalRevenue), tone: 'sky' },
        { label: isBn ? 'নিট সেলস (Net Sales)' : 'Net Sales', value: formatMoney(scopedData.netSales), tone: 'pink' },
        {
          label: isBn ? 'সেলস গ্রোথ' : 'Sales Growth',
          value: scopedData.salesGrowth.label,
          sublabel: `${isBn ? 'পূর্ববর্তী:' : 'Prior:'} ${formatMoney(scopedData.prevRevenue)}`,
          tone: scopedData.salesGrowth.isPositive ? 'emerald' : 'rose',
        },
        {
          label: isBn ? 'মোট ডিসকাউন্ট' : 'Total Discount Given',
          value: formatMoney(scopedData.totalDiscountGiven),
          tone: 'amber',
        },
        {
          label: isBn ? 'কুপন ব্যবহার' : 'Coupon Usage Count',
          value: String(scopedData.totalCouponUses),
          sublabel: `${isBn ? 'কুপন রেভিনিউ:' : 'Coupon Rev:'} ${formatMoney(scopedData.couponSalesFromOrders)}`,
          tone: 'pink',
        },
      ];
      const columns = [
        { key: 'date', label: isBn ? 'তারিখ / সময়কাল' : 'Date / Period' },
        { key: 'orders', label: isBn ? 'অর্ডার / বুকিং' : 'Orders', align: 'right' as const },
        { key: 'revenue', label: isBn ? 'মোট রেভিনিউ (৳)' : 'Revenue (BDT)', align: 'right' as const },
        { key: 'profit', label: isBn ? 'গ্রস মার্জিন (৳)' : 'Gross Margin (BDT)', align: 'right' as const },
      ];
      const rows = scopedData.trend.map((t) => ({
        date: t.key,
        orders: t.orders,
        revenue: formatMoney(t.revenue),
        profit: formatMoney(t.profit),
      }));
      return {
        titleEn: `Sales Report (${division})`,
        titleBn: `সেলস রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    if (subPage === 'order_report') {
      const s = scopedData.statusSummary;
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট অর্ডার' : 'Total Orders', value: String(s.total) },
        { label: isBn ? 'পেন্ডিং / কনফার্মড' : 'Pending / Confirmed', value: `${s.pending} / ${s.confirmed}`, tone: 'amber' },
        { label: isBn ? 'প্রসেসিং / শিপড' : 'Processing / Shipped', value: `${s.processing} / ${s.shipped}`, tone: 'sky' },
        { label: isBn ? 'ডেলিভার্ড' : 'Delivered / Completed', value: String(s.delivered), tone: 'emerald' },
        { label: isBn ? 'বাতিল / রিটার্ন' : 'Cancelled / Returned', value: `${s.cancelled} / ${s.returned}`, tone: 'rose' },
        {
          label: isBn ? 'রিটার্ন ও এক্সচেঞ্জ / রিফান্ড' : 'Returns & Exchanges / Refund',
          value: `${scopedData.scopedReturns.length} / ${scopedData.scopedExchanges.length}`,
          sublabel: `${isBn ? 'রিফান্ড:' : 'Refund:'} ${formatMoney(scopedData.approvedRefunds)}`,
          tone: 'pink',
        },
      ];
      const columns = [
        { key: 'ref', label: isBn ? 'অর্ডার #' : 'Order / Booking #' },
        { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
        { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'source', label: isBn ? 'উৎস' : 'Source' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        { key: 'amount', label: isBn ? 'পরিমাণ (৳)' : 'Amount (BDT)', align: 'right' as const },
      ];
      const rows: Record<string, string | number>[] =
        division === 'Beauty Parlour'
          ? scopedData.windowBeauty.map((b) => ({
              ref: b.bookingNumber,
              date: b.date,
              customer: b.customerName,
              source: b.source || 'Website',
              status: b.status,
              amount: formatMoney(b.totalAmount),
            }))
          : scopedData.windowOrders.map((o) => ({
              ref: `#${o.orderNumber || o.id}`,
              date: normalizeDateOnly(o.date),
              customer: o.customer,
              source: o.source || 'Direct',
              status: o.status,
              amount: formatMoney(getOrderScopedRevenue(o, products, division)),
            }));
      return {
        titleEn: `Order Report (${division})`,
        titleBn: `অর্ডার রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    // pos_report
    const kpis: KpiCardItem[] = [
      { label: isBn ? 'মোট POS বিক্রয়' : 'Total POS Sales', value: formatMoney(scopedData.posTotalSales), tone: 'emerald' },
      { label: isBn ? 'মোট POS অর্ডার' : 'Total POS Invoices', value: String(scopedData.posOrders.length) },
      { label: isBn ? 'ক্যাশ বিক্রয়' : 'Cash Sales', value: formatMoney(scopedData.cashSales), tone: 'sky' },
      {
        label: isBn ? 'কার্ড / মোবাইল ব্যাংকিং' : 'Card / Mobile Banking',
        value: `${formatMoney(scopedData.cardSales)} / ${formatMoney(scopedData.mobileBankingSales)}`,
        tone: 'pink',
      },
    ];
    const columns = [
      { key: 'invoice', label: isBn ? 'ইনভয়েস #' : 'Invoice #' },
      { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
      { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
      { key: 'staff', label: isBn ? 'স্টাফ' : 'Staff' },
      { key: 'method', label: isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Method' },
      { key: 'amount', label: isBn ? 'মোট (৳)' : 'Amount (BDT)', align: 'right' as const },
    ];
    const rows: Record<string, string | number>[] =
      division === 'Beauty Parlour'
        ? (scopedData.posOrders as BeautyBooking[]).map((b) => ({
            invoice: b.bookingNumber,
            date: b.date,
            customer: b.customerName,
            staff: b.assignedStaffNameEn || 'Salon Desk',
            method: b.paymentRecords?.[0]?.method || 'Pay at Parlour',
            amount: formatMoney(b.paidAmount || b.totalAmount),
          }))
        : (scopedData.posOrders as Order[]).map((o) => ({
            invoice: o.invoiceNo || `POS-${o.orderNumber || o.id}`,
            date: normalizeDateOnly(o.date),
            customer: o.customer,
            staff: o.enteredBy || 'Showroom Counter',
            method: o.paymentMethod || 'Cash',
            amount: formatMoney(getOrderScopedRevenue(o, products, division)),
          }));
    return {
      titleEn: `POS Report (${division})`,
      titleBn: `POS রিপোর্ট (${division})`,
      kpis,
      columns,
      rows,
    };
  }, [subPage, scopedData, division, products, isBn]);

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
          { id: 'sales_report', labelEn: 'Sales Report', labelBn: 'সেলস রিপোর্ট', icon: TrendingUp },
          { id: 'order_report', labelEn: 'Order Report', labelBn: 'অর্ডার রিপোর্ট', icon: ShoppingCart },
          { id: 'pos_report', labelEn: 'POS Report', labelBn: 'পিওএস রিপোর্ট', icon: Store },
        ]}
        activeTab={subPage}
        onChange={setSubPage}
        isBn={isBn}
      />

      <ReportKpiGrid items={viewSpec.kpis} cols={subPage === 'pos_report' ? 4 : 3} />

      {subPage === 'sales_report' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ReportBarChart
              title={isBn ? `সেলস গ্রাফ (${division})` : `Sales Trend (${division})`}
              subtitle={
                isBn
                  ? `পূর্ববর্তী সময়কাল: ${formatMoney(scopedData.prevRevenue)} → বর্তমান: ${formatMoney(scopedData.totalRevenue)} (${scopedData.salesGrowth.label})`
                  : `Comparison: Prior ${formatMoney(scopedData.prevRevenue)} vs Current ${formatMoney(scopedData.totalRevenue)} (${scopedData.salesGrowth.label})`
              }
              items={scopedData.trend.map((t) => ({ label: t.label, value: t.revenue }))}
              primaryLabel={isBn ? 'বিক্রয় (৳)' : 'Revenue'}
              primaryColor="#9D174D"
            />
            <ReportDonutShareCard
              title={isBn ? `সাব-ক্যাটাগরি সেলস (${division})` : `Category-wise Sales within ${division}`}
              segments={scopedData.categorySalesList.slice(0, 5).map((c, idx) => ({
                label: `${c.name} (${c.count})`,
                value: c.revenue,
                color: ['#9D174D', '#0F766E', '#6D28D9', '#D97706', '#2563EB'][idx % 5],
              }))}
            />
          </div>

          {/* Discount & Coupon Section inside Sales Report */}
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ডিসকাউন্ট ও কুপন বিশ্লেষণ' : 'Discount & Coupon Performance'}
              </h3>
              <div className="flex flex-wrap gap-3 text-xs font-mono tabular-nums text-[var(--admin-text-muted)]">
                <span>
                  {isBn ? 'মোট ডিসকাউন্ট:' : 'Total Discount:'}{' '}
                  <strong className="text-[var(--admin-text)]">{formatMoney(scopedData.totalDiscountGiven)}</strong>
                </span>
                <span>
                  {isBn ? 'কুপন ব্যবহার:' : 'Coupon Uses:'}{' '}
                  <strong className="text-[var(--admin-text)]">{scopedData.totalCouponUses}</strong>
                </span>
                <span>
                  {isBn ? 'কুপন রেভিনিউ:' : 'Coupon Sales:'}{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {formatMoney(scopedData.couponSalesFromOrders)}
                  </strong>
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="p-2.5">{isBn ? 'কুপন কোড' : 'Coupon Code'}</th>
                    <th className="p-2.5 text-right">{isBn ? 'ব্যবহার সংখ্যা' : 'Times Used'}</th>
                    <th className="p-2.5 text-right">{isBn ? 'ডিসকাউন্ট পরিমাণ' : 'Discount Given'}</th>
                    <th className="p-2.5 text-right">{isBn ? 'কুপন থেকে বিক্রয়' : 'Coupon Revenue'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {scopedData.couponRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো কুপন ব্যবহারের তথ্য নেই' : 'No coupon usage recorded in this period'}
                      </td>
                    </tr>
                  ) : (
                    scopedData.couponRows.map((c) => (
                      <tr key={c.code}>
                        <td className="p-2.5 font-mono font-bold text-[var(--admin-text)]">{c.code}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">{c.uses}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">{formatMoney(c.discount)}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(c.revenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {subPage === 'order_report' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportBarChart
            title={isBn ? 'তারিখভিত্তিক অর্ডার সংখ্যা' : `Date-wise Order Volume (${division})`}
            items={scopedData.trend.map((t) => ({ label: t.label, value: t.orders }))}
            primaryLabel={isBn ? 'অর্ডার' : 'Orders'}
            valuePrefix=""
            primaryColor="#2563EB"
          />

          {/* Return & Exchange Section inside Order Report */}
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-[#9D174D]" />
                <span>{isBn ? 'রিটার্ন ও এক্সচেঞ্জ বিশ্লেষণ' : 'Return & Exchange Summary'}</span>
              </h3>
              <span className="text-xs font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                {isBn ? 'মোট রিফান্ড:' : 'Refund:'} {formatMoney(scopedData.approvedRefunds)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] font-semibold">
                  {isBn ? 'রিটার্ন অর্ডার' : 'Returned'}
                </div>
                <div className="text-base font-extrabold font-mono tabular-nums text-[var(--admin-text)]">
                  {scopedData.scopedReturns.length}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] font-semibold">
                  {isBn ? 'এক্সচেঞ্জ অর্ডার' : 'Exchanged'}
                </div>
                <div className="text-base font-extrabold font-mono tabular-nums text-[var(--admin-text)]">
                  {scopedData.scopedExchanges.length}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] font-semibold">
                  {isBn ? 'রিফান্ড টাকা' : 'Refund Amount'}
                </div>
                <div className="text-base font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  {formatMoney(scopedData.approvedRefunds)}
                </div>
              </div>
            </div>
            <div className="divide-y divide-[var(--admin-border)] text-xs">
              {scopedData.returnReasons.length === 0 ? (
                <div className="py-6 text-center text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো রিটার্ন বা এক্সচেঞ্জ কারণ পাওয়া যায়নি' : 'No return or exchange reasons logged'}
                </div>
              ) : (
                scopedData.returnReasons.slice(0, 6).map((r) => (
                  <div key={r.reason} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--admin-text)] truncate">{r.reason}</span>
                    <span className="font-mono tabular-nums text-[var(--admin-text-muted)] shrink-0">
                      {r.returns}R · {r.exchanges}E · {formatMoney(r.refundAmt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {subPage === 'pos_report' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportDonutShareCard
            title={isBn ? 'POS পেমেন্ট মাধ্যম (Cash / Card / Mobile Banking)' : 'POS Sales by Payment Channel'}
            segments={[
              { label: 'Cash', value: scopedData.cashSales, color: '#0F766E' },
              { label: 'Card / Bank', value: scopedData.cardSales, color: '#2563EB' },
              { label: 'Mobile Banking (bKash/Nagad/Rocket)', value: scopedData.mobileBankingSales, color: '#9D174D' },
            ]}
          />
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'স্টাফভিত্তিক POS সেলস সামারি' : 'Staff-wise POS Sales Summary'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="p-2">{isBn ? 'স্টাফ' : 'Staff'}</th>
                    <th className="p-2 text-right">{isBn ? 'বিল' : 'Bills'}</th>
                    <th className="p-2 text-right">{isBn ? 'ক্যাশ' : 'Cash'}</th>
                    <th className="p-2 text-right">{isBn ? 'MFS/কার্ড' : 'Card/MFS'}</th>
                    <th className="p-2 text-right">{isBn ? 'মোট' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {scopedData.posStaffList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো POS লেনদেন পাওয়া যায়নি' : 'No POS sales found'}
                      </td>
                    </tr>
                  ) : (
                    scopedData.posStaffList.map((st) => (
                      <tr key={st.staff}>
                        <td className="p-2 font-semibold text-[var(--admin-text)]">{st.staff}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{st.orders}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{formatMoney(st.cash)}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{formatMoney(st.card + st.mfs)}</td>
                        <td className="p-2 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(st.total)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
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
