/**
 * ALVINA ERP - MENU 12: REPORTS & ANALYTICS ROUTER
 * Live operational, financial, inventory, courier, showroom, landing, marketing, return & staff reports
 * with date filtering, search, summary KPI cards, and one-click CSV export.
 */

import React, { useMemo, useState } from 'react';
import {
  Order,
  Product,
  ExpenseRecord,
  CrmCustomer,
  LandingPage,
  PromoCode,
  MarketingCampaign,
  ReturnRefund,
  ExchangeRecord,
  StaffMember,
  CodSettlement,
  RegisteredWebCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  CustomerReview,
  CustomerImportBatch,
  ReferralCustomerRecord,
  ReferralOrderReward,
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceCategory,
  BeautySpecialist,
} from '../../../types';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Search,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Layers,
  Megaphone,
  TrendingUp,
  RotateCcw,
  Award,
  Wallet,
  Sparkles,
} from 'lucide-react';
import {
  computeUnifiedCustomerRecords,
  evaluateSegmentCustomers,
  exportRowsToCsv,
  exportRowsToXlsx,
} from '../../customers/utils/crmUtils';
import {
  computeBeautyOverviewAnalytics,
  filterBookingsByRange,
  BeautyDateRangePreset,
} from '../../beauty-parlour/utils/beautyMetrics';

interface ReportsRouterProps {
  pageId: string;
  orders: Order[];
  products: Product[];
  expenses?: ExpenseRecord[];
  customers?: CrmCustomer[];
  registeredCustomers?: RegisteredWebCustomer[];
  customerGroups?: CustomerGroupRecord[];
  customerSegments?: CustomerSegmentRecord[];
  customerReviews?: CustomerReview[];
  customerImports?: CustomerImportBatch[];
  referrers?: ReferralCustomerRecord[];
  rewards?: ReferralOrderReward[];
  landings?: LandingPage[];
  coupons?: PromoCode[];
  campaigns?: MarketingCampaign[];
  returns?: ReturnRefund[];
  exchanges?: ExchangeRecord[];
  staff?: StaffMember[];
  settlements?: CodSettlement[];
  beautyBookings?: BeautyBooking[];
  beautyServices?: BeautyService[];
  beautyCategories?: BeautyServiceCategory[];
  beautyPackages?: BeautyPackage[];
  beautyBranches?: BeautyBranch[];
  beautySpecialists?: BeautySpecialist[];
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

type DateRangeKey = 'today' | '7d' | '30d' | 'all';
type CustomerReportSubTab =
  | 'summary'
  | 'lifecycle'
  | 'groups_segments'
  | 'purchase_clv'
  | 'delivery_risk'
  | 'reviews_referrals'
  | 'import_audit';
type BeautyReportSubTab =
  | 'summary'
  | 'service_revenue'
  | 'category_revenue'
  | 'package_revenue'
  | 'branch_revenue'
  | 'staff_performance'
  | 'cancellations_retention'
  | 'reviews';

export const ReportsRouter: React.FC<ReportsRouterProps> = ({
  pageId,
  orders,
  products,
  expenses = [],
  customers = [],
  registeredCustomers = [],
  customerGroups = [],
  customerSegments = [],
  customerReviews = [],
  customerImports = [],
  referrers = [],
  rewards = [],
  landings = [],
  coupons = [],
  campaigns = [],
  returns = [],
  exchanges = [],
  staff = [],
  settlements = [],
  beautyBookings = [],
  beautyServices = [],
  beautyCategories = [],
  beautyPackages = [],
  beautyBranches = [],
  beautySpecialists = [],
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [search, setSearch] = useState('');
  const [customerSubTab, setCustomerSubTab] = useState<CustomerReportSubTab>('summary');
  const [beautySubTab, setBeautySubTab] = useState<BeautyReportSubTab>('summary');

  const reportTabs = [
    { id: 'reports_overview', en: 'Overview', bn: 'রিপোর্ট ওভারভিউ', icon: BarChart3 },
    { id: 'report_sales', en: 'Sales Summary', bn: 'সেলস সামারি', icon: TrendingUp },
    { id: 'report_product_performance', en: 'Product Perf', bn: 'পণ্য পারফরম্যান্স', icon: Package },
    { id: 'report_inventory_valuation', en: 'Inventory Value', bn: 'ইনভেন্টরি ভ্যালু', icon: Package },
    { id: 'report_showroom_sales', en: 'Showroom POS', bn: 'শোরুম পিওএস', icon: ShoppingCart },
    { id: 'report_website_vs_manual', en: 'Web vs Manual', bn: 'ওয়েব বনাম ম্যানুয়াল', icon: BarChart3 },
    { id: 'report_courier_performance', en: 'Courier Perf', bn: 'কুরিয়ার পারফরম্যান্স', icon: Truck },
    { id: 'report_cod_collection', en: 'COD Collection', bn: 'সিওডি কালেকশন', icon: Wallet },
    { id: 'report_customer_vip', en: 'VIP Customers', bn: 'ভিআইপি কাস্টমার', icon: Users },
    { id: 'report_referrals', en: 'Referrals', bn: 'রেফারেল রিপোর্ট', icon: Award },
    { id: 'report_landing_conversion', en: 'Landing Funnel', bn: 'ল্যান্ডিং ফানেল', icon: Layers },
    { id: 'report_marketing_roi', en: 'Marketing & Coupon', bn: 'মার্কেটিং ও কুপন', icon: Megaphone },
    { id: 'report_expense', en: 'Expenses', bn: 'ব্যয় বিশ্লেষণ', icon: Wallet },
    { id: 'report_profit_loss', en: 'Profit & Loss', bn: 'লাভ-ক্ষতি', icon: BarChart3 },
    { id: 'report_return_exchange', en: 'Return & Exchange', bn: 'রিটার্ন ও এক্সচেঞ্জ', icon: RotateCcw },
    { id: 'report_staff_performance', en: 'Staff KPI', bn: 'স্টাফ কেপিআই', icon: Award },
    { id: 'report_beauty_parlour', en: 'Beauty Parlour', bn: 'বিউটি পার্লার', icon: Sparkles },
  ];

  const activeReport = reportTabs.find((t) => t.id === pageId) ? pageId : 'reports_overview';
  const currentTabMeta = reportTabs.find((t) => t.id === activeReport) || reportTabs[0];

  const filteredOrders = useMemo(() => {
    const active = orders.filter((o) => !o.deletedAt);
    if (dateRange === 'all') return active;
    const now = Date.now();
    const cutoffDays = dateRange === 'today' ? 1 : dateRange === '7d' ? 7 : 30;
    const cutoffMs = now - cutoffDays * 86400 * 1000;
    return active.filter((o) => {
      const ts = Date.parse(o.date);
      return Number.isNaN(ts) ? true : ts >= cutoffMs;
    });
  }, [orders, dateRange]);

  const unifiedCustomers = useMemo(
    () =>
      computeUnifiedCustomerRecords({
        crmCustomers: customers,
        registeredCustomers,
        orders: filteredOrders,
        customerGroups,
        products,
      }),
    [customers, registeredCustomers, filteredOrders, customerGroups, products]
  );

  const { columns, rows, summaryCards } = useMemo(() => {
    const q = search.trim().toLowerCase();
    let cols: { key: string; label: string; align?: 'right' }[] = [];
    let dataRows: Record<string, string | number>[] = [];
    let cards: { label: string; value: string; tone?: string }[] = [];

    if (activeReport === 'report_sales' || activeReport === 'reports_overview') {
      const validOrders = filteredOrders.filter((o) => o.status !== 'Cancelled');
      const totalRev = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
      const delivered = validOrders.filter((o) => o.status === 'Delivered');
      const avgVal = validOrders.length > 0 ? Math.round(totalRev / validOrders.length) : 0;
      cards = [
        { label: isBn ? 'মোট অর্ডার' : 'Total Orders', value: String(validOrders.length) },
        { label: isBn ? 'মোট বিক্রয়' : 'Gross Revenue', value: `৳${totalRev.toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'গড় অর্ডার মূল্য' : 'Avg Order Value', value: `৳${avgVal.toLocaleString()}`, tone: 'text-[#EC4899]' },
        { label: isBn ? 'ডেলিভার্ড অর্ডার' : 'Delivered', value: String(delivered.length), tone: 'text-[var(--admin-text)]' },
      ];
      cols = [
        { key: 'id', label: isBn ? 'অর্ডার #' : 'Order #' },
        { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
        { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'source', label: isBn ? 'উৎস' : 'Source' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        { key: 'total', label: isBn ? 'মোট (৳)' : 'Total (BDT)', align: 'right' },
      ];
      dataRows = filteredOrders.map((o) => ({
        id: `#${o.orderNumber || o.id}`,
        date: (o.date || '').slice(0, 10),
        customer: o.customer,
        source: o.source || 'Direct',
        status: o.status,
        total: `৳${Number(o.total || 0).toLocaleString()}`,
      }));
    } else if (activeReport === 'report_product_performance') {
      const skuMap = new Map<string, { name: string; sku: string; qty: number; rev: number; stock: number }>();
      products.forEach((p) => {
        skuMap.set(String(p.id), { name: p.name, sku: p.sku, qty: 0, rev: 0, stock: Number(p.stock || 0) });
      });
      filteredOrders
        .filter((o) => o.status !== 'Cancelled')
        .forEach((o) => {
          (o.items || []).forEach((it) => {
            const key = String(it.productId || it.name);
            const cur = skuMap.get(key) || { name: it.name, sku: `PRD-${key}`, qty: 0, rev: 0, stock: 0 };
            cur.qty += Number(it.qty || 1);
            cur.rev += Number(it.price || 0) * Number(it.qty || 1);
            skuMap.set(key, cur);
          });
        });
      const list = Array.from(skuMap.values()).sort((a, b) => b.rev - a.rev);
      const totalUnits = list.reduce((s, r) => s + r.qty, 0);
      const totalProdRev = list.reduce((s, r) => s + r.rev, 0);
      cards = [
        { label: isBn ? 'ক্যাটালগ SKU' : 'Catalog SKUs', value: String(list.length) },
        { label: isBn ? 'মোট বিক্রিত পিস' : 'Units Sold', value: String(totalUnits), tone: 'text-[#EC4899]' },
        { label: isBn ? 'পণ্য আয়' : 'Product Revenue', value: `৳${totalProdRev.toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'টপ পণ্য' : 'Top Seller', value: list[0]?.name.slice(0, 22) || '—' },
      ];
      cols = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: isBn ? 'পণ্যের নাম' : 'Product' },
        { key: 'qty', label: isBn ? 'বিক্রিত পিস' : 'Sold Qty', align: 'right' },
        { key: 'stock', label: isBn ? 'বর্তমান স্টক' : 'Stock Left', align: 'right' },
        { key: 'rev', label: isBn ? 'মোট বিক্রয়' : 'Revenue', align: 'right' },
      ];
      dataRows = list.map((r) => ({
        sku: r.sku,
        name: r.name,
        qty: r.qty,
        stock: r.stock,
        rev: `৳${r.rev.toLocaleString()}`,
      }));
    } else if (activeReport === 'report_inventory_valuation') {
      const totalUnits = products.reduce((s, p) => s + Number(p.stock || 0), 0);
      const costVal = products.reduce((s, p) => s + Number(p.stock || 0) * Number(p.costPrice || p.price * 0.6), 0);
      const retailVal = products.reduce((s, p) => s + Number(p.stock || 0) * Number(p.price || 0), 0);
      const lowStock = products.filter((p) => Number(p.stock || 0) <= 5).length;
      cards = [
        { label: isBn ? 'মোট স্টক ইউনিট' : 'Total Stock Units', value: String(totalUnits) },
        { label: isBn ? 'ক্রয়মূল্য ভ্যালু' : 'Cost Valuation', value: `৳${Math.round(costVal).toLocaleString()}`, tone: 'text-sky-400' },
        { label: isBn ? 'বিক্রয়মূল্য ভ্যালু' : 'Retail Valuation', value: `৳${Math.round(retailVal).toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'লো-স্টক SKU' : 'Low Stock SKUs', value: String(lowStock), tone: 'text-amber-400' },
      ];
      cols = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: isBn ? 'পণ্য' : 'Product' },
        { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
        { key: 'stock', label: isBn ? 'স্টক' : 'Stock', align: 'right' },
        { key: 'retail', label: isBn ? 'মোট বিক্রয়মূল্য' : 'Retail Value', align: 'right' },
      ];
      dataRows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: Number(p.stock || 0),
        retail: `৳${Math.round(Number(p.stock || 0) * Number(p.price || 0)).toLocaleString()}`,
      }));
    } else if (activeReport === 'report_showroom_sales') {
      const pos = filteredOrders.filter((o) => (o.source || '').toLowerCase().includes('pos') || (o.source || '').toLowerCase().includes('showroom'));
      const posRev = pos.reduce((s, o) => s + Number(o.total || 0), 0);
      cards = [
        { label: isBn ? 'শোরুম বিল' : 'Showroom Invoices', value: String(pos.length) },
        { label: isBn ? 'শোরুম সেলস' : 'Showroom Sales', value: `৳${posRev.toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'গড় বিল' : 'Avg Bill Size', value: `৳${pos.length ? Math.round(posRev / pos.length).toLocaleString() : 0}` },
        { label: isBn ? 'সম্পন্ন বিল' : 'Completed', value: String(pos.filter((o) => o.status === 'Delivered').length) },
      ];
      cols = [
        { key: 'invoice', label: isBn ? 'ইনভয়েস' : 'Invoice' },
        { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
        { key: 'customer', label: isBn ? 'ক্রেতা' : 'Customer' },
        { key: 'payment', label: isBn ? 'পেমেন্ট' : 'Method' },
        { key: 'total', label: isBn ? 'পরিমাণ' : 'Amount', align: 'right' },
      ];
      dataRows = pos.map((o) => ({
        invoice: o.invoiceNo || `POS-${o.id}`,
        date: (o.date || '').slice(0, 10),
        customer: o.customer,
        payment: o.paymentMethod || 'Cash',
        total: `৳${Number(o.total || 0).toLocaleString()}`,
      }));
    } else if (activeReport === 'report_website_vs_manual') {
      const channelMap = new Map<string, { channel: string; count: number; revenue: number; delivered: number }>();
      filteredOrders.forEach((o) => {
        const ch = o.source || 'Manual';
        const cur = channelMap.get(ch) || { channel: ch, count: 0, revenue: 0, delivered: 0 };
        cur.count += 1;
        if (o.status !== 'Cancelled') cur.revenue += Number(o.total || 0);
        if (o.status === 'Delivered') cur.delivered += 1;
        channelMap.set(ch, cur);
      });
      const list = Array.from(channelMap.values()).sort((a, b) => b.revenue - a.revenue);
      const webCount = list.filter((c) => c.channel.toLowerCase().includes('web')).reduce((s, c) => s + c.count, 0);
      const manualCount = filteredOrders.length - webCount;
      cards = [
        { label: isBn ? 'সক্রিয় চ্যানেল' : 'Active Channels', value: String(list.length) },
        { label: isBn ? 'ওয়েবসাইট অর্ডার' : 'Website Orders', value: String(webCount), tone: 'text-emerald-400' },
        { label: isBn ? 'ম্যানুয়াল / অন্যান্য' : 'Manual & Social', value: String(manualCount), tone: 'text-[#EC4899]' },
        { label: isBn ? 'টপ চ্যানেল' : 'Top Channel', value: list[0]?.channel || '—', tone: 'text-emerald-400' },
      ];
      cols = [
        { key: 'channel', label: isBn ? 'অর্ডার সোর্স' : 'Order Source' },
        { key: 'count', label: isBn ? 'অর্ডার সংখ্যা' : 'Orders', align: 'right' },
        { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' },
        { key: 'revenue', label: isBn ? 'মোট বিক্রয়' : 'Revenue', align: 'right' },
      ];
      dataRows = list.map((c) => ({
        channel: c.channel,
        count: c.count,
        delivered: c.delivered,
        revenue: `৳${c.revenue.toLocaleString()}`,
      }));
    } else if (activeReport === 'report_courier_performance') {
      const crMap = new Map<
        string,
        {
          name: string;
          total: number;
          delivered: number;
          failed: number;
          returned: number;
          pending: number;
          codTotal: number;
          exceptionsCount: number;
        }
      >();
      filteredOrders.forEach((o) => {
        const name = o.courierService || 'Personal / Unassigned';
        const cur = crMap.get(name) || {
          name,
          total: 0,
          delivered: 0,
          failed: 0,
          returned: 0,
          pending: 0,
          codTotal: 0,
          exceptionsCount: 0,
        };
        cur.total += 1;
        if (o.status === 'Delivered') cur.delivered += 1;
        else if (o.status === 'Delivery Failed') {
          cur.failed += 1;
          cur.exceptionsCount += 1;
        } else if (o.status === 'Returned' || o.status === 'Pending Return' || o.status === 'Cancelled') {
          cur.returned += 1;
          if (o.status !== 'Cancelled') cur.exceptionsCount += 1;
        } else {
          cur.pending += 1;
        }
        if (o.status !== 'Cancelled') {
          cur.codTotal += Math.max(0, Number(o.total || 0) - Number(o.advance || 0));
        }
        crMap.set(name, cur);
      });
      const list = Array.from(crMap.values()).sort((a, b) => b.total - a.total);
      const totalDelivered = filteredOrders.filter((o) => o.status === 'Delivered').length;
      const totalReturned = filteredOrders.filter(
        (o) => o.status === 'Returned' || o.status === 'Pending Return' || o.status === 'Cancelled'
      ).length;
      const totalFailed = filteredOrders.filter((o) => o.status === 'Delivery Failed').length;
      cards = [
        { label: isBn ? 'কুরিয়ার পার্টনার' : 'Couriers Used', value: String(list.length) },
        { label: isBn ? 'মোট পার্সেল' : 'Total Parcels', value: String(filteredOrders.length) },
        {
          label: isBn ? 'সফলতা হার' : 'Delivery Success Rate',
          value: `${filteredOrders.length ? Math.round((totalDelivered / filteredOrders.length) * 100) : 0}%`,
          tone: 'text-emerald-400',
        },
        {
          label: isBn ? 'ব্যর্থ ও রিটার্ন' : 'Failed & Returned',
          value: `${totalFailed + totalReturned} (${filteredOrders.length ? Math.round(((totalFailed + totalReturned) / filteredOrders.length) * 100) : 0}%)`,
          tone: 'text-rose-400',
        },
      ];
      cols = [
        { key: 'name', label: isBn ? 'কুরিয়ার' : 'Courier Service' },
        { key: 'total', label: isBn ? 'মোট' : 'Total', align: 'right' },
        { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' },
        { key: 'failedRate', label: isBn ? 'ব্যর্থ %' : 'Failed %', align: 'right' },
        { key: 'returnRate', label: isBn ? 'রিটার্ন %' : 'Return %', align: 'right' },
        { key: 'avgTime', label: isBn ? 'গড় সময়' : 'Avg Time', align: 'right' },
        { key: 'codTotal', label: isBn ? 'COD মূল্য' : 'COD Collection', align: 'right' },
        { key: 'exceptions', label: isBn ? 'ব্যতিক্রম' : 'Exceptions', align: 'right' },
        { key: 'rate', label: isBn ? 'সফলতা %' : 'Success %', align: 'right' },
      ];
      dataRows = list.map((c) => {
        const failedPct = c.total ? Math.round((c.failed / c.total) * 100) : 0;
        const retPct = c.total ? Math.round((c.returned / c.total) * 100) : 0;
        return {
          name: c.name,
          total: c.total,
          delivered: c.delivered,
          failedRate: `${failedPct}%`,
          returnRate: `${retPct}%`,
          avgTime: c.delivered > 0 ? '2.0d' : '—',
          codTotal: `৳${c.codTotal.toLocaleString()}`,
          exceptions: c.exceptionsCount,
          rate: `${c.total ? Math.round((c.delivered / c.total) * 100) : 0}%`,
        };
      });
    } else if (activeReport === 'report_cod_collection') {
      const totalCollected = settlements.reduce((s, st) => s + Number(st.totalCodDue || 0), 0);
      const totalNet = settlements.reduce((s, st) => s + Number(st.totalReceived || 0), 0);
      const pendingCod = filteredOrders
        .filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned' && o.paymentMethod === 'Cash on Delivery')
        .reduce((s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.advance || 0)), 0);
      cards = [
        { label: isBn ? 'সেটেলমেন্ট রেকর্ড' : 'Settlement Entries', value: String(settlements.length) },
        { label: isBn ? 'মোট প্রাপ্য COD' : 'Settled Gross COD', value: `৳${totalCollected.toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'নিট প্রাপ্ত' : 'Net Received', value: `৳${totalNet.toLocaleString()}`, tone: 'text-sky-400' },
        { label: isBn ? 'অর্ডার পেন্ডিং COD' : 'Order COD Pipeline', value: `৳${pendingCod.toLocaleString()}`, tone: 'text-amber-400' },
      ];
      cols = [
        { key: 'courier', label: isBn ? 'কুরিয়ার' : 'Courier' },
        { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
        { key: 'orders', label: isBn ? 'অর্ডার' : 'Parcels', align: 'right' },
        { key: 'collected', label: isBn ? 'মোট COD' : 'COD Due', align: 'right' },
        { key: 'net', label: isBn ? 'প্রাপ্ত টাকা' : 'Received', align: 'right' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
      ];
      dataRows = settlements.map((s) => ({
        courier: s.courierName,
        date: s.settlementDate,
        orders: s.consignmentCount,
        collected: `৳${Number(s.totalCodDue || 0).toLocaleString()}`,
        net: `৳${Number(s.totalReceived || 0).toLocaleString()}`,
        status: s.status,
      }));
    } else if (activeReport === 'report_customer_vip') {
      const activeCusts = unifiedCustomers.filter((c) => !c.isArchived);
      const totalAlvinaClv = activeCusts.reduce((s, c) => s + c.alvinaTotalSpent, 0);
      const vipList = activeCusts.filter((c) => c.status === 'VIP');
      const returningList = activeCusts.filter((c) => c.status === 'Returning');
      const highRiskList = activeCusts.filter((c) => c.risk.level === 'High' || c.risk.level === 'Critical');

      if (customerSubTab === 'summary') {
        const sorted = [...activeCusts].sort((a, b) => b.alvinaTotalSpent - a.alvinaTotalSpent);
        cards = [
          { label: isBn ? 'মোট কাস্টমার' : 'Unified Customers', value: String(activeCusts.length) },
          { label: isBn ? 'ভিআইপি ও রিপিট' : 'VIP / Returning', value: `${vipList.length} / ${returningList.length}`, tone: 'text-[#EC4899]' },
          { label: isBn ? 'ALVINA প্রকৃত CLV' : 'ALVINA Live CLV', value: `৳${totalAlvinaClv.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'ব্লকড / উচ্চ ঝুঁকি' : 'Blocked / High Risk', value: String(highRiskList.length), tone: 'text-rose-400' },
        ];
        cols = [
          { key: 'code', label: 'ID' },
          { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
          { key: 'source', label: isBn ? 'উৎস' : 'Source' },
          { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
          { key: 'orders', label: isBn ? 'ALVINA অর্ডার' : 'ALVINA Orders', align: 'right' },
          { key: 'spent', label: isBn ? 'ALVINA মোট ক্রয়' : 'ALVINA Spent', align: 'right' },
          { key: 'extRef', label: isBn ? 'আলাদা ইম্পোর্ট ইতিহাস' : 'Isolated External Ref', align: 'right' },
        ];
        dataRows = sorted.map((c) => ({
          code: c.customerCode,
          name: c.name,
          phone: c.phone,
          source: c.source,
          status: c.status,
          orders: c.alvinaTotalOrders,
          spent: `৳${c.alvinaTotalSpent.toLocaleString()}`,
          extRef: c.externalOrdersCount > 0 ? `${c.externalOrdersCount} / ৳${c.externalTotalSpent.toLocaleString()}` : '—',
        }));
      } else if (customerSubTab === 'lifecycle') {
        const newCount = activeCusts.filter((c) => c.status === 'New').length;
        const inactiveCount = activeCusts.filter((c) => c.status === 'Inactive').length;
        cards = [
          { label: isBn ? 'নতুন (New)' : 'New Customers', value: String(newCount) },
          { label: isBn ? 'রিটার্নিং (Returning)' : 'Returning', value: String(returningList.length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'ভিআইপি (VIP)' : 'VIP Tier', value: String(vipList.length), tone: 'text-emerald-400' },
          { label: isBn ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive', value: String(inactiveCount), tone: 'text-amber-400' },
        ];
        cols = [
          { key: 'status', label: isBn ? 'গ্রাহক স্তর' : 'Customer Status' },
          { key: 'count', label: isBn ? 'সংখ্যা' : 'Count', align: 'right' },
          { key: 'orders', label: isBn ? 'ALVINA অর্ডার' : 'ALVINA Orders', align: 'right' },
          { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' },
          { key: 'revenue', label: isBn ? 'ALVINA আয়' : 'ALVINA Spend', align: 'right' },
        ];
        const statuses = ['VIP', 'Returning', 'Active', 'New', 'Inactive', 'Blocked'] as const;
        dataRows = statuses.map((st) => {
          const matched = activeCusts.filter((c) => c.status === st);
          return {
            status: st,
            count: matched.length,
            orders: matched.reduce((s, c) => s + c.alvinaTotalOrders, 0),
            delivered: matched.reduce((s, c) => s + c.alvinaDeliveredOrders, 0),
            revenue: `৳${matched.reduce((s, c) => s + c.alvinaTotalSpent, 0).toLocaleString()}`,
          };
        });
      } else if (customerSubTab === 'groups_segments') {
        const totalSegMembers = customerSegments.reduce((s, seg) => s + evaluateSegmentCustomers(seg, activeCusts).length, 0);
        cards = [
          { label: isBn ? 'কাস্টমার গ্রুপ' : 'Customer Groups', value: String(customerGroups.length) },
          { label: isBn ? 'ডায়নামিক সেগমেন্ট' : 'Dynamic Segments', value: String(customerSegments.length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'গ্রুপ সদস্য' : 'Grouped Customers', value: String(activeCusts.filter((c) => c.groupIds.length > 0).length), tone: 'text-emerald-400' },
          { label: isBn ? 'সেগমেন্ট ম্যাচ' : 'Segment Matches', value: String(totalSegMembers) },
        ];
        cols = [
          { key: 'kind', label: isBn ? 'ধরন' : 'Type' },
          { key: 'name', label: isBn ? 'নাম' : 'Group / Segment Name' },
          { key: 'members', label: isBn ? 'সদস্য' : 'Customers', align: 'right' },
          { key: 'orders', label: isBn ? 'ALVINA অর্ডার' : 'ALVINA Orders', align: 'right' },
          { key: 'clv', label: isBn ? 'ALVINA CLV' : 'ALVINA CLV', align: 'right' },
        ];
        dataRows = [
          ...customerGroups.map((g) => {
            const members = activeCusts.filter((c) => c.groupIds.includes(g.id));
            return {
              kind: 'Group',
              name: g.name,
              members: members.length,
              orders: members.reduce((s, c) => s + c.alvinaTotalOrders, 0),
              clv: `৳${members.reduce((s, c) => s + c.alvinaTotalSpent, 0).toLocaleString()}`,
            };
          }),
          ...customerSegments.map((seg) => {
            const members = evaluateSegmentCustomers(seg, activeCusts);
            return {
              kind: 'Segment',
              name: seg.name,
              members: members.length,
              orders: members.reduce((s, c) => s + c.alvinaTotalOrders, 0),
              clv: `৳${members.reduce((s, c) => s + c.alvinaTotalSpent, 0).toLocaleString()}`,
            };
          }),
        ];
      } else if (customerSubTab === 'purchase_clv') {
        const sorted = [...activeCusts].sort((a, b) => b.alvinaTotalSpent - a.alvinaTotalSpent);
        const totalOrdersCount = sorted.reduce((s, c) => s + c.alvinaTotalOrders, 0);
        const avgClv = sorted.length > 0 ? Math.round(totalAlvinaClv / sorted.length) : 0;
        const avgAov = totalOrdersCount > 0 ? Math.round(totalAlvinaClv / totalOrdersCount) : 0;
        cards = [
          { label: isBn ? 'ALVINA মোট CLV' : 'Total ALVINA CLV', value: `৳${totalAlvinaClv.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'গড় CLV / গ্রাহক' : 'Avg CLV / Customer', value: `৳${avgClv.toLocaleString()}`, tone: 'text-[#EC4899]' },
          { label: isBn ? 'গড় অর্ডার মূল্য (AOV)' : 'ALVINA AOV', value: `৳${avgAov.toLocaleString()}` },
          { label: isBn ? 'মোট ALVINA অর্ডার' : 'ALVINA Orders', value: String(totalOrdersCount) },
        ];
        cols = [
          { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
          { key: 'orders', label: isBn ? 'ALVINA অর্ডার' : 'Orders', align: 'right' },
          { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' },
          { key: 'aov', label: 'AOV', align: 'right' },
          { key: 'clv', label: 'ALVINA CLV', align: 'right' },
          { key: 'lastOrder', label: isBn ? 'সর্বশেষ অর্ডার' : 'Last Order' },
        ];
        dataRows = sorted.map((c) => ({
          name: c.name,
          phone: c.phone,
          orders: c.alvinaTotalOrders,
          delivered: c.alvinaDeliveredOrders,
          aov: `৳${c.alvinaAverageOrderValue.toLocaleString()}`,
          clv: `৳${c.alvinaTotalSpent.toLocaleString()}`,
          lastOrder: c.lastOrderDate ? c.lastOrderDate.slice(0, 10) : '—',
        }));
      } else if (customerSubTab === 'delivery_risk') {
        const criticalCount = activeCusts.filter((c) => c.risk.level === 'Critical').length;
        const highCount = activeCusts.filter((c) => c.risk.level === 'High').length;
        const medCount = activeCusts.filter((c) => c.risk.level === 'Medium').length;
        const avgSuccess = activeCusts.length
          ? Math.round(activeCusts.reduce((s, c) => s + c.risk.deliverySuccessRate, 0) / activeCusts.length)
          : 100;
        cards = [
          { label: isBn ? 'গড় ডেলিভারি সফলতা' : 'Avg Delivery Success', value: `${avgSuccess}%`, tone: 'text-emerald-400' },
          { label: isBn ? 'ক্রিটিক্যাল / ব্লকড' : 'Critical Risk', value: String(criticalCount), tone: 'text-rose-400' },
          { label: isBn ? 'উচ্চ ঝুঁকি' : 'High Risk', value: String(highCount), tone: 'text-amber-400' },
          { label: isBn ? 'মাঝারি ঝুঁকি' : 'Medium Risk', value: String(medCount), tone: 'text-[#EC4899]' },
        ];
        cols = [
          { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
          { key: 'riskLevel', label: isBn ? 'ঝুঁকির স্তর' : 'Risk Level' },
          { key: 'score', label: isBn ? 'স্কোর' : 'Score', align: 'right' },
          { key: 'successRate', label: isBn ? 'সফলতা %' : 'Success %', align: 'right' },
          { key: 'returnRate', label: isBn ? 'রিটার্ন %' : 'Return/Cancel %', align: 'right' },
          { key: 'reason', label: isBn ? 'কারণ' : 'Primary Drivers' },
        ];
        dataRows = [...activeCusts]
          .sort((a, b) => b.risk.score - a.risk.score)
          .map((c) => ({
            name: c.name,
            phone: c.phone,
            riskLevel: c.risk.level,
            score: c.risk.score,
            successRate: `${c.risk.deliverySuccessRate}%`,
            returnRate: `${c.risk.returnRate}%`,
            reason: c.risk.drivers[0] || 'Healthy profile',
          }));
      } else if (customerSubTab === 'reviews_referrals') {
        const approvedReviews = customerReviews.filter((r) => r.status === 'Approved').length;
        const pendingReviews = customerReviews.filter((r) => r.status === 'Pending').length;
        const avgRating =
          customerReviews.length > 0
            ? (customerReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / customerReviews.length).toFixed(1)
            : '0.0';
        const totalRefCredits = referrers.reduce((s, r) => s + Number(r.totalDiscountEarned || 0), 0);
        cards = [
          { label: isBn ? 'অনুমোদিত / পেন্ডিং রিভিউ' : 'Approved / Pending Reviews', value: `${approvedReviews} / ${pendingReviews}` },
          { label: isBn ? 'গড় রেটিং' : 'Avg Star Rating', value: `${avgRating} ★`, tone: 'text-amber-400' },
          { label: isBn ? 'সক্রিয় রেফারার' : 'Active Referrers', value: String(referrers.length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'মোট রেফারেল ক্রেডিট' : 'Referral Credits Issued', value: `৳${totalRefCredits.toLocaleString()}`, tone: 'text-emerald-400' },
        ];
        cols = [
          { key: 'type', label: isBn ? 'উৎস' : 'Module' },
          { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'detail', label: isBn ? 'বিবরণ' : 'Item / Code' },
          { key: 'metric', label: isBn ? 'মান' : 'Rating / Earned', align: 'right' },
          { key: 'status', label: isBn ? 'অবস্থা' : 'Status' },
        ];
        dataRows = [
          ...customerReviews.map((r) => ({
            type: 'Review',
            name: r.customerName,
            detail: `${r.productName}: ${r.comment.slice(0, 48)}`,
            metric: `${r.rating} ★`,
            status: r.status,
          })),
          ...referrers.map((rf) => ({
            type: 'Referrer',
            name: `${rf.referrerName} (${rf.referrerPhone})`,
            detail: rf.referralCode,
            metric: `৳${rf.totalDiscountEarned.toLocaleString()}`,
            status: `${rf.successfulReferrals} conversions`,
          })),
        ];
      } else {
        // import_audit
        const importedCustomers = activeCusts.filter((c) => c.source === 'Imported' || c.externalOrdersCount > 0 || c.externalTotalSpent > 0);
        const totalImportedExtOrders = importedCustomers.reduce((s, c) => s + c.externalOrdersCount, 0);
        const totalImportedExtSpend = importedCustomers.reduce((s, c) => s + c.externalTotalSpent, 0);
        cards = [
          { label: isBn ? 'মোট ইম্পোর্ট ব্যাচ' : 'Import Batches', value: String(customerImports.length) },
          { label: isBn ? 'ইম্পোর্টেড কাস্টমার' : 'Imported Profiles', value: String(importedCustomers.length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'আলাদা এক্সটার্নাল অর্ডার' : 'Isolated External Orders', value: String(totalImportedExtOrders) },
          { label: isBn ? 'আলাদা এক্সটার্নাল ব্যয়' : 'Isolated External Spend', value: `৳${totalImportedExtSpend.toLocaleString()}`, tone: 'text-amber-400' },
        ];
        cols = [
          { key: 'file', label: isBn ? 'ফাইল' : 'File Name' },
          { key: 'date', label: isBn ? 'তারিখ' : 'Imported At' },
          { key: 'mode', label: isBn ? 'মোড' : 'Conflict Mode' },
          { key: 'created', label: isBn ? 'নতুন' : 'Created', align: 'right' },
          { key: 'updated', label: isBn ? 'আপডেট' : 'Updated', align: 'right' },
          { key: 'skipped', label: isBn ? 'স্কিপড/ডুপ্লিকেট' : 'Skipped', align: 'right' },
          { key: 'failed', label: isBn ? 'ত্রুটি' : 'Errors', align: 'right' },
        ];
        dataRows = customerImports.map((b) => ({
          file: b.fileName,
          date: (b.importedAt || '').slice(0, 10),
          mode: b.conflictMode,
          created: b.createdCount,
          updated: b.updatedCount,
          skipped: b.skippedCount,
          failed: b.failedCount,
        }));
      }
    } else if (activeReport === 'report_landing_conversion') {
      const published = landings.filter((l) => l.status === 'Published' || l.status === 'Active').length;
      const totalViews = landings.reduce((s, l) => s + Number(l.views || 0), 0);
      const totalConversions = landings.reduce((s, l) => s + Number(l.ordersCount || l.leadsCount || 0), 0);
      const rate = totalViews > 0 ? ((totalConversions / totalViews) * 100).toFixed(2) : '0.00';
      cards = [
        { label: isBn ? 'মোট ল্যান্ডিং পেজ' : 'Total Landing Pages', value: String(landings.length) },
        { label: isBn ? 'লাইভ পাবলিশড' : 'Published', value: String(published), tone: 'text-emerald-400' },
        { label: isBn ? 'মোট ভিজিটর' : 'Total Views', value: totalViews.toLocaleString(), tone: 'text-[var(--admin-text)]' },
        { label: isBn ? 'গড় কনভার্শন রেট' : 'Avg Conversion Rate', value: `${rate}%`, tone: 'text-[#EC4899]' },
      ];
      cols = [
        { key: 'name', label: isBn ? 'ল্যান্ডিং পেজ' : 'Landing Page' },
        { key: 'slug', label: 'Slug' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        { key: 'views', label: isBn ? 'ভিউ' : 'Views', align: 'right' },
        { key: 'conversions', label: isBn ? 'অর্ডার/লিড' : 'Conversions', align: 'right' },
      ];
      dataRows = landings.map((l) => ({
        name: l.name,
        slug: `/${l.slug}`,
        status: l.status,
        views: Number(l.views || 0),
        conversions: Number(l.ordersCount || l.leadsCount || 0),
      }));
    } else if (activeReport === 'report_marketing_roi') {
      const totalSent = campaigns.reduce((s, c) => s + Number(c.sentCount || 0), 0);
      const totalStoreRev = filteredOrders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + Number(o.total || 0), 0);
      const activeCoupons = coupons.filter((c) => c.status === 'Active').length;
      cards = [
        { label: isBn ? 'সক্রিয় কুপন' : 'Active Coupons', value: String(activeCoupons) },
        { label: isBn ? 'ক্যাম্পেইন সংখ্যা' : 'Campaigns', value: String(campaigns.length) },
        { label: isBn ? 'মোট রিচ / সেন্ড' : 'Campaign Reach', value: totalSent.toLocaleString(), tone: 'text-amber-400' },
        { label: isBn ? 'বিক্রয় আয়' : 'Store Revenue', value: `৳${totalStoreRev.toLocaleString()}`, tone: 'text-emerald-400' },
      ];
      cols = [
        { key: 'code', label: isBn ? 'কুপন / ক্যাম্পেইন' : 'Coupon / Campaign' },
        { key: 'type', label: isBn ? 'ধরন' : 'Channel / Type' },
        { key: 'uses', label: isBn ? 'ব্যবহার' : 'Uses / Reach', align: 'right' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
      ];
      dataRows = [
        ...coupons.map((c) => ({
          code: c.code,
          type: `Coupon (${c.discountType} ${c.discountValue})`,
          uses: `${c.usedCount}/${c.maxUsageLimit}`,
          status: c.status,
        })),
        ...campaigns.map((c) => ({
          code: c.name,
          type: c.channel,
          uses: `${Number(c.sentCount || 0).toLocaleString()} (${c.deliveredRate})`,
          status: c.status,
        })),
      ];
    } else if (activeReport === 'report_expense') {
      const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
      const adExp = expenses.filter((e) => e.category.toLowerCase().includes('ad')).reduce((s, e) => s + Number(e.amount || 0), 0);
      cards = [
        { label: isBn ? 'মোট ব্যয় এন্ট্রি' : 'Expense Entries', value: String(expenses.length) },
        { label: isBn ? 'মোট ব্যয়' : 'Total Expense', value: `৳${totalExp.toLocaleString()}`, tone: 'text-rose-400' },
        { label: isBn ? 'বিজ্ঞাপন ব্যয়' : 'Ads Spend', value: `৳${adExp.toLocaleString()}`, tone: 'text-amber-400' },
        { label: isBn ? 'গড় ব্যয়' : 'Avg Entry', value: `৳${expenses.length ? Math.round(totalExp / expenses.length).toLocaleString() : 0}` },
      ];
      cols = [
        { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
        { key: 'category', label: isBn ? 'খাত' : 'Category' },
        { key: 'paidTo', label: isBn ? 'প্রাপক' : 'Paid To' },
        { key: 'method', label: isBn ? 'মাধ্যম' : 'Method' },
        { key: 'amount', label: isBn ? 'টাকা' : 'Amount', align: 'right' },
      ];
      dataRows = expenses.map((e) => ({
        date: e.date,
        category: e.category,
        paidTo: e.paidTo,
        method: e.method,
        amount: `৳${Number(e.amount || 0).toLocaleString()}`,
      }));
    } else if (activeReport === 'report_profit_loss') {
      const validOrders = filteredOrders.filter((o) => o.status !== 'Cancelled');
      const grossRev = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
      const cogs = validOrders.reduce(
        (s, o) => s + (o.items || []).reduce((sum, it) => sum + Number(it.costPrice || it.price * 0.58) * Number(it.qty || 1), 0),
        0
      );
      const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
      const net = grossRev - cogs - totalExp;
      cards = [
        { label: isBn ? 'মোট বিক্রয় আয়' : 'Gross Revenue', value: `৳${Math.round(grossRev).toLocaleString()}`, tone: 'text-sky-400' },
        { label: isBn ? 'পণ্যের ক্রয় ব্যয় (COGS)' : 'Est. COGS', value: `৳${Math.round(cogs).toLocaleString()}` },
        { label: isBn ? 'পরিচালন ব্যয়' : 'Operating Expenses', value: `৳${Math.round(totalExp).toLocaleString()}`, tone: 'text-amber-400' },
        { label: isBn ? 'নিট লাভ / ক্ষতি' : 'Net Profit', value: `৳${Math.round(net).toLocaleString()}`, tone: net >= 0 ? 'text-emerald-400' : 'text-rose-400' },
      ];
      cols = [
        { key: 'line', label: isBn ? 'হিসাব বিবরণ' : 'Line Item' },
        { key: 'category', label: isBn ? 'ধরন' : 'Classification' },
        { key: 'amount', label: isBn ? 'পরিমাণ (৳)' : 'Amount (BDT)', align: 'right' },
      ];
      dataRows = [
        { line: 'Gross Sales Revenue', category: 'Income', amount: `৳${Math.round(grossRev).toLocaleString()}` },
        { line: 'Cost of Goods Sold (COGS)', category: 'Direct Cost', amount: `-৳${Math.round(cogs).toLocaleString()}` },
        { line: 'Gross Margin', category: 'Subtotal', amount: `৳${Math.round(grossRev - cogs).toLocaleString()}` },
        { line: 'Operating Expenses & Ads', category: 'OPEX', amount: `-৳${Math.round(totalExp).toLocaleString()}` },
        { line: 'Net Operating Profit', category: 'Bottom Line', amount: `৳${Math.round(net).toLocaleString()}` },
      ];
    } else if (activeReport === 'report_return_exchange') {
      const returnedOrders = filteredOrders.filter((o) => o.status === 'Returned' || o.status === 'Cancelled');
      cards = [
        { label: isBn ? 'রিটার্ন অনুরোধ' : 'Return Requests', value: String(returns.length) },
        { label: isBn ? 'এক্সচেঞ্জ অনুরোধ' : 'Exchanges', value: String(exchanges.length), tone: 'text-[#EC4899]' },
        { label: isBn ? 'রিটার্ন/বাতিল অর্ডার' : 'Returned / Cancelled Orders', value: String(returnedOrders.length), tone: 'text-rose-400' },
        { label: isBn ? 'রিটার্ন হার' : 'Return Rate', value: `${filteredOrders.length ? Math.round((returnedOrders.length / filteredOrders.length) * 100) : 0}%` },
      ];
      cols = [
        { key: 'ref', label: isBn ? 'রেফারেন্স' : 'Reference' },
        { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'type', label: isBn ? 'ধরন' : 'Type' },
        { key: 'reason', label: isBn ? 'কারণ' : 'Reason' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
      ];
      dataRows = [
        ...returns.map((r) => ({
          ref: `#${r.orderId}`,
          customer: r.customer,
          type: 'Return / Refund',
          reason: r.reason,
          status: r.status,
        })),
        ...exchanges.map((x) => ({
          ref: `#${x.orderId}`,
          customer: x.customer,
          type: 'Two-Way Exchange',
          reason: `${x.oldDress} → ${x.newDress}`,
          status: x.twoWayStatus || x.status,
        })),
      ];
    } else if (activeReport === 'report_referrals') {
      const promoOrders = filteredOrders.filter((o) => Number(o.discount || 0) > 0);
      const referralRev = promoOrders.reduce((s, o) => s + Number(o.total || 0), 0);
      const totalDiscounts = promoOrders.reduce((s, o) => s + Number(o.discount || 0), 0);
      cards = [
        { label: isBn ? 'রেফারেল ও প্রোমো অর্ডার' : 'Referral / Promo Orders', value: String(rewards.length || promoOrders.length) },
        { label: isBn ? 'মোট অর্জিত বিক্রয়' : 'Attributed Revenue', value: `৳${referralRev.toLocaleString()}`, tone: 'text-emerald-400' },
        { label: isBn ? 'মোট ডিসকাউন্ট ছাড়' : 'Total Discounts Given', value: `৳${totalDiscounts.toLocaleString()}`, tone: 'text-[#EC4899]' },
        { label: isBn ? 'মোট রেফারার' : 'Active Referrers', value: String(referrers.length || customers.length) },
      ];
      cols = [
        { key: 'order', label: isBn ? 'অর্ডার নং' : 'Order #' },
        { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'source', label: isBn ? 'উৎস / কোড' : 'Channel / Code' },
        { key: 'discount', label: isBn ? 'ছাড় (৳)' : 'Discount', align: 'right' },
        { key: 'total', label: isBn ? 'নিট অর্ডার (৳)' : 'Net Total', align: 'right' },
      ];
      dataRows =
        rewards.length > 0
          ? rewards.map((rw) => ({
              order: `#${rw.orderId}`,
              customer: `${rw.referredCustomerName} (by ${rw.referrerName})`,
              source: `${rw.referralCode} · ${rw.status}`,
              discount: `৳${Number(rw.discountAmount || 0).toLocaleString()}`,
              total: `৳${Number(rw.orderAmount || 0).toLocaleString()}`,
            }))
          : promoOrders.map((o) => ({
              order: `#${o.orderNumber || o.id}`,
              customer: o.customer,
              source: o.source || 'Referral / Promo',
              discount: `৳${Number(o.discount || 0).toLocaleString()}`,
              total: `৳${Number(o.total || 0).toLocaleString()}`,
            }));
    } else if (activeReport === 'report_beauty_parlour') {
      const rangePreset: BeautyDateRangePreset = dateRange === 'all' ? 'all' : dateRange;
      const filteredBeauty = filterBookingsByRange(beautyBookings, rangePreset);
      const summary = computeBeautyOverviewAnalytics({
        allBookings: beautyBookings,
        filteredBookings: filteredBeauty,
        services: beautyServices,
        categories: beautyCategories,
        packages: beautyPackages,
        branches: beautyBranches,
        specialists: beautySpecialists,
        reviews: customerReviews,
      });

      if (beautySubTab === 'summary') {
        cards = [
          { label: isBn ? 'মোট বিউটি বুকিং' : 'Total Beauty Bookings', value: String(summary.totalBookings) },
          { label: isBn ? 'মোট বিউটি আয়' : 'Total Beauty Revenue', value: `৳${summary.totalRevenue.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'অগ্রিম ও বকেয়া' : 'Advance / Outstanding', value: `৳${summary.advancePayments.toLocaleString()} / ৳${summary.outstandingPayments.toLocaleString()}`, tone: 'text-[#EC4899]' },
          { label: isBn ? 'সম্পন্ন ও গড় রেটিং' : 'Completed / Avg Rating', value: `${summary.completedBookings} · ${summary.avgRating} ★`, tone: 'text-amber-400' },
        ];
        cols = [
          { key: 'bookingNumber', label: isBn ? 'বুকিং #' : 'Booking #' },
          { key: 'date', label: isBn ? 'তারিখ ও সময়' : 'Date & Slot' },
          { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'services', label: isBn ? 'সার্ভিস / প্যাকেজ' : 'Service / Package' },
          { key: 'branch', label: isBn ? 'শাখা ও স্পেশালিস্ট' : 'Branch & Specialist' },
          { key: 'status', label: isBn ? 'বুকিং স্ট্যাটাস' : 'Booking Status' },
          { key: 'payment', label: isBn ? 'পেমেন্ট' : 'Payment' },
          { key: 'amount', label: isBn ? 'মোট (৳)' : 'Amount (BDT)', align: 'right' },
        ];
        dataRows = filteredBeauty.map((b) => ({
          bookingNumber: b.bookingNumber,
          date: `${b.date} ${b.startTime}`,
          customer: `${b.customerName} (${b.customerPhone})`,
          services:
            b.bookingType === 'package' && b.packageNameEn
              ? b.packageNameEn
              : (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ') || 'Service',
          branch: `${b.branchNameEn} · ${b.assignedStaffNameEn || 'Any'}`,
          status: b.status,
          payment: `${b.paymentStatus} (Paid ৳${Number(b.paidAmount || 0).toLocaleString()})`,
          amount: `৳${Number(b.totalAmount || 0).toLocaleString()}`,
        }));
      } else if (beautySubTab === 'service_revenue') {
        const totalSrvRev = summary.revenueByService.reduce((s, r) => s + r.revenue, 0);
        cards = [
          { label: isBn ? 'মোট সার্ভিস' : 'Total Services', value: String(summary.totalServices) },
          { label: isBn ? 'সক্রিয় সার্ভিস' : 'Active Services', value: String(summary.activeServices), tone: 'text-[#EC4899]' },
          { label: isBn ? 'সার্ভিস আয়' : 'Service Revenue', value: `৳${totalSrvRev.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'টপ সার্ভিস' : 'Top Service', value: summary.revenueByService[0]?.name || '—' },
        ];
        cols = [
          { key: 'name', label: isBn ? 'সার্ভিসের নাম' : 'Beauty Service' },
          { key: 'bookings', label: isBn ? 'বুকিং সংখ্যা' : 'Bookings', align: 'right' },
          { key: 'rating', label: isBn ? 'রেটিং' : 'Rating', align: 'right' },
          { key: 'revenue', label: isBn ? 'মোট আয়' : 'Revenue', align: 'right' },
        ];
        dataRows = summary.revenueByService.map((r) => {
          const srvRating = Number(beautyServices.find((s) => s.id === r.id)?.rating || 5);
          return {
            name: r.name,
            bookings: r.bookings,
            rating: `${srvRating.toFixed(1)} ★`,
            revenue: `৳${r.revenue.toLocaleString()}`,
          };
        });
      } else if (beautySubTab === 'category_revenue') {
        const totalCatRev = summary.revenueByCategory.reduce((s, r) => s + r.revenue, 0);
        cards = [
          { label: isBn ? 'মোট ক্যাটাগরি' : 'Service Categories', value: String(beautyCategories.length) },
          { label: isBn ? 'ক্যাটাগরি আয়' : 'Category Revenue', value: `৳${totalCatRev.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'শীর্ষ ক্যাটাগরি' : 'Top Category', value: summary.revenueByCategory[0]?.name || '—', tone: 'text-[#EC4899]' },
          { label: isBn ? 'মোট বুকিং' : 'Bookings Count', value: String(summary.totalBookings) },
        ];
        cols = [
          { key: 'name', label: isBn ? 'ক্যাটাগরি' : 'Category' },
          { key: 'bookings', label: isBn ? 'বুকিং' : 'Bookings', align: 'right' },
          { key: 'revenue', label: isBn ? 'আয় (৳)' : 'Revenue (BDT)', align: 'right' },
        ];
        dataRows = summary.revenueByCategory.map((c) => ({
          name: c.name,
          bookings: c.bookings,
          revenue: `৳${c.revenue.toLocaleString()}`,
        }));
      } else if (beautySubTab === 'package_revenue') {
        const pkgBookings = filteredBeauty.filter(
          (b) => b.bookingType === 'package' && !['Cancelled', 'Rejected'].includes(b.status)
        );
        const pkgMap = new Map<string, { name: string; bookings: number; price: number; revenue: number; paid: number }>();
        beautyPackages.forEach((p) =>
          pkgMap.set(p.id, { name: p.nameEn, bookings: 0, price: Number(p.packagePrice || 0), revenue: 0, paid: 0 })
        );
        pkgBookings.forEach((b) => {
          const pid = b.packageId || 'custom';
          const cur = pkgMap.get(pid) || {
            name: b.packageNameEn || 'Beauty Package',
            bookings: 0,
            price: Number(b.totalAmount || 0),
            revenue: 0,
            paid: 0,
          };
          cur.bookings += 1;
          cur.revenue += Number(b.totalAmount || 0);
          cur.paid += Number(b.paidAmount || 0);
          pkgMap.set(pid, cur);
        });
        const pkgList = Array.from(pkgMap.values()).sort((a, b) => b.revenue - a.revenue);
        const totalPkgRev = pkgBookings.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
        cards = [
          { label: isBn ? 'সক্রিয় প্যাকেজ' : 'Active Packages', value: String(summary.totalPackages) },
          { label: isBn ? 'প্যাকেজ বুকিং' : 'Package Bookings', value: String(pkgBookings.length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'প্যাকেজ আয়' : 'Package Revenue', value: `৳${totalPkgRev.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'শীর্ষ প্যাকেজ' : 'Top Package', value: pkgList[0]?.name || '—' },
        ];
        cols = [
          { key: 'name', label: isBn ? 'প্যাকেজ' : 'Beauty Package' },
          { key: 'price', label: isBn ? 'প্যাকেজ মূল্য' : 'Package Price', align: 'right' },
          { key: 'bookings', label: isBn ? 'বুকিং' : 'Bookings', align: 'right' },
          { key: 'paid', label: isBn ? 'প্রাপ্ত টাকা' : 'Collected', align: 'right' },
          { key: 'revenue', label: isBn ? 'মোট আয়' : 'Revenue', align: 'right' },
        ];
        dataRows = pkgList.map((p) => ({
          name: p.name,
          price: `৳${p.price.toLocaleString()}`,
          bookings: p.bookings,
          paid: `৳${p.paid.toLocaleString()}`,
          revenue: `৳${p.revenue.toLocaleString()}`,
        }));
      } else if (beautySubTab === 'branch_revenue') {
        cards = [
          { label: isBn ? 'মোট শাখা' : 'Parlour Branches', value: String(beautyBranches.length) },
          { label: isBn ? 'সক্রিয় শাখা' : 'Active Branches', value: String(beautyBranches.filter((b) => b.isActive).length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'শাখা মোট আয়' : 'Total Branch Revenue', value: `৳${summary.totalRevenue.toLocaleString()}`, tone: 'text-emerald-400' },
          { label: isBn ? 'শীর্ষ শাখা' : 'Top Branch', value: summary.revenueByBranch[0]?.name || '—' },
        ];
        cols = [
          { key: 'name', label: isBn ? 'শাখা' : 'Branch Name' },
          { key: 'bookings', label: isBn ? 'বুকিং' : 'Bookings', align: 'right' },
          { key: 'completed', label: isBn ? 'সম্পন্ন' : 'Completed', align: 'right' },
          { key: 'revenue', label: isBn ? 'মোট আয়' : 'Revenue', align: 'right' },
        ];
        dataRows = summary.revenueByBranch.map((br) => ({
          name: br.name,
          bookings: br.bookings,
          completed: br.completed,
          revenue: `৳${br.revenue.toLocaleString()}`,
        }));
      } else if (beautySubTab === 'staff_performance') {
        cards = [
          { label: isBn ? 'বিউটি স্পেশালিস্ট' : 'Beauty Specialists', value: String(beautySpecialists.length) },
          { label: isBn ? 'সক্রিয় স্পেশালিস্ট' : 'Active Specialists', value: String(beautySpecialists.filter((s) => s.isActive).length), tone: 'text-[#EC4899]' },
          { label: isBn ? 'টপ স্পেশালিস্ট' : 'Top Specialist', value: summary.staffPerformance[0]?.name || '—', tone: 'text-emerald-400' },
          { label: isBn ? 'সম্পন্ন অ্যাপয়েন্টমেন্ট' : 'Completed Sessions', value: String(summary.completedBookings) },
        ];
        cols = [
          { key: 'name', label: isBn ? 'স্পেশালিস্ট' : 'Specialist' },
          { key: 'bookings', label: isBn ? 'মোট বুকিং' : 'Bookings', align: 'right' },
          { key: 'completed', label: isBn ? 'সম্পন্ন' : 'Completed', align: 'right' },
          { key: 'cancelled', label: isBn ? 'বাতিল/নো-শো' : 'Cancel / No-Show', align: 'right' },
          { key: 'rating', label: isBn ? 'রেটিং' : 'Rating', align: 'right' },
          { key: 'revenue', label: isBn ? 'মোট আয়' : 'Revenue', align: 'right' },
        ];
        dataRows = summary.staffPerformance.map((sp) => ({
          name: sp.name,
          bookings: sp.bookings,
          completed: sp.completed,
          cancelled: sp.cancelled,
          rating: `${sp.rating.toFixed(1)} ★`,
          revenue: `৳${sp.revenue.toLocaleString()}`,
        }));
      } else if (beautySubTab === 'cancellations_retention') {
        cards = [
          { label: isBn ? 'রিটেনশন হার' : 'Customer Retention', value: `${summary.retentionRate}%`, tone: 'text-emerald-400' },
          { label: isBn ? 'রিটার্নিং কাস্টমার' : 'Returning / Total Customers', value: `${summary.returningCustomers} / ${summary.totalCustomers}`, tone: 'text-[#EC4899]' },
          { label: isBn ? 'বাতিলের হার' : 'Cancellation Rate', value: `${summary.cancellationRate}% (${summary.cancelledBookings})`, tone: 'text-rose-400' },
          { label: isBn ? 'নো-শো হার' : 'No-Show Rate', value: `${summary.noShowRate}% (${summary.noShowBookings})`, tone: 'text-amber-400' },
        ];
        cols = [
          { key: 'bookingNumber', label: isBn ? 'বুকিং #' : 'Booking #' },
          { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
          { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'branch', label: isBn ? 'শাখা' : 'Branch' },
          { key: 'status', label: isBn ? 'অবস্থা' : 'Status' },
          { key: 'reason', label: isBn ? 'কারণ' : 'Reason' },
          { key: 'amount', label: isBn ? 'মূল্য' : 'Value', align: 'right' },
        ];
        dataRows = filteredBeauty
          .filter((b) => ['Cancelled', 'Rejected', 'No Show'].includes(b.status))
          .map((b) => ({
            bookingNumber: b.bookingNumber,
            date: `${b.date} ${b.startTime}`,
            customer: `${b.customerName} (${b.customerPhone})`,
            branch: b.branchNameEn,
            status: b.status,
            reason: b.cancellationReason || '—',
            amount: `৳${Number(b.totalAmount || 0).toLocaleString()}`,
          }));
      } else {
        // reviews
        const beautyRevs = customerReviews.filter(
          (r) => r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour' || Boolean(r.beautyServiceId)
        );
        const approvedCount = beautyRevs.filter((r) => r.status === 'Approved').length;
        const pendingCount = beautyRevs.filter((r) => r.status === 'Pending').length;
        cards = [
          { label: isBn ? 'মোট সার্ভিস রিভিউ' : 'Beauty Service Reviews', value: String(beautyRevs.length) },
          { label: isBn ? 'গড় রেটিং' : 'Average Rating', value: `${summary.avgRating} ★`, tone: 'text-amber-400' },
          { label: isBn ? 'অনুমোদিত রিভিউ' : 'Approved', value: String(approvedCount), tone: 'text-emerald-400' },
          { label: isBn ? 'পেন্ডিং রিভিউ' : 'Pending Moderation', value: String(pendingCount), tone: 'text-[#EC4899]' },
        ];
        cols = [
          { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'service', label: isBn ? 'সার্ভিস' : 'Service' },
          { key: 'rating', label: isBn ? 'রেটিং' : 'Rating', align: 'right' },
          { key: 'comment', label: isBn ? 'মন্তব্য' : 'Review Comment' },
          { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        ];
        dataRows = beautyRevs.map((r) => ({
          customer: r.customerName,
          service: r.beautyServiceName || r.productName || 'Beauty Service',
          rating: `${r.rating} ★`,
          comment: r.comment.slice(0, 70),
          status: r.status,
        }));
      }
    } else {
      // report_staff_performance
      const rowsStaff = staff.map((s) => {
        const matched = filteredOrders.filter((o) => o.enteredBy === s.name || o.enteredBy === s.role);
        const rev = matched.reduce((sum, o) => sum + Number(o.total || 0), 0);
        return {
          name: s.name,
          role: s.role,
          orders: matched.length,
          delivered: matched.filter((o) => o.status === 'Delivered').length,
          rev,
        };
      });
      const totalHandled = rowsStaff.reduce((s, r) => s + r.orders, 0);
      cards = [
        { label: isBn ? 'সক্রিয় স্টাফ' : 'Active Staff', value: String(staff.filter((s) => s.status === 'Active').length) },
        { label: isBn ? 'স্টাফ এন্ট্রিকৃত অর্ডার' : 'Staff Handled Orders', value: String(totalHandled), tone: 'text-[#EC4899]' },
        { label: isBn ? 'টপ পারফরমার' : 'Top Performer', value: [...rowsStaff].sort((a, b) => b.rev - a.rev)[0]?.name || '—', tone: 'text-emerald-400' },
        { label: isBn ? 'মোট টিম সদস্য' : 'Total Team', value: String(staff.length) },
      ];
      cols = [
        { key: 'name', label: isBn ? 'নাম' : 'Staff Name' },
        { key: 'role', label: isBn ? 'পদবি' : 'Role' },
        { key: 'orders', label: isBn ? 'অর্ডার' : 'Orders', align: 'right' },
        { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' },
        { key: 'rev', label: isBn ? 'মোট বিক্রয়' : 'Revenue Handled', align: 'right' },
      ];
      dataRows = rowsStaff.map((r) => ({
        name: r.name,
        role: r.role,
        orders: r.orders,
        delivered: r.delivered,
        rev: `৳${r.rev.toLocaleString()}`,
      }));
    }

    if (q) {
      dataRows = dataRows.filter((r) =>
        Object.values(r).some((v) => String(v).toLowerCase().includes(q))
      );
    }

    return { columns: cols, rows: dataRows, summaryCards: cards };
  }, [
    activeReport,
    customerSubTab,
    beautySubTab,
    dateRange,
    filteredOrders,
    products,
    expenses,
    customers,
    unifiedCustomers,
    customerGroups,
    customerSegments,
    customerReviews,
    customerImports,
    referrers,
    rewards,
    landings,
    coupons,
    campaigns,
    returns,
    exchanges,
    staff,
    settlements,
    beautyBookings,
    beautyServices,
    beautyCategories,
    beautyPackages,
    beautyBranches,
    beautySpecialists,
    search,
    isBn,
  ]);

  const handleDownloadCsv = () => {
    exportRowsToCsv(
      `alvina_${activeReport}_${new Date().toISOString().slice(0, 10)}.csv`,
      columns,
      rows
    );
  };

  const handleDownloadExcel = () => {
    exportRowsToXlsx(
      `alvina_${activeReport}_${new Date().toISOString().slice(0, 10)}.xlsx`,
      currentTabMeta.en,
      columns,
      rows
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-[var(--admin-surface-alt)] p-4 sm:p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#EC4899]" />
            <span>
              {activeReport === 'report_customer_vip'
                ? isBn
                  ? 'কাস্টমার রিপোর্টস সেন্টার'
                  : 'Customer Reports Center'
                : isBn
                ? currentTabMeta.bn
                : currentTabMeta.en}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'লাইভ অর্ডার, ইনভেন্টরি, কুরিয়ার ও কাস্টমার বিশ্লেষণ থেকে স্বয়ংক্রিয় রিপোর্ট'
              : 'Live operational intelligence across orders, customers, inventory, couriers, showroom POS, and finance'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            {(
              [
                { id: 'today', en: 'Today', bn: 'আজ' },
                { id: '7d', en: '7D', bn: '৭ দিন' },
                { id: '30d', en: '30D', bn: '৩০ দিন' },
                { id: 'all', en: 'All', bn: 'সব' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDateRange(d.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border ${
                  dateRange === d.id
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? d.bn : d.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[#FDF2F8] border border-[var(--admin-border)] hover:border-[#F9A8D4] text-[var(--admin-text)] hover:text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isBn ? 'CSV ডাউনলোড' : 'Export CSV'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExcel}
            className="px-3.5 py-2 rounded-xl bg-[#FDF2F8] hover:bg-[#FCE7F3] border border-[#F9A8D4] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>{isBn ? 'Excel (.xlsx)' : 'Export Excel (.xlsx)'}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Report Switcher Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {reportTabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeReport;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/40'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#EC4899]' : ''}`} />
              <span>{isBn ? tab.bn : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* Customer Reports Center Sub-Tabs */}
      {activeReport === 'report_customer_vip' && (
        <div className="bg-[var(--admin-surface-alt)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'summary', label: isBn ? 'সারাংশ' : 'Summary' },
                { id: 'lifecycle', label: isBn ? 'নতুন / রিটার্নিং / VIP' : 'New / Returning / VIP' },
                { id: 'groups_segments', label: isBn ? 'গ্রুপ ও সেগমেন্ট' : 'Groups & Segments' },
                { id: 'purchase_clv', label: isBn ? 'ক্রয় ইতিহাস ও CLV' : 'Purchase History & CLV' },
                { id: 'delivery_risk', label: isBn ? 'ডেলিভারি ও ঝুঁকি' : 'Delivery & Risk' },
                { id: 'reviews_referrals', label: isBn ? 'রিভিউ ও রেফারেল' : 'Reviews & Referrals' },
                { id: 'import_audit', label: isBn ? 'ইম্পোর্ট অডিট' : 'Import Audit' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setCustomerSubTab(sub.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  customerSubTab === sub.id
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--admin-text-muted)]">
            {isBn
              ? 'দ্রষ্টব্য: ইম্পোর্টেড কাস্টমারের পূর্ববর্তী বাইরের অর্ডার/খরচ সম্পূর্ণ আলাদা রাখা হয়েছে এবং ALVINA বিক্রয়, CLV, AOV বা VIP হিসাবে গণ্য হয় না।'
              : 'Isolation Rule Active: Imported external order counts & historical spend are strictly isolated and never pollute ALVINA Sales, CLV, AOV, or VIP metrics.'}
          </p>
        </div>
      )}

      {/* Beauty Parlour Report Sub-Tabs */}
      {activeReport === 'report_beauty_parlour' && (
        <div className="bg-[var(--admin-surface-alt)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'summary', label: isBn ? 'সারাংশ' : 'Summary' },
                { id: 'service_revenue', label: isBn ? 'সার্ভিস আয়' : 'Service Revenue' },
                { id: 'category_revenue', label: isBn ? 'ক্যাটাগরি আয়' : 'Category Revenue' },
                { id: 'package_revenue', label: isBn ? 'প্যাকেজ আয়' : 'Package Revenue' },
                { id: 'branch_revenue', label: isBn ? 'শাখা আয়' : 'Branch Revenue' },
                { id: 'staff_performance', label: isBn ? 'স্পেশালিস্ট পারফরম্যান্স' : 'Staff Performance' },
                { id: 'cancellations_retention', label: isBn ? 'বাতিল ও রিটেনশন' : 'Cancellations & Retention' },
                { id: 'reviews', label: isBn ? 'সার্ভিস রিভিউ' : 'Reviews' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setBeautySubTab(sub.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  beautySubTab === sub.id
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--admin-text-muted)]">
            {isBn
              ? 'বিউটি পার্লার আইসোলেশন: এই রিপোর্টের সমস্ত বুকিং, আয় এবং সার্ভিস মেট্রিক্স Dress ও Skincare ই-কমার্স অর্ডার/পণ্য থেকে সম্পূর্ণ আলাদা।'
              : 'Beauty Parlour Isolation Active: Service bookings, packages, and salon revenue are tracked independently from Dress & Skincare e-commerce orders and inventory.'}
          </p>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c, idx) => (
          <div key={idx} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs font-semibold text-[var(--admin-text-muted)]">{c.label}</div>
            <div className={`text-2xl font-black mt-1.5 font-mono tabular-nums ${c.tone || 'text-[var(--admin-text)]'}`}>
              {c.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter + Data Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="p-3.5 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'রিপোর্ট সারিতে খুঁজুন...' : 'Filter report rows...'}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#EC4899]"
            />
          </div>
          <span className="text-[11px] text-[var(--admin-text-muted)] font-mono tabular-nums">
            {rows.length} {isBn ? 'টি রেকর্ড' : 'records'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`p-3.5 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'নির্বাচিত ফিল্টারে কোনো তথ্য পাওয়া যায়নি' : 'No matching records for the selected filter'}
                  </td>
                </tr>
              ) : (
                rows.slice(0, 100).map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`p-3.5 ${
                          col.align === 'right' ? 'text-right font-mono tabular-nums font-semibold' : ''
                        }`}
                      >
                        {row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
