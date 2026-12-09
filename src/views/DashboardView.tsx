import React, { useEffect, useRef, useState } from 'react';
import {
  Order,
  Merchant,
  PageId,
  OrderStatus,
  Product,
  ProductVariant,
  GuestCartSession,
  CrmCustomer,
  CourierService,
  ApprovalRequest,
  CourierFraudReport,
  ORDER_PIPELINE_ROW_1,
  ORDER_PIPELINE_ROW_2,
} from '../types';
import {
  ShoppingBag,
  ShoppingCart,
  CircleDollarSign,
  Clock,
  Store,
  TrendingUp,
  Package,
  Truck,
  ArrowLeftRight,
  Printer,
  ExternalLink,
  ShieldAlert,
  Layers,
  Sparkles,
  Search,
  Phone,
  MessageSquare,
  Award,
  Activity,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Ruler,
} from 'lucide-react';
import { checkCustomerFraud, normalizeBdPhone } from '../utils/fraudChecker';
import { checkCustomerFraudOnServer } from '../services/api/backendSyncService';
import { isDemoModeActive } from '../utils/storage';
import { normalizeOrderStatus } from '../services/workflow';
import { auditService } from '../services/audit/auditService';
import { WhatsAppChatModal } from '../components/WhatsAppChatModal';
import { Language } from '../types';

interface DashboardViewProps {
  orders: Order[];
  merchants: Merchant[];
  products?: Product[];
  variants?: ProductVariant[];
  guestCartSessions?: GuestCartSession[];
  crmCustomers?: CrmCustomer[];
  couriers?: CourierService[];
  approvals?: ApprovalRequest[];
  onNavigate: (page: PageId) => void;
  onSelectOrderForInvoice: (order: Order) => void;
  onUpdateOrderStatus: (orderId: number, newStatus: OrderStatus, reason?: string) => void;
  onSaveProduct?: (product: Product) => void;
  lang?: Language;
  onToggleLanguage?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  orders,
  merchants,
  products = [],
  variants = [],
  guestCartSessions = [],
  crmCustomers = [],
  couriers = [],
  approvals = [],
  onNavigate,
  onSelectOrderForInvoice,
  onUpdateOrderStatus,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  // Dashboard Summary Switcher (Sales Analytics vs Live Activity Summary)
  const [activeSummaryTab, setActiveSummaryTab] = useState<'sales_analytics' | 'live_activity' | null>(null);

  // Live Dashboard Filter states
  const [timeframe, setTimeframe] = useState<'all' | 'today' | 'tomorrow' | '7days' | '30days'>('all');
  const [selectedCourierFilter, setSelectedCourierFilter] = useState<string>('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [dashboardSearch, setDashboardSearch] = useState<string>('');

  // Inventory per-size filter states
  const [invSearch, setInvSearch] = useState<string>('');
  const [invDivisionFilter, setInvDivisionFilter] = useState<'All' | 'Dress' | 'Skincare'>('All');

  // WhatsApp Chat Modal state
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppPhone, setWhatsAppPhone] = useState('');
  const [whatsAppCustomerName, setWhatsAppCustomerName] = useState('');

  // Live Inline Fraud Checker state
  const [fraudPhoneInput, setFraudPhoneInput] = useState<string>('');
  const [fraudReport, setFraudReport] = useState<CourierFraudReport | null>(null);
  const fraudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fraudQueryRef = useRef<string>('');

  useEffect(() => {
    return () => {
      if (fraudTimerRef.current) clearTimeout(fraudTimerRef.current);
    };
  }, []);

  // Handlers for Live Fraud Check
  const handleFraudPhoneChange = (val: string) => {
    setFraudPhoneInput(val);
    const clean = normalizeBdPhone(val);
    fraudQueryRef.current = clean;
    if (fraudTimerRef.current) {
      clearTimeout(fraudTimerRef.current);
      fraudTimerRef.current = null;
    }

    if (isDemoModeActive()) {
      if (clean.length >= 6) {
        setFraudReport(checkCustomerFraud(clean, crmCustomers));
      } else {
        setFraudReport(null);
      }
      return;
    }

    if (clean.length < 11) {
      setFraudReport(null);
      return;
    }

    fraudTimerRef.current = setTimeout(() => {
      void checkCustomerFraudOnServer(clean).then((res) => {
        if (fraudQueryRef.current !== clean) return;
        if (res.ok && res.report) {
          setFraudReport(res.report);
        } else {
          setFraudReport(null);
        }
      });
    }, 350);
  };

  // Timeframe calculation for dynamic status tracking
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const activeOrders = orders.filter((o) => !o.deletedAt);
  const timeframeOrders = activeOrders.filter((o) => {
    if (timeframe === 'all') return true;
    const orderDate = new Date(o.date);
    const orderDateStr = o.date.slice(0, 10);
    if (timeframe === 'today') return orderDateStr === todayStr;
    if (timeframe === 'tomorrow') {
      return (
        (o.expectedDeliveryDate && o.expectedDeliveryDate.slice(0, 10) === tomorrowStr) ||
        (o.status === 'Preorder' && orderDateStr === todayStr)
      );
    }
    if (timeframe === '7days') return orderDate >= sevenDaysAgo;
    if (timeframe === '30days') return orderDate >= thirtyDaysAgo;
    return true;
  });

  const totalTimeframeOrders = timeframeOrders.length;

  // Sales calculations
  const deliveredSales = timeframeOrders
    .filter((o) => normalizeOrderStatus(o.status) === 'Delivered')
    .reduce((sum, o) => sum + (o.total || 0), 0);

  const totalSalesAll = timeframeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const pendingOrders = timeframeOrders.filter((o) => {
    const st = normalizeOrderStatus(o.status);
    return !['Delivered', 'Cancelled', 'Returned', 'Lost'].includes(st);
  }).length;
  const totalOrders = timeframeOrders.length;

  const statuses: OrderStatus[] = [
    ...(ORDER_PIPELINE_ROW_1.filter((s) => s !== 'All') as OrderStatus[]),
    ...(ORDER_PIPELINE_ROW_2 as unknown as OrderStatus[]),
  ];

  const analyticsStatuses: OrderStatus[] = [
    'Pending',
    'RTS',
    'Shipped',
    'Delivered',
    'Pending Return',
    'Returned',
    'Cancelled',
    'Lost',
  ];

  const dynamicCourierNames = Array.from(
    new Set([
      ...couriers.filter((c) => c.status === 'Active' && (c.apiKey || c.token || c.clientId)).map((c) => c.name),
      ...orders.map((o) => o.courierService).filter(Boolean) as string[],
    ])
  );
  const courierOptions = ['All', ...dynamicCourierNames];

  // Filtered orders list for Dashboard
  const filteredDashboardOrders = activeOrders.filter((o) => {
    const matchesStatus =
      selectedStatusFilter === 'All' || normalizeOrderStatus(o.status) === selectedStatusFilter;
    const matchesCourier =
      selectedCourierFilter === 'All' ||
      (o.courierService && o.courierService.toLowerCase().includes(selectedCourierFilter.toLowerCase()));
    const matchesSearch =
      !dashboardSearch ||
      String(o.id).includes(dashboardSearch) ||
      o.customer.toLowerCase().includes(dashboardSearch.toLowerCase()) ||
      o.phone.includes(dashboardSearch);

    return matchesStatus && matchesCourier && matchesSearch;
  });

  const recentOrders = filteredDashboardOrders.slice(0, 8);

  // Real metrics for Dashboard Summary Buttons (Sales Analytics & Live Activity Summary)
  const averageOrderValue = totalOrders > 0 ? Math.round(totalSalesAll / totalOrders) : 0;
  const deliveredCount = timeframeOrders.filter((o) => normalizeOrderStatus(o.status) === 'Delivered').length;
  const deliveryRatePct = totalOrders > 0 ? Math.round((deliveredCount / totalOrders) * 100) : 0;
  const channelBreakdown = Object.entries(
    activeOrders.reduce<Record<string, { count: number; revenue: number }>>((acc, ord) => {
      const ch = ord.source || 'Direct';
      if (!acc[ch]) acc[ch] = { count: 0, revenue: 0 };
      acc[ch].count += 1;
      acc[ch].revenue += Number(ord.total || 0);
      return acc;
    }, {})
  )
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 4);

  const lowStockWatch = products.filter((p) => Number(p.stock || 0) <= 5);
  const pendingApprovalQueue = approvals.filter((a) => a.status === 'Pending');
  const recentAuditEntries = auditService.getLogs(5);

  return (
    <div className="space-y-6">

      {/* 0. SALES ANALYTICS & LIVE ACTIVITY SUMMARY TOGGLE BUTTONS */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ড্যাশবোর্ড কুইক সামারি ভিউ' : 'Dashboard Summary Switcher'}
            </h2>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn
                ? 'সেলস অ্যানালিটিক্স অথবা লাইভ অ্যাক্টিভিটি বাটনে ক্লিক করে সরাসরি সামারি দেখুন'
                : 'Click either button below to inspect its live summary directly inside Dashboard'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setActiveSummaryTab((prev) => (prev === 'sales_analytics' ? null : 'sales_analytics'))
              }
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                activeSummaryTab === 'sales_analytics'
                  ? 'bg-[var(--admin-accent)] text-white keep-white border-[var(--admin-accent)] shadow-sm'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>{isBn ? 'সেলস অ্যানালিটিক্স' : 'Sales Analytics'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveSummaryTab((prev) => (prev === 'live_activity' ? null : 'live_activity'))
              }
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                activeSummaryTab === 'live_activity'
                  ? 'bg-[var(--admin-accent)] text-white keep-white border-[var(--admin-accent)] shadow-sm'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>{isBn ? 'লাইভ অ্যাক্টিভিটি সামারি' : 'Live Activity Summary'}</span>
              {pendingApprovalQueue.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-500">
                  {pendingApprovalQueue.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {activeSummaryTab === 'sales_analytics' && (
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[var(--admin-accent)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text)]">
                  {isBn ? 'সেলস অ্যানালিটিক্স সামারি' : 'Sales Analytics Summary'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('business_analytics' as PageId)}
                className="text-xs font-bold text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'পূর্ণাঙ্গ অ্যানালিটিক্স খুলুন' : 'Open Full Sales Analytics'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট বুকড সেলস' : 'Total Booked Sales'}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
                  ৳{totalSalesAll.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভার্ড আয়' : 'Delivered Revenue'}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-500 mt-1">
                  ৳{deliveredSales.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'গড় অর্ডার মূল্য (AOV)' : 'Avg Order Value'}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
                  ৳{averageOrderValue.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভারি সাকসেস রেট' : 'Delivery Rate'}</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-accent)] mt-1">
                  {deliveryRatePct}% ({deliveredCount}/{totalOrders})
                </div>
              </div>
            </div>

            {channelBreakdown.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {channelBreakdown.map(([chName, stat]) => (
                  <div key={chName} className="px-3 py-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[var(--admin-text)]">{chName}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{stat.count} orders</div>
                    </div>
                    <div className="font-mono font-bold text-[var(--admin-text)]">
                      ৳{stat.revenue.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSummaryTab === 'live_activity' && (
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text)]">
                  {isBn ? 'লাইভ অ্যাক্টিভিটি সামারি' : 'Live Activity Summary'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('live_activity_summary' as PageId)}
                className="text-xs font-bold text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'পূর্ণাঙ্গ লাইভ ফিড দেখুন' : 'Open Full Live Activity'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between font-bold text-[var(--admin-text)]">
                  <span className="flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                    <span>{isBn ? 'সাম্প্রতিক অর্ডার' : 'Latest Orders'}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">{activeOrders.length}</span>
                </div>
                <div className="space-y-1.5">
                  {activeOrders.slice(0, 4).map((o) => (
                    <div key={o.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate text-[var(--admin-text)]">#{o.orderNumber || o.id} · {o.customer}</span>
                      <span className="font-mono font-semibold text-emerald-500 shrink-0">৳{Number(o.total || 0).toLocaleString()}</span>
                    </div>
                  ))}
                  {activeOrders.length === 0 && (
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'কোনো অর্ডার নেই' : 'No recent orders'}</div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between font-bold text-[var(--admin-text)]">
                  <span className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-amber-500" />
                    <span>{isBn ? 'লো স্টক সতর্কতা (≤ ৫)' : 'Low Stock Watchlist (≤ 5)'}</span>
                  </span>
                  <span className="font-mono text-[10px] text-amber-500">{lowStockWatch.length}</span>
                </div>
                <div className="space-y-1.5">
                  {lowStockWatch.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate text-[var(--admin-text)]">{p.name}</span>
                      <span className="font-mono font-bold text-amber-500 shrink-0">{p.stock} pcs</span>
                    </div>
                  ))}
                  {lowStockWatch.length === 0 && (
                    <div className="text-[11px] text-emerald-500">{isBn ? 'সব পণ্যের স্টক স্বাভাবিক' : 'All SKUs healthy'}</div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between font-bold text-[var(--admin-text)]">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                    <span>{isBn ? 'অডিট ও অনুমোদন' : 'Audit & Approvals'}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">{pendingApprovalQueue.length} pending</span>
                </div>
                <div className="space-y-1.5">
                  {recentAuditEntries.slice(0, 4).map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate text-[var(--admin-text)]">{ev.entityType} #{ev.entityId} · {ev.action}</span>
                      <span className="font-mono text-[10px] text-[var(--admin-text-muted)] shrink-0">
                        {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                  {recentAuditEntries.length === 0 && (
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'কোনো অডিট লগ নেই' : 'No recent audit events'}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 1. QUICK OPERATIONAL SHORTCUTS (Non-duplicated with Header) */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--admin-accent)]" />
            <h2 className="text-sm font-bold text-[var(--admin-text)] tracking-wide">
              {isBn ? 'দ্রুত কাজের শর্টকাট' : 'Quick Operational Actions'}
            </h2>
          </div>
          <span className="text-[11px] text-[var(--admin-text-muted)] font-medium hidden sm:inline">
            {isBn ? 'সরাসরি প্রয়োজনীয় মডিউলে প্রবেশ করুন' : 'Direct 1-click module shortcuts'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Add Product Page */}
          <button
            type="button"
            onClick={() => onNavigate('add_product' as any)}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'প্রোডাক্ট যোগ' : 'Add Product'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'নতুন ড্রেস এন্ট্রি' : 'Quick catalog item'}
              </div>
            </div>
          </button>

          {/* Fraud Checker */}
          <button
            type="button"
            onClick={() => onNavigate('crm')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'ফ্রড চেকার' : 'Fraud Checker'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'কাস্টমার যাচাই' : 'Risk & return check'}
              </div>
            </div>
          </button>

          {/* Courier */}
          <button
            type="button"
            onClick={() => onNavigate('couriers')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'কুরিয়ার সার্ভিস' : 'Courier API'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'এপিআই ও বুকিং' : 'Logistics setup'}
              </div>
            </div>
          </button>

          {/* COD Settlement */}
          <button
            type="button"
            onClick={() => onNavigate('codSettlement')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <CircleDollarSign className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'সিওডি সেটেলমেন্ট' : 'COD Settlement'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'টাকা সমন্বয়' : 'Cash reconciliation'}
              </div>
            </div>
          </button>

          {/* Profit & Loss */}
          <button
            type="button"
            onClick={() => onNavigate('accounting')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'লাভ-ক্ষতি হিসাব' : 'Profit & Loss'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'আর্থিক বিবরণী' : 'Financial statements'}
              </div>
            </div>
          </button>

          {/* Size Exchange */}
          <button
            type="button"
            onClick={() => onNavigate('exchange')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'ড্রেস এক্সচেঞ্জ' : 'Dress Exchange'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'সাইজ পরিবর্তন' : 'Size swap handler'}
              </div>
            </div>
          </button>

          {/* Variants 36-56 */}
          <button
            type="button"
            onClick={() => onNavigate('variants')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'সাইজ ভ্যারিয়েন্ট' : 'Size Variants'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'সাইজ ৩৬ থেকে ৫৬' : 'Sizes 36 to 56'}
              </div>
            </div>
          </button>

          {/* Stock Overview */}
          <button
            type="button"
            onClick={() => onNavigate('stockAudit')}
            className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                {isBn ? 'ইনভেন্টরি ওভারভিউ' : 'Inventory Overview'}
              </div>
              <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                {isBn ? 'স্টক ও ওয়্যারহাউজ' : 'Stock & warehouses'}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* DYNAMIC TIMEFRAME FILTER & ORDER STATUS PERCENTAGE TRACKER */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
          <div>
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--admin-accent)]" />
              <span>{isBn ? 'অর্ডার স্ট্যাটাস ও পার্সেন্টেজ বিশ্লেষণ' : 'Order Status & Percentage Analytics'}</span>
            </h2>
            <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'আজকে, আগামীকাল, ৭ দিন ও ৩০ দিনের ফিল্টারে অর্ডার সংখ্যা ও হার'
                : 'Live order distribution across selected date ranges'}
            </p>
          </div>

          {/* Timeframe Selector Buttons */}
          <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] flex-wrap">
            {[
              { id: 'all', label: isBn ? 'সকল সময়' : 'All Time' },
              { id: 'today', label: isBn ? 'আজকে' : 'Today' },
              { id: 'tomorrow', label: isBn ? 'আগামীকাল' : 'Tomorrow' },
              { id: '7days', label: isBn ? 'গত ৭ দিন' : 'Last 7 Days' },
              { id: '30days', label: isBn ? 'গত ৩০ দিন' : 'Last 30 Days' },
            ].map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  timeframe === tf.id
                    ? 'bg-[var(--admin-accent)] text-white keep-white font-bold'
                    : 'text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Percentage Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {analyticsStatuses.map((st) => {
            const count = timeframeOrders.filter((o) => normalizeOrderStatus(o.status) === st).length;
            const pct = totalTimeframeOrders > 0 ? ((count / totalTimeframeOrders) * 100).toFixed(1) : '0';
            const statusColor =
              st === 'Delivered'
                ? 'text-[var(--admin-success-text)] bg-[var(--admin-success-bg)] border-[var(--admin-success-border)]'
                : st === 'Shipped'
                ? 'text-[var(--admin-accent)] bg-[var(--admin-info-bg)] border-[var(--admin-info-border)]'
                : st === 'Processing'
                ? 'text-[var(--admin-accent)] bg-[var(--admin-surface)] border-[var(--admin-info-border)]'
                : st === 'Pending'
                ? 'text-[var(--admin-info-text)] bg-[var(--admin-info-bg)] border-[var(--admin-border)]'
                : st === 'Hold' || st === 'Failed Delivery'
                ? 'text-[var(--admin-warning-text)] bg-[var(--admin-warning-bg)] border-[var(--admin-warning-border)]'
                : st === 'Cancelled Delivery' || st === 'Returned'
                ? 'text-[var(--admin-error-text)] bg-[var(--admin-error-bg)] border-[var(--admin-error-border)]'
                : 'text-[var(--admin-text)] bg-[var(--admin-surface)] border-[var(--admin-border)]';

            return (
              <div
                key={st}
                className={`p-3 rounded-xl border flex flex-col justify-between ${statusColor}`}
              >
                <div className="text-[11px] font-bold truncate">{st}</div>
                <div className="mt-2">
                  <div className="text-lg font-bold font-mono">{count}</div>
                  <div className="text-[10px] font-semibold opacity-85 mt-0.5">
                    {pct}% {isBn ? 'অর্ডার' : 'of orders'}
                  </div>
                </div>
                <div className="w-full bg-[var(--admin-border)]/45 h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-current rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(count > 0 ? 8 : 0, parseFloat(pct)))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. PRIMARY 4 KPI STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[var(--admin-info-bg)] border border-[var(--admin-info-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'মোট অর্ডার' : 'Total Orders'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--admin-accent)] flex items-center justify-center text-white keep-white">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-[var(--admin-text)] tabular-nums">{totalOrders}</div>
            <div className="text-xs text-[var(--admin-soft-text)] font-medium mt-1">
              {isBn ? 'সব চ্যানেলের মোট কাস্টমার অর্ডার' : 'All channels combined'}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'ডেলিভার্ড বিক্রয়' : 'Delivered Revenue'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--admin-accent)] flex items-center justify-center text-white keep-white">
              <CircleDollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-[var(--admin-text)] tabular-nums">
              ৳ {deliveredSales.toLocaleString()}
            </div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? `মোট বুকিং: ৳ ${totalSalesAll.toLocaleString()}`
                : `Total Booked: ৳ ${totalSalesAll.toLocaleString()}`}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'চলমান অর্ডার' : 'Active / Pending Orders'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--admin-accent)] flex items-center justify-center text-white keep-white">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-[var(--admin-text)] tabular-nums">{pendingOrders}</div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'পেন্ডিং, প্রসেসিং ও ট্রানজিট অর্ডার' : 'Pending, processing & in-transit'}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'অ্যাক্টিভ শোরুম ও আউটলেট' : 'Active Showrooms'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--admin-accent)] flex items-center justify-center text-white keep-white">
              <Store className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-[var(--admin-text)] tabular-nums">{merchants.length}</div>
            <div className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'রেজিস্টার্ড শোরুম ও অনলাইন স্টোর' : 'Registered outlets & online hubs'}
            </div>
          </div>
        </div>
      </div>

      {/* 2.1 LIVE INCOMPLETE CHECKOUTS (REAL-TIME 2-3s CAPTURE) */}
      {(() => {
        const liveIncompleteCheckouts = guestCartSessions
          .filter(
            (sess) =>
              sess.cartStatus !== 'Converted to Order' &&
              sess.cartStatus !== 'Cleared Cart' &&
              sess.activityType !== 'Converted' &&
              (sess.isCheckoutDraft ||
                sess.activityType === 'Initiated Checkout' ||
                Boolean(sess.customerPhone || sess.customerAddress || sess.customerName))
          )
          .sort(
            (a, b) =>
              new Date(b.updatedAt || b.timestamp || 0).getTime() -
              new Date(a.updatedAt || a.timestamp || 0).getTime()
          );

        return (
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <span>
                      {isBn ? 'লাইভ ইনকমপ্লিট চেকআউট (রিয়েল-টাইম অর্ডার বক্স)' : 'Live Incomplete Checkouts (Real-Time Capture)'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono font-bold tabular-nums text-[var(--admin-text)]">
                      {liveIncompleteCheckouts.length}
                    </span>
                  </h2>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    {isBn
                      ? 'কাস্টমার চেকআউট বক্সে নাম, ফোন, ঠিকানা বা সাইজ দিলেই ২-৩ সেকেন্ডের মধ্যে এখানে লাইভ দেখা যায়'
                      : 'Captures customer phone, name, address & selected sizes within 2–3 seconds before order submission'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('website_cart_products' as PageId)}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] transition-colors cursor-pointer shrink-0"
              >
                <span>{isBn ? 'সব কার্ট ও চেকআউট' : 'View All Carts'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {liveIncompleteCheckouts.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface)] rounded-xl border border-[var(--admin-border)]">
                {isBn
                  ? 'এই মুহূর্তে কোনো অসম্পূর্ণ চেকআউট নেই — কাস্টমার চেকআউট বক্সে তথ্য দিলে সাথে সাথে এখানে আসবে।'
                  : 'No live incomplete checkouts right now — customer checkout box entries appear here automatically.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {liveIncompleteCheckouts.slice(0, 6).map((sess) => {
                  const timeStr = (sess.updatedAt || sess.timestamp || '').slice(11, 19) || 'Live';
                  const locationLine = [sess.customerAddress, sess.area, sess.district].filter(Boolean).join(', ');
                  return (
                    <div
                      key={sess.sessionId || sess.id}
                      className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--admin-text)] flex items-center gap-2 flex-wrap">
                            <span className="truncate">{sess.customerName || (isBn ? 'গেস্ট কাস্টমার' : 'Guest Customer')}</span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                              {sess.activityType === 'Initiated Checkout'
                                ? isBn ? 'চেকআউট চলমান' : 'In Checkout'
                                : isBn ? 'অ্যাক্টিভ ড্রাফট' : 'Draft'}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] font-bold text-[var(--admin-accent)] mt-0.5 tabular-nums">
                            {sess.customerPhone || (isBn ? 'ফোন এখনো দেওয়া হয়নি' : 'Phone not entered yet')}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-sm text-[var(--admin-text)] tabular-nums">
                            ৳{Number(sess.cartTotal || 0).toLocaleString()}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--admin-text-muted)] tabular-nums">{timeStr}</div>
                        </div>
                      </div>

                      {locationLine && (
                        <div className="flex items-start gap-1.5 text-[11px] text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)] px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)]">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--admin-text-muted)]" />
                          <span className="line-clamp-2">{locationLine}</span>
                        </div>
                      )}

                      <div className="space-y-1">
                        {sess.items && sess.items.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {sess.items.map((it, idx) => (
                              <span
                                key={`${it.productId}-${it.size || idx}`}
                                className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)]"
                              >
                                {it.name}
                                {it.size ? ` · ${it.size}` : ''} ×{it.qty}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--admin-text-muted)]">
                            {isBn ? 'আইটেম নির্বাচন করা হয়েছে' : 'Checkout session active'}
                          </span>
                        )}
                      </div>

                      {(sess.deliveryZone || sess.paymentMethod || sess.note) && (
                        <div className="text-[11px] text-[var(--admin-text-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
                          {sess.deliveryZone && <span>Zone: <strong className="text-[var(--admin-text)]">{sess.deliveryZone}</strong></span>}
                          {sess.paymentMethod && <span>Pay: <strong className="text-[var(--admin-text)]">{sess.paymentMethod}</strong></span>}
                          {sess.note && <span className="italic truncate max-w-full">Note: {sess.note}</span>}
                        </div>
                      )}

                      <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-[var(--admin-text-muted)] truncate">
                          {sess.device || 'Web'} · {sess.browser || 'Browser'}
                        </span>
                        {sess.customerPhone ? (
                          <button
                            type="button"
                            onClick={() => {
                              setWhatsAppPhone(sess.customerPhone || '');
                              setWhatsAppCustomerName(sess.customerName || '');
                              setIsWhatsAppModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white text-[11px] font-bold cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{isBn ? 'হোয়াটসঅ্যাপ ফলো-আপ' : 'WhatsApp Follow-Up'}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-[var(--admin-text-muted)]">
                            {isBn ? 'নাম্বার অপেক্ষমাণ' : 'Awaiting phone'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* URGENT PRE-ORDER ALERT BOX (DUE IN 48 HOURS) */}
      {(() => {
        const urgentPreorders = orders.filter((o) => {
          if (o.status !== 'Preorder' && o.orderType !== 'preorder') return false;
          if (!o.expectedDeliveryDate) return false;
          const dueTime = new Date(o.expectedDeliveryDate).getTime();
          const diffHours = (dueTime - Date.now()) / (1000 * 60 * 60);
          return diffHours >= -48 && diffHours <= 48;
        });

        if (urgentPreorders.length === 0) return null;

        return (
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--admin-accent)]" />
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <span>{isBn ? 'জরুরি প্রি-অর্ডার অ্যালার্ট (৪৮ ঘণ্টার মধ্যে)' : 'Urgent Pre-Order Alert (Due in 48 Hours)'}</span>
                  <span className="text-[10px] bg-[var(--admin-accent)] text-white keep-white px-2 py-0.5 rounded-md font-bold">
                    {isBn ? `${urgentPreorders.length}টি দ্রুত ডেলিভারি` : `${urgentPreorders.length} due soon`}
                  </span>
                </h3>
              </div>
              <span className="text-xs text-[var(--admin-text-muted)] hidden sm:inline">
                {isBn ? 'কারিগর ও টেইলারদের সময়মতো প্রস্তুতির নোটিশ' : 'Tailoring & dispatch priority reminder'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {urgentPreorders.slice(0, 3).map((po) => (
                <div key={po.id} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--admin-text)] font-mono">#{po.id}</span>
                    <span className="text-[10px] text-[var(--admin-warning-text)] font-bold bg-[var(--admin-warning-bg)] px-1.5 py-0.5 rounded border border-[var(--admin-warning-border)]">
                      {isBn ? `ডেলিভারি: ${po.expectedDeliveryDate}` : `Due: ${po.expectedDeliveryDate}`}
                    </span>
                  </div>
                  <div className="text-[var(--admin-soft-text)] font-medium truncate">
                    {po.items.map((i) => `${i.name} (${i.size || 'STD'})`).join(', ')}
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--admin-border)] text-[11px]">
                    <span className="text-[var(--admin-text-muted)]">{po.customer} ({po.phone})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setWhatsAppPhone(po.phone);
                        setWhatsAppCustomerName(po.customer);
                        setIsWhatsAppModalOpen(true);
                      }}
                      className="text-[var(--admin-success-text)] hover:underline font-bold cursor-pointer"
                    >
                      {isBn ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* 2.5 LIVE SALES & REVENUE CURVE GRAPH + TOP 5 BEST-SELLING PRODUCTS GRID */}
      {(() => {
        // Generate last 7 days metrics
        const last7Days = Array.from({ length: 7 }).map((_, idx) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - idx));
          const dayStr = d.toISOString().slice(0, 10);
          const dayName = d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', { weekday: 'short' });
          const dayOrders = activeOrders.filter((o) => o.date.slice(0, 10) === dayStr);
          const rev = dayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
          const delivered = dayOrders.filter((o) => o.status === 'Delivered').length;
          return {
            date: dayStr,
            dayName,
            revenue: rev,
            orderCount: dayOrders.length,
            deliveredCount: delivered,
          };
        });

        const maxRev = Math.max(...last7Days.map((d) => d.revenue), 1000);
        const svgWidth = 560;
        const svgHeight = 170;
        const points = last7Days.map((d, i) => {
          const x = (i / 6) * (svgWidth - 40) + 20;
          const y = svgHeight - 25 - (d.revenue / maxRev) * (svgHeight - 55);
          return { x, y, ...d };
        });

        // Path generator
        const pathD = points.reduce((acc, p, i) => {
          if (i === 0) return `M ${p.x} ${p.y}`;
          const prev = points[i - 1];
          const cx = (prev.x + p.x) / 2;
          return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
        }, '');

        const areaD = `${pathD} L ${points[points.length - 1].x} ${svgHeight - 15} L ${points[0].x} ${svgHeight - 15} Z`;

        // Top 5 Best Sellers Calculation
        const itemMap = new Map<string, { name: string; qty: number; revenue: number; category: string; image?: string }>();
        orders.forEach((o) => {
          o.items.forEach((it) => {
            const cur = itemMap.get(it.name);
            if (cur) {
              cur.qty += it.qty;
              cur.revenue += it.price * it.qty;
            } else {
              const matchedProd = products.find((p) => p.name.toLowerCase() === it.name.toLowerCase());
              itemMap.set(it.name, {
                name: it.name,
                qty: it.qty,
                revenue: it.price * it.qty,
                category: matchedProd?.category || 'Boutique Collection',
                image: it.image || matchedProd?.image,
              });
            }
          });
        });

        const top5 = Array.from(itemMap.values())
          .sort((a, b) => b.qty - a.qty)
          .slice(0, 5);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 Cols: Live Sales & Revenue Curve Chart */}
            <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[var(--admin-accent)]" />
                      <h3 className="text-sm font-bold text-[var(--admin-text)]">
                        {isBn ? 'সাপ্তাহিক বিক্রয় ও রাজস্ব গ্রাফ' : 'Weekly Sales & Revenue Trend'}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      {isBn
                        ? 'গত ৭ দিনের দৈনিক বিক্রয় রাজস্ব (৳) ও ডেলিভারি প্রবণতা'
                        : 'Last 7 days revenue (৳) and delivery performance'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1.5 text-[var(--admin-text)] font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[var(--admin-accent)]" />
                      <span>{isBn ? 'রাজস্ব (৳)' : 'Revenue (৳)'}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[var(--admin-text-muted)] font-bold">
                      <span className="w-2.5 h-2.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]" />
                      <span>{isBn ? 'ডেলিভার্ড' : 'Delivered'}</span>
                    </span>
                  </div>
                </div>

                {/* SVG Curve Chart */}
                <div className="w-full mt-4 overflow-x-auto">
                  <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--admin-accent)" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="var(--admin-accent)" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid lines */}
                    {[0.25, 0.5, 0.75, 1].map((pct, i) => (
                      <line
                        key={i}
                        x1="20"
                        y1={svgHeight - 25 - pct * (svgHeight - 55)}
                        x2={svgWidth - 20}
                        y2={svgHeight - 25 - pct * (svgHeight - 55)}
                        stroke="var(--admin-border)"
                        strokeOpacity="0.65"
                        strokeDasharray="4 4"
                      />
                    ))}

                    {/* Area fill */}
                    <path d={areaD} fill="url(#curveGradient)" />

                    {/* Line curve */}
                    <path d={pathD} fill="none" stroke="var(--admin-accent)" strokeWidth="2.5" strokeLinecap="round" />

                    {/* Data Points */}
                    {points.map((p, i) => (
                      <g key={i} className="group">
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="4.5"
                          fill="var(--admin-surface)"
                          stroke="var(--admin-accent)"
                          strokeWidth="2.5"
                          className="cursor-pointer"
                        />
                        <text
                          x={p.x}
                          y={p.y - 10}
                          textAnchor="middle"
                          fill="var(--admin-text)"
                          className="text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ৳{p.revenue.toLocaleString()}
                        </text>
                        <text
                          x={p.x}
                          y={svgHeight}
                          textAnchor="middle"
                          fill="var(--admin-text-muted)"
                          className="text-[10px] font-mono"
                        >
                          {p.dayName}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <span>
                  {isBn ? 'সপ্তাহের মোট রাজস্ব:' : '7-Day Revenue:'}{' '}
                  <strong className="text-[var(--admin-accent)] font-mono">
                    ৳{last7Days.reduce((s, d) => s + d.revenue, 0).toLocaleString()}
                  </strong>
                </span>
                <span>
                  {isBn ? 'সফল ডেলিভারি:' : 'Delivered:'}{' '}
                  <strong className="text-[var(--admin-success-text)] font-mono">
                    {last7Days.reduce((s, d) => s + d.deliveredCount, 0)} {isBn ? 'পার্সেল' : 'parcels'}
                  </strong>
                </span>
              </div>
            </div>

            {/* Right 1 Col: Top 5 Best-Selling Products */}
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[var(--admin-accent)]" />
                    <h3 className="text-sm font-bold text-[var(--admin-text)]">
                      {isBn ? 'শীর্ষ ৫ বিক্রিত পণ্য' : 'Top 5 Best Sellers'}
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                    {isBn ? 'সেরা ৫' : 'Top 5'}
                  </span>
                </div>

                <div className="divide-y divide-[var(--admin-border)] mt-2">
                  {top5.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            idx === 0
                              ? 'bg-[var(--admin-accent)] text-white keep-white'
                              : idx === 1
                              ? 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]'
                              : idx === 2
                              ? 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]'
                              : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--admin-text)] truncate max-w-[140px]">{item.name}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">{item.category}</div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-bold text-[var(--admin-text)] font-mono">{item.qty} pcs</div>
                        <div className="text-[10px] text-[var(--admin-accent)] font-mono">৳{item.revenue.toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="mt-3 w-full py-2 rounded-xl bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-bold text-xs text-center border border-[var(--admin-info-border)] transition-colors cursor-pointer"
              >
                {isBn ? 'সকল ইনভেন্টরি স্টক দেখুন' : 'View Full Product Inventory'}
              </button>
            </div>
          </div>
        );
      })()}

      {/* 2.6 COURIER DELIVERY SUCCESS RATIO METER */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[var(--admin-success-border)] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <span>{isBn ? 'কুরিয়ার ডেলিভারি সাকসেস রেট মিটার' : 'Courier Delivery Success Ratio'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'কানেক্টেড ও সক্রিয় কুরিয়ার পারফরম্যান্স তুলনা'
                  : 'Delivery success comparison across logistics partners'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('couriers')}
            className="text-xs text-[var(--admin-accent)] hover:underline font-bold hidden sm:inline cursor-pointer"
          >
            {isBn ? 'কুরিয়ার সেটিংস' : 'Courier Settings'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {(() => {
            const partnerNames = Array.from(
              new Set([
                ...couriers.map((c) => c.name).filter(Boolean),
                ...activeOrders.map((o) => o.courierService).filter((v): v is string => Boolean(v)),
              ])
            );
            const displayPartners = (
              partnerNames.length > 0
                ? partnerNames.slice(0, 4)
                : ['Steadfast', 'Pathao', 'RedX', 'Paperfly']
            );
            return displayPartners.map((name) => {
              const key = name.toLowerCase().split(' ')[0];
              const matched = activeOrders.filter(
                (o) => o.courierService && o.courierService.toLowerCase().includes(key)
              );
              const deliveredCount = matched.filter((o) => normalizeOrderStatus(o.status) === 'Delivered').length;
              const returnCancelCount = matched.filter((o) =>
                ['Cancelled Delivery', 'Returned', 'Failed Delivery'].includes(normalizeOrderStatus(o.status))
              ).length;
              const settledCount = deliveredCount + returnCancelCount;
              const rate = settledCount > 0 ? Math.round((deliveredCount / settledCount) * 100) : 0;
              const returnPct = settledCount > 0 ? Math.round((returnCancelCount / settledCount) * 100) : 0;
              const badge =
                matched.length === 0
                  ? isBn ? 'কোনো পার্সেল নেই' : 'No Parcels'
                  : rate >= 85
                  ? isBn ? 'সেরা পারফরমার' : 'Top Performer'
                  : rate >= 60
                  ? isBn ? 'সক্রিয়' : 'Active'
                  : isBn ? 'নজরদারি প্রয়োজন' : 'Needs Review';
              const badgeClass =
                'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]';

              return (
                <div key={name} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-bold text-[var(--admin-text)] text-xs truncate">{name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${badgeClass}`}>
                      {badge}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-[11px] text-[var(--admin-text-muted)]">
                        {isBn ? 'সাকসেস রেট:' : 'Success Rate:'}
                      </span>
                      <span className="font-mono font-black text-sm text-[var(--admin-text)]">{rate}%</span>
                    </div>
                    <div className="w-full bg-[var(--admin-surface-alt)] h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--admin-accent)] rounded-full transition-all duration-700"
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-[var(--admin-border)] flex items-center justify-between text-[10px] text-[var(--admin-text-muted)]">
                    <span>
                      {isBn ? 'মোট পার্সেল:' : 'Parcels:'}{' '}
                      <strong className="text-[var(--admin-text)] font-mono">{matched.length}</strong>
                    </span>
                    <span>
                      {isBn ? 'রিটার্ন/বাতিল:' : 'Return:'}{' '}
                      <strong className="text-[var(--admin-error-text)] font-mono">{returnPct}%</strong>
                    </span>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* 3. EMBEDDED LIVE FRAUD CHECKER WIDGET (Direct Phone Box as requested) */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)] flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <span>{isBn ? 'লাইভ ফ্রড কাস্টমার চেকার' : 'Live Fraud Customer Checker'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'গ্রাহকের মোবাইল নম্বর লিখে পার্সেল রিসিভ ও ক্যানসেল হিস্ট্রি দেখুন'
                  : 'Enter customer mobile number to check parcel delivery vs. cancellation ratio'}
              </p>
            </div>
          </div>
        </div>

        {/* Number Box Input */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Phone className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fraudPhoneInput}
              onChange={(e) => handleFraudPhoneChange(e.target.value)}
              placeholder={isBn ? 'কাস্টমারের ফোন নম্বর লিখুন (যেমন: 017XXXXXXXX)' : 'Enter customer phone number (e.g. 017XXXXXXXX)'}
              className="w-full pl-9 pr-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none"
            />
          </div>
          {fraudPhoneInput && (
            <button
              onClick={() => handleFraudPhoneChange('')}
              className="px-3 py-2 text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'মুছে ফেলুন' : 'Clear'}
            </button>
          )}
        </div>

        {/* Live Result Cards */}
        {fraudReport && (
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 mt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[var(--admin-text)] text-sm">{fraudReport.phone}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    fraudReport.riskLevel === 'High'
                      ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                      : fraudReport.riskLevel === 'Moderate'
                      ? 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border-[var(--admin-warning-border)]'
                      : 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                  }`}
                >
                  {fraudReport.riskLevel === 'High'
                    ? isBn ? 'উচ্চ ঝুঁকি' : 'High Fraud Risk'
                    : fraudReport.riskLevel === 'Moderate'
                    ? isBn ? 'মাঝারি সতর্কতা' : 'Moderate Risk'
                    : isBn ? 'নিরাপদ গ্রাহক' : 'Safe Buyer'}
                </span>
              </div>
              <div className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'ডেলিভারি সাকসেস রেট:' : 'Delivery Success Rate:'}{' '}
                <span className="font-bold text-[var(--admin-text)] font-mono">{fraudReport.deliveryRate}%</span>
              </div>
            </div>

            {/* Overall Stats */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-xs text-[var(--admin-text-muted)]">
                  {isBn ? 'মোট পার্সেল' : 'Total Parcels'}
                </div>
                <div className="text-lg font-bold text-[var(--admin-text)] font-mono mt-0.5">
                  {fraudReport.totalParcels}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--admin-success-bg)] border border-[var(--admin-success-border)]">
                <div className="text-xs text-[var(--admin-success-text)]">
                  {isBn ? 'সফল রিসিভ' : 'Delivered'}
                </div>
                <div className="text-lg font-bold text-[var(--admin-success-text)] font-mono mt-0.5">
                  {fraudReport.delivered}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)]">
                <div className="text-xs text-[var(--admin-error-text)]">
                  {isBn ? 'বাতিল / রিটার্ন' : 'Cancelled / Returned'}
                </div>
                <div className="text-lg font-bold text-[var(--admin-error-text)] font-mono mt-0.5">
                  {fraudReport.cancelled}
                </div>
              </div>
            </div>

            {/* Courier Breakdown Details */}
            <div className="pt-2 border-t border-[var(--admin-border)]">
              <div className="text-[11px] font-bold text-[var(--admin-text-muted)] mb-1.5">
                {isBn ? 'কুরিয়ার অনুযায়ী হিসাব:' : 'Courier Breakdown:'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <span className="font-semibold text-[var(--admin-text)]">Steadfast:</span>
                  <span className="font-mono">
                    <span className="text-[var(--admin-success-text)]">✓ {fraudReport.courierBreakdown.steadfast.delivered}</span>
                    {' / '}
                    <span className="text-[var(--admin-error-text)]">✗ {fraudReport.courierBreakdown.steadfast.cancelled}</span>
                  </span>
                </div>
                <div className="p-2 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <span className="font-semibold text-[var(--admin-text)]">Pathao:</span>
                  <span className="font-mono">
                    <span className="text-[var(--admin-success-text)]">✓ {fraudReport.courierBreakdown.pathao.delivered}</span>
                    {' / '}
                    <span className="text-[var(--admin-error-text)]">✗ {fraudReport.courierBreakdown.pathao.cancelled}</span>
                  </span>
                </div>
                <div className="p-2 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <span className="font-semibold text-[var(--admin-text)]">RedX:</span>
                  <span className="font-mono">
                    <span className="text-[var(--admin-success-text)]">✓ {fraudReport.courierBreakdown.redx.delivered}</span>
                    {' / '}
                    <span className="text-[var(--admin-error-text)]">✗ {fraudReport.courierBreakdown.redx.cancelled}</span>
                  </span>
                </div>
              </div>
              <div className="mt-2 text-xs text-[var(--admin-text)] italic bg-[var(--admin-surface-alt)] p-2 rounded">
                {isBn ? `পরামর্শ: ${fraudReport.recommendation}` : `Advice: ${fraudReport.recommendation}`}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. RECENT ORDERS TABLE WITH FILTER BAR & PRINT BUTTON */}
      <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-sm space-y-4">
        {/* Table Header & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <span>{isBn ? 'সাম্প্রতিক কাস্টমার অর্ডার' : 'Recent Customer Orders'}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--admin-surface)] text-[var(--admin-accent)] font-semibold">
                {filteredDashboardOrders.length}
              </span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'স্ট্যাটাস আপডেট করুন এবং সরাসরি ৮০ মিমি ইনভয়েস প্রিন্ট করুন'
                : 'Update status or print 80mm thermal stickers directly'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dashboardSearch}
                onChange={(e) => setDashboardSearch(e.target.value)}
                placeholder={isBn ? 'অর্ডার ID বা ফোন নম্বর...' : 'Order ID or phone...'}
                className="w-full pl-8 pr-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none"
              />
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] transition-colors cursor-pointer"
            >
              <span>{isBn ? 'সকল অর্ডার' : 'All Orders'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Courier & Status Filter Tabs Bar */}
        <div className="flex flex-col gap-2 pt-1 text-xs">
          {/* Status Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[var(--admin-text-muted)] font-semibold shrink-0 pr-1">
              {isBn ? 'স্ট্যাটাস:' : 'Status:'}
            </span>
            <button
              onClick={() => setSelectedStatusFilter('All')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap font-medium transition-colors cursor-pointer ${
                selectedStatusFilter === 'All'
                  ? 'bg-[var(--admin-accent)] text-white keep-white font-bold'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
              }`}
            >
              {isBn ? `সকল (${activeOrders.length})` : `All (${activeOrders.length})`}
            </button>
            {analyticsStatuses.map((st) => {
              const count = activeOrders.filter((o) => normalizeOrderStatus(o.status) === st).length;
              return (
                <button
                  key={st}
                  onClick={() => setSelectedStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap font-medium transition-colors cursor-pointer ${
                    selectedStatusFilter === st
                      ? 'bg-[var(--admin-accent)] text-white keep-white font-bold'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>

          {/* Courier Filter Bar */}
          {courierOptions.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[var(--admin-text-muted)] font-semibold shrink-0 pr-1">
                {isBn ? 'কুরিয়ার:' : 'Courier:'}
              </span>
              {courierOptions.map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedCourierFilter(c)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap text-[11px] font-medium transition-colors cursor-pointer ${
                    selectedCourierFilter === c
                      ? 'bg-[var(--admin-accent)] text-white keep-white font-bold'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
                  }`}
                >
                  {c === 'All' ? (isBn ? 'সব কুরিয়ার' : 'All Couriers') : c}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)]">
                <th className="py-2.5 px-3 font-semibold">{isBn ? 'অর্ডার আইডি' : 'Order ID'}</th>
                <th className="py-2.5 px-3 font-semibold">{isBn ? 'গ্রাহকের নাম ও ফোন' : 'Customer & Phone'}</th>
                <th className="py-2.5 px-3 font-semibold">{isBn ? 'পণ্য ও সাইজ' : 'Product & Size'}</th>
                <th className="py-2.5 px-3 font-semibold">{isBn ? 'মোট (৳)' : 'Total (৳)'}</th>
                <th className="py-2.5 px-3 font-semibold">{isBn ? 'কুরিয়ার ও স্ট্যাটাস' : 'Courier & Status'}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{isBn ? 'প্রিন্ট ও চ্যাট' : 'Print & Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।' : 'No orders match the active filter.'}
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => {
                  const normStatus = normalizeOrderStatus(o.status);
                  return (
                    <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-[var(--admin-text)]">#{o.orderNumber || o.id}</div>
                        <span className="inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-accent)]">
                          {o.source}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                        <div className="font-mono text-[var(--admin-text-muted)] text-[11px]">{o.phone}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[var(--admin-text)] leading-tight">
                          {o.items.map((i, idx) => (
                            <div key={idx} className="truncate max-w-[200px]">
                              {i.name} (×{i.qty}) {i.size ? `· ${i.size}` : ''}
                            </div>
                          ))}
                        </div>
                        {o.dressSize && !o.items.some((i) => i.size) && (
                          <div className="text-[10px] text-[var(--admin-accent)] font-semibold mt-0.5">
                            {isBn ? `সাইজ: ${o.dressSize}` : `Size: ${o.dressSize}`}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-sm text-[var(--admin-accent)] tabular-nums">
                          ৳{o.total}
                        </div>
                        <div className="text-[10px] text-[var(--admin-error-text)] font-semibold tabular-nums">
                          COD: ৳{o.due}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={normStatus}
                          onChange={(e) => onUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                          className={`text-xs px-2.5 py-1 rounded-full border outline-none font-medium cursor-pointer ${
                            normStatus === 'Delivered'
                              ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                              : normStatus === 'Cancelled' || normStatus === 'Returned' || normStatus === 'Lost'
                              ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                              : normStatus === 'Shipped'
                              ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border-[var(--admin-border)]'
                              : normStatus === 'Preorder' || normStatus === 'Pending Cancel' || normStatus === 'Pending Return' || normStatus === 'Partial'
                              ? 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border-[var(--admin-warning-border)]'
                              : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]'
                          }`}
                        >
                          {statuses.map((st) => (
                            <option key={st} value={st} className="bg-[var(--admin-surface-alt)] text-[var(--admin-text)]">
                              {st}
                            </option>
                          ))}
                        </select>
                        <div className="text-[10px] text-[var(--admin-text-muted)] mt-1 font-medium">
                          {o.courierService || (isBn ? 'নির্ধারিত নয়' : 'Unassigned')}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setWhatsAppPhone(o.phone);
                              setWhatsAppCustomerName(o.customer);
                              setIsWhatsAppModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] transition-colors cursor-pointer"
                            title={isBn ? 'হোয়াটসঅ্যাপে চ্যাট করুন' : 'Chat on WhatsApp'}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onSelectOrderForInvoice(o)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-[var(--admin-soft-bg)] hover:bg-[var(--admin-accent)] text-[var(--admin-soft-text)] hover:text-white border border-[var(--admin-border)] transition-colors cursor-pointer"
                            title={isBn ? 'প্রিন্ট ইনভয়েস' : 'Print Invoice'}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{isBn ? 'প্রিন্ট' : 'Print'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. PRODUCT SIZE COUNT & PER-SIZE STOCK INVENTORY */}
      {(() => {
        const activeProducts = products.filter((p) => p.status !== 'Inactive');
        const filteredInventoryProducts = activeProducts.filter((p) => {
          const isSkincare =
            String((p as any).division || '').toLowerCase() === 'skincare' ||
            /skin|serum|cleanser|cream|sunscreen|facial|moisturizer|toner|lotion/i.test(
              `${p.category || ''} ${p.name || ''}`
            );
          if (invDivisionFilter === 'Skincare' && !isSkincare) return false;
          if (invDivisionFilter === 'Dress' && isSkincare) return false;
          if (invSearch.trim()) {
            const q = invSearch.trim().toLowerCase();
            return (
              p.name.toLowerCase().includes(q) ||
              (p.sku || '').toLowerCase().includes(q) ||
              (p.category || '').toLowerCase().includes(q)
            );
          }
          return true;
        });

        return (
          <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--admin-accent)] text-white keep-white flex items-center justify-center shrink-0">
                  <Ruler className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <span>{isBn ? 'প্রোডাক্ট সাইজ ও প্রতি সাইজের স্টক' : 'Product Size Count & Per-Size Stock'}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono tabular-nums text-[var(--admin-text)]">
                      {filteredInventoryProducts.length}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--admin-text-muted)]">
                    {isBn
                      ? 'প্রতিটি ড্রেস ও প্রোডাক্টে মোট কতগুলো সাইজ আছে এবং কোন সাইজে কত পিস স্টক আছে'
                      : 'Shows total sizes configured per product and exact available stock for each size'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
                  {(['All', 'Dress', 'Skincare'] as const).map((divOpt) => (
                    <button
                      key={divOpt}
                      type="button"
                      onClick={() => setInvDivisionFilter(divOpt)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                        invDivisionFilter === divOpt
                          ? 'bg-[var(--admin-accent)] text-white keep-white font-bold'
                          : 'text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
                      }`}
                    >
                      {divOpt === 'All'
                        ? isBn ? 'সব' : 'All'
                        : divOpt === 'Dress'
                        ? isBn ? 'ড্রেস' : 'Dress'
                        : isBn ? 'স্কিনকেয়ার' : 'Skincare'}
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[190px]">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder={isBn ? 'প্রোডাক্ট বা SKU খুঁজুন...' : 'Search product or SKU...'}
                    className="w-full pl-8 pr-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] bg-[var(--admin-surface)]">
                    <th className="py-2.5 px-3 font-semibold">{isBn ? 'প্রোডাক্ট ও SKU' : 'Product & SKU'}</th>
                    <th className="py-2.5 px-3 font-semibold">{isBn ? 'সাইজ সংখ্যা' : 'Total Sizes'}</th>
                    <th className="py-2.5 px-3 font-semibold">{isBn ? 'প্রতি সাইজের স্টক' : 'Per-Size Stock Breakdown'}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{isBn ? 'মোট স্টক' : 'Total Stock'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredInventoryProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো প্রোডাক্ট পাওয়া যায়নি।' : 'No products match this filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredInventoryProducts.slice(0, 12).map((p) => {
                      const perSizeMap = new Map<string, number | null>();
                      const configuredSizes = Array.isArray(p.sizes) && p.sizes.length > 0
                        ? p.sizes
                        : Array.isArray(p.selectedSizes)
                        ? p.selectedSizes
                        : [];

                      configuredSizes.forEach((sz) => {
                        const key = String(sz).trim();
                        if (key) perSizeMap.set(key, null);
                      });

                      const matchingVariants = variants.filter((v) => Number(v.productId) === Number(p.id));
                      matchingVariants.forEach((v) => {
                        const key = String(v.size || '').trim();
                        if (!key) return;
                        perSizeMap.set(key, (perSizeMap.get(key) ?? 0) + Number(v.stock || 0));
                      });

                      if (p.sizeStock && typeof p.sizeStock === 'object') {
                        Object.entries(p.sizeStock).forEach(([sz, qty]) => {
                          const key = String(sz).trim();
                          if (!key || typeof qty !== 'number') return;
                          if (perSizeMap.get(key) === null || perSizeMap.get(key) === undefined) {
                            perSizeMap.set(key, qty);
                          }
                        });
                      }

                      const sizeEntries = Array.from(perSizeMap.entries());
                      const sizeCount = sizeEntries.length;
                      const variantSum = sizeEntries.reduce((s, [, qty]) => s + (typeof qty === 'number' ? qty : 0), 0);
                      const displayTotalStock = Number(p.stock || 0) > 0 ? Number(p.stock || 0) : variantSum;

                      return (
                        <tr key={p.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[var(--admin-text)]">{p.name}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                              {p.sku} · {p.category}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono font-bold tabular-nums text-[var(--admin-text)]">
                              {sizeCount > 0
                                ? isBn ? `${sizeCount}টি সাইজ` : `${sizeCount} ${sizeCount === 1 ? 'size' : 'sizes'}`
                                : isBn ? 'ফ্রি সাইজ' : 'Free Size'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {sizeEntries.length === 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-mono tabular-nums text-[var(--admin-text)]">
                                <span>{isBn ? 'স্ট্যান্ডার্ড' : 'Standard'}:</span>
                                <strong>{displayTotalStock}</strong>
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {sizeEntries.map(([sz, qty]) => {
                                  const isOut = qty === 0;
                                  const isLow = typeof qty === 'number' && qty > 0 && qty <= 3;
                                  return (
                                    <span
                                      key={sz}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-mono tabular-nums ${
                                        isOut
                                          ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                                          : isLow
                                          ? 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border-[var(--admin-warning-border)]'
                                          : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                                      }`}
                                    >
                                      <span className="font-bold">{sz}:</span>
                                      <span>{typeof qty === 'number' ? qty : 'In Stock'}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className="font-mono font-bold text-sm tabular-nums text-[var(--admin-text)]">
                              {displayTotalStock}
                            </span>
                            <span className="text-[10px] text-[var(--admin-text-muted)] ml-1">pcs</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredInventoryProducts.length > 12 && (
              <div className="pt-2 border-t border-[var(--admin-border)] flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="text-xs font-bold text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {isBn
                      ? `সবগুলো ${filteredInventoryProducts.length}টি প্রোডাক্ট দেখুন`
                      : `View all ${filteredInventoryProducts.length} products in Inventory`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* WhatsApp Chat Modal */}
      {isWhatsAppModalOpen && (
        <WhatsAppChatModal
          isOpen={true}
          onClose={() => setIsWhatsAppModalOpen(false)}
          defaultPhone={whatsAppPhone}
          defaultCustomerName={whatsAppCustomerName}
        />
      )}
    </div>
  );
};
