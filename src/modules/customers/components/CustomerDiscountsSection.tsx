import React, { useMemo, useState } from 'react';
import {
  PromoCode,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  DiscountReferenceRecord,
  Order,
  Language,
} from '../../../types';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  ConfirmActionModal,
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Tag,
  Plus,
  Power,
  Trash2,
  List,
  BarChart3,
  Eye,
  Edit3,
  Copy,
  Search,
  Download,
  FileSpreadsheet,
  CalendarClock,
  FileText,
  X,
} from 'lucide-react';

interface CustomerDiscountsSectionProps {
  coupons: PromoCode[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  discountReferences: DiscountReferenceRecord[];
  orders?: Order[];
  onSaveCoupon: (c: PromoCode) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onSaveDiscountReferences?: (next: DiscountReferenceRecord[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

type DiscountEffectiveStatus = 'Active' | 'Scheduled' | 'Disabled' | 'Expired' | 'Draft';

const DISCOUNT_CATEGORIES = ['Dress', 'Skincare', 'Beauty Parlour'] as const;

function getEffectiveDiscountStatus(cp: PromoCode): DiscountEffectiveStatus {
  if (cp.isDraft) return 'Draft';
  const today = new Date().toISOString().slice(0, 10);
  if (cp.status === 'Expired' || (cp.expiryDate && cp.expiryDate < today)) return 'Expired';
  if (cp.scheduledAt && cp.scheduledAt.slice(0, 10) > today && cp.status !== 'Disabled') return 'Scheduled';
  if (cp.status === 'Disabled') return 'Disabled';
  return 'Active';
}

export const CustomerDiscountsSection: React.FC<CustomerDiscountsSectionProps> = ({
  coupons,
  customerGroups,
  customerSegments,
  unifiedCustomers,
  discountReferences,
  orders = [],
  onSaveCoupon,
  onSaveCouponsBatch,
  onSaveDiscountReferences,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'customer_discounts.manage', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'usage'>('list');

  // List filters
  const [listSearch, setListSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | DiscountEffectiveStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'percentage' | 'fixed' | 'free_delivery'>('All');

  // Create/Edit form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed' | 'free_delivery'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [applicableCategories, setApplicableCategories] = useState<string[]>([]);
  const [scope, setScope] = useState<NonNullable<PromoCode['scope']>>('all');
  const [minOrderAmount, setMinOrderAmount] = useState('1000');
  const [maxOrderAmount, setMaxOrderAmount] = useState('');
  const [maxUsageLimit, setMaxUsageLimit] = useState('100');
  const [perUserLimit, setPerUserLimit] = useState('1');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [scheduledAt, setScheduledAt] = useState('');
  const [targetGroupIds, setTargetGroupIds] = useState<string[]>([]);
  const [targetSegmentIds, setTargetSegmentIds] = useState<string[]>([]);
  const [targetPhonesText, setTargetPhonesText] = useState('');
  const [refTitle, setRefTitle] = useState('');
  const [refAuthorizer, setRefAuthorizer] = useState('');

  // Usage tab filters
  const [usageSearch, setUsageSearch] = useState('');
  const [usageCodeFilter, setUsageCodeFilter] = useState('All');
  const [usageDatePreset, setUsageDatePreset] = useState<CrmDatePreset>('all');
  const [usageFromDate, setUsageFromDate] = useState('');
  const [usageToDate, setUsageToDate] = useState('');

  // Modals
  const [viewDiscount, setViewDiscount] = useState<PromoCode | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PromoCode | null>(null);
  const [viewOrderModal, setViewOrderModal] = useState<Order | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setTitle('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('10');
    setMaxDiscountAmount('');
    setApplicableCategories([]);
    setScope('all');
    setMinOrderAmount('1000');
    setMaxOrderAmount('');
    setMaxUsageLimit('100');
    setPerUserLimit('1');
    setStartDate(new Date().toISOString().slice(0, 10));
    setExpiryDate(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setScheduledAt('');
    setTargetGroupIds([]);
    setTargetSegmentIds([]);
    setTargetPhonesText('');
    setRefTitle('');
    setRefAuthorizer('');
  };

  const openEditDiscount = (cp: PromoCode) => {
    setEditingId(cp.id);
    setCode(cp.code);
    setTitle(cp.title || '');
    setDescription(cp.description || '');
    setDiscountType(cp.discountType);
    setDiscountValue(String(cp.discountValue || 0));
    setMaxDiscountAmount(cp.maxDiscountAmount ? String(cp.maxDiscountAmount) : '');
    setApplicableCategories(cp.applicableCategories || []);
    setScope(cp.scope || 'all');
    setMinOrderAmount(String(cp.minOrderValue ?? 0));
    setMaxOrderAmount(cp.maxOrderAmount ? String(cp.maxOrderAmount) : '');
    setMaxUsageLimit(String(cp.maxUsageLimit || 100));
    setPerUserLimit(String(cp.perCustomerLimit || 1));
    setStartDate(cp.startDate || new Date().toISOString().slice(0, 10));
    setExpiryDate(cp.expiryDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setScheduledAt(cp.scheduledAt || '');
    setTargetGroupIds(cp.customerGroupIds || []);
    setTargetSegmentIds(cp.allowedSegmentIds || []);
    setTargetPhonesText((cp.allowedCustomerPhones || []).join(', '));
    setActiveTab('create');
  };

  const handleDuplicateDiscount = (cp: PromoCode) => {
    setEditingId(null);
    setCode(`${cp.code}-COPY`);
    setTitle(cp.title ? `${cp.title} (Copy)` : '');
    setDescription(cp.description || '');
    setDiscountType(cp.discountType);
    setDiscountValue(String(cp.discountValue || 0));
    setMaxDiscountAmount(cp.maxDiscountAmount ? String(cp.maxDiscountAmount) : '');
    setApplicableCategories(cp.applicableCategories || []);
    setScope(cp.scope || 'all');
    setMinOrderAmount(String(cp.minOrderValue ?? 0));
    setMaxOrderAmount(cp.maxOrderAmount ? String(cp.maxOrderAmount) : '');
    setMaxUsageLimit(String(cp.maxUsageLimit || 100));
    setPerUserLimit(String(cp.perCustomerLimit || 1));
    setStartDate(new Date().toISOString().slice(0, 10));
    setExpiryDate(cp.expiryDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setScheduledAt('');
    setTargetGroupIds(cp.customerGroupIds || []);
    setTargetSegmentIds(cp.allowedSegmentIds || []);
    setTargetPhonesText((cp.allowedCustomerPhones || []).join(', '));
    setActiveTab('create');
    onNotify?.('info', `Loaded copy of ${cp.code} into editor.`);
  };

  const usageStats = useMemo(() => {
    const couponOrders = orders
      .filter((o) => Boolean(o.couponCode && o.couponCode.trim()))
      .slice()
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const perCoupon = new Map<string, { redemptions: number; discountTotal: number; orderTotal: number }>();
    couponOrders.forEach((o) => {
      const key = (o.couponCode || '').trim().toUpperCase();
      if (!key) return;
      const cur = perCoupon.get(key) || { redemptions: 0, discountTotal: 0, orderTotal: 0 };
      cur.redemptions += 1;
      cur.discountTotal += Number(o.discount || 0);
      cur.orderTotal += Number(o.total || 0);
      perCoupon.set(key, cur);
    });

    const totalDiscounted = couponOrders.reduce((sum, o) => sum + Number(o.discount || 0), 0);
    const totalRedemptions = Math.max(
      couponOrders.length,
      coupons.reduce((sum, c) => sum + Number(c.usedCount || 0), 0)
    );
    const activeCoupons = coupons.filter((c) => getEffectiveDiscountStatus(c) === 'Active').length;
    const scheduledCoupons = coupons.filter((c) => getEffectiveDiscountStatus(c) === 'Scheduled').length;
    const expiredCoupons = coupons.filter((c) => getEffectiveDiscountStatus(c) === 'Expired').length;

    return {
      couponOrders,
      perCoupon,
      totalDiscounted,
      totalRedemptions,
      activeCoupons,
      scheduledCoupons,
      expiredCoupons,
    };
  }, [orders, coupons]);

  const filteredCoupons = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return coupons.filter((cp) => {
      const eff = getEffectiveDiscountStatus(cp);
      if (statusFilter !== 'All' && eff !== statusFilter) return false;
      if (typeFilter !== 'All' && cp.discountType !== typeFilter) return false;
      if (q) {
        const hit =
          cp.code.toLowerCase().includes(q) ||
          (cp.title || '').toLowerCase().includes(q) ||
          (cp.description || '').toLowerCase().includes(q) ||
          (cp.scope || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [coupons, listSearch, statusFilter, typeFilter]);

  const filteredUsageOrders = useMemo(() => {
    const q = usageSearch.trim().toLowerCase();
    return usageStats.couponOrders.filter((ord) => {
      if (usageCodeFilter !== 'All' && (ord.couponCode || '').trim().toUpperCase() !== usageCodeFilter) return false;
      if (!matchesCrmDateRange(ord.date, usageDatePreset, usageFromDate, usageToDate)) return false;
      if (q) {
        const hit =
          (ord.orderNumber || String(ord.id)).toLowerCase().includes(q) ||
          (ord.customer || '').toLowerCase().includes(q) ||
          (ord.phone || '').includes(q) ||
          (ord.couponCode || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [usageStats.couponOrders, usageCodeFilter, usageDatePreset, usageFromDate, usageToDate, usageSearch]);

  const buildPromoFromForm = (mode: 'activate' | 'draft' | 'schedule'): PromoCode | null => {
    if (!code.trim()) {
      onNotify?.('error', 'Promo code is required.');
      return null;
    }
    const cleanCode = code.trim().toUpperCase();
    const phones = targetPhonesText
      .split(/[,\s\n]+/)
      .map(normalizeBdPhone)
      .filter((p) => p.length >= 10);

    const existing = editingId ? coupons.find((c) => c.id === editingId) : undefined;
    const effectiveStart = mode === 'schedule' ? (scheduledAt || startDate) : startDate;

    return {
      id: editingId || Date.now(),
      code: cleanCode,
      title: title.trim() || undefined,
      description: description.trim() || undefined,
      discountType,
      discountValue: discountType === 'free_delivery' ? 0 : Math.max(1, Number(discountValue) || 10),
      maxDiscountAmount: maxDiscountAmount ? Math.max(0, Number(maxDiscountAmount)) : undefined,
      freeDelivery: discountType === 'free_delivery',
      minOrderValue: Math.max(0, Number(minOrderAmount) || 0),
      maxOrderAmount: maxOrderAmount ? Number(maxOrderAmount) : undefined,
      maxUsageLimit: Math.max(1, Number(maxUsageLimit) || 100),
      usedCount: existing?.usedCount || 0,
      perCustomerLimit: Math.max(1, Number(perUserLimit) || 1),
      startDate: effectiveStart,
      expiryDate,
      scheduledAt: mode === 'schedule' ? effectiveStart : scheduledAt || undefined,
      isDraft: mode === 'draft',
      status: mode === 'draft' ? 'Disabled' : 'Active',
      scope,
      applicableCategories: applicableCategories.length > 0 ? applicableCategories : undefined,
      customerGroupIds: targetGroupIds,
      allowedSegmentIds: targetSegmentIds,
      allowedCustomerPhones: phones,
      usageHistory: existing?.usageHistory,
    };
  };

  const submitDiscount = (mode: 'activate' | 'draft' | 'schedule') => {
    if (!canManage) return;
    const promo = buildPromoFromForm(mode);
    if (!promo) return;

    onSaveCoupon(promo);

    if (refTitle.trim() && onSaveDiscountReferences) {
      const refRec: DiscountReferenceRecord = {
        id: `dref-${Date.now()}`,
        title: refTitle.trim(),
        referenceCode: promo.code,
        referenceName: refAuthorizer.trim() || 'CRM Campaign',
        discountType: promo.discountType === 'free_delivery' ? 'fixed' : promo.discountType,
        discountValue: promo.discountValue,
        validFrom: promo.startDate || startDate,
        validTo: promo.expiryDate,
        status: mode === 'draft' ? 'Inactive' : 'Active',
        createdAt: new Date().toISOString(),
      };
      onSaveDiscountReferences([refRec, ...discountReferences]);
    }

    resetForm();
    setActiveTab('list');
    const msg =
      mode === 'draft'
        ? `Discount ${promo.code} saved as draft.`
        : mode === 'schedule'
        ? `Discount ${promo.code} scheduled for ${promo.scheduledAt}.`
        : `Discount code ${promo.code} saved & synced to Checkout.`;
    onNotify?.('success', msg);
  };

  const handleToggleStatus = (promo: PromoCode) => {
    if (!canManage) return;
    const nextStatus = promo.status === 'Active' ? 'Disabled' : 'Active';
    onSaveCoupon({ ...promo, isDraft: false, status: nextStatus });
    onNotify?.('info', `${promo.code} marked ${nextStatus}.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget || !canManage || !onSaveCouponsBatch) return;
    onSaveCouponsBatch(coupons.filter((c) => c.id !== deleteTarget.id));
    onNotify?.('info', `Discount ${deleteTarget.code} deleted.`);
    setDeleteTarget(null);
  };

  const handleExportUsage = (fmt: 'csv' | 'xlsx') => {
    const columns = [
      { key: 'orderId', label: 'Order ID' },
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'code', label: 'Coupon Code' },
      { key: 'discount', label: 'Discount Applied (BDT)' },
      { key: 'total', label: 'Order Total (BDT)' },
      { key: 'date', label: 'Date' },
      { key: 'status', label: 'Order Status' },
    ];
    const rows = filteredUsageOrders.map((o) => ({
      orderId: o.orderNumber || `#${o.id}`,
      customer: o.customer,
      phone: o.phone,
      code: o.couponCode || '',
      discount: Number(o.discount || 0),
      total: Number(o.total || 0),
      date: (o.date || '').slice(0, 16).replace('T', ' '),
      status: o.status,
    }));
    const fn = `alvina_discount_usage_${new Date().toISOString().slice(0, 10)}`;
    if (fmt === 'csv') exportRowsToCsv(`${fn}.csv`, columns, rows);
    else exportRowsToXlsx(`${fn}.xlsx`, 'Discount Usage', columns, rows);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers &amp; CRM / Discounts
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ডিসকাউন্ট ও কুপন হাব' : 'Customer Discount Hub'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কাস্টমার গ্রুপ, সেগমেন্ট, ভিআইপি, জন্মদিন ও প্রথম ক্রয়ের জন্য কুপন যা ওয়েবসাইট চেকআউটে সরাসরি যাচাই হয়'
              : 'Group, segment, VIP, repeat-purchase, and targeted promo rules validated live at Storefront Checkout'}
          </p>
        </div>
        {canManage && activeTab !== 'create' && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setActiveTab('create');
            }}
            className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন ডিসকাউন্ট' : 'Create Discount'}</span>
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs — Deep Contrast */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        {[
          { id: 'list' as const, label: isBn ? `ডিসকাউন্ট তালিকা (${coupons.length})` : `Discount List (${coupons.length})`, icon: List },
          { id: 'create' as const, label: editingId ? (isBn ? 'ডিসকাউন্ট এডিট' : 'Edit Discount') : (isBn ? 'ডিসকাউন্ট তৈরি' : 'Create Discount'), icon: Plus },
          { id: 'usage' as const, label: isBn ? `ব্যবহার ও অডিট (${usageStats.totalRedemptions})` : `Discount Usage (${usageStats.totalRedemptions})`, icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
                active ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Discount List */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {/* 6 Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Discounts', val: coupons.length, filter: 'All' as const, tone: 'text-[var(--admin-text)]' },
              { label: 'Active', val: usageStats.activeCoupons, filter: 'Active' as const, tone: 'text-emerald-600' },
              { label: 'Scheduled', val: usageStats.scheduledCoupons, filter: 'Scheduled' as const, tone: 'text-sky-600' },
              { label: 'Expired', val: usageStats.expiredCoupons, filter: 'Expired' as const, tone: 'text-rose-600' },
              { label: 'Total Usage', val: usageStats.totalRedemptions, filter: null, tone: 'text-[#831843]' },
              { label: 'Total Discount Amount', val: `৳${usageStats.totalDiscounted.toLocaleString()}`, filter: null, tone: 'text-[#EC4899]' },
            ].map((k) => {
              const active = k.filter !== null && statusFilter === k.filter;
              return (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => k.filter && setStatusFilter(k.filter)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${k.filter ? 'cursor-pointer' : 'cursor-default'} ${
                    active
                      ? 'bg-[#831843] border-[#831843] text-white shadow-sm'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/50'
                  }`}
                >
                  <div className={`text-[11px] font-semibold uppercase ${active ? 'text-white/80' : 'text-[var(--admin-text-muted)]'}`}>
                    {k.label}
                  </div>
                  <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${active ? 'text-white' : k.tone}`}>
                    {k.val}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Search + Status + Type Filter Pills */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder="Search promo code, title, description, or scope..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] focus:outline-none focus:border-[#831843]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Active', 'Scheduled', 'Disabled', 'Expired', 'Draft'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] transition-all cursor-pointer ${
                      statusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--admin-text-muted)] mr-1">Type:</span>
              {([
                { id: 'All' as const, label: 'All Types' },
                { id: 'percentage' as const, label: 'Percentage (%)' },
                { id: 'fixed' as const, label: 'Fixed (৳)' },
                { id: 'free_delivery' as const, label: 'Free Delivery' },
              ]).map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setTypeFilter(tp.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] transition-all cursor-pointer ${
                    typeFilter === tp.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Discount Table */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3.5">Code &amp; Name</th>
                    <th className="p-3.5">Offer</th>
                    <th className="p-3.5">Target Scope &amp; Categories</th>
                    <th className="p-3.5">Min / Max Order</th>
                    <th className="p-3.5">Validity Window</th>
                    <th className="p-3.5 text-center">Usage</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredCoupons.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No discount codes match your active filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCoupons.map((cp) => {
                      const liveStats = usageStats.perCoupon.get(cp.code.toUpperCase());
                      const used = Math.max(cp.usedCount || 0, liveStats?.redemptions || 0);
                      const effStatus = getEffectiveDiscountStatus(cp);
                      return (
                        <tr key={cp.id} className="hover:bg-[#FDF2F8]/35">
                          <td className="p-3.5">
                            <div className="font-mono font-bold text-[#831843]">{cp.code}</div>
                            {cp.title && <div className="text-[11px] font-semibold text-[var(--admin-text)]">{cp.title}</div>}
                          </td>
                          <td className="p-3.5 font-mono font-bold">
                            {cp.discountType === 'free_delivery'
                              ? 'Free Delivery'
                              : cp.discountType === 'percentage'
                              ? `${cp.discountValue}% Off`
                              : `৳${cp.discountValue} Off`}
                            {cp.maxDiscountAmount ? (
                              <div className="text-[10px] font-normal text-[var(--admin-text-muted)]">Cap: ৳{cp.maxDiscountAmount}</div>
                            ) : null}
                          </td>
                          <td className="p-3.5 capitalize">
                            <span className="font-semibold">{(cp.scope || 'all').replace('_', ' ')}</span>
                            {cp.applicableCategories && cp.applicableCategories.length > 0 && (
                              <div className="text-[10px] text-[#831843] font-semibold">
                                {cp.applicableCategories.join(', ')}
                              </div>
                            )}
                            {cp.customerGroupIds && cp.customerGroupIds.length > 0 && (
                              <div className="text-[10px] text-[var(--admin-text-muted)]">
                                Groups: {cp.customerGroupIds.map((gid) => customerGroups.find((g) => g.id === gid)?.name || gid).join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5 font-mono">
                            ৳{cp.minOrderValue} {cp.maxOrderAmount ? `– ৳${cp.maxOrderAmount}` : '+'}
                          </td>
                          <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                            {cp.startDate || 'Now'} → {cp.expiryDate}
                          </td>
                          <td className="p-3.5 text-center font-mono tabular-nums">
                            {used} / {cp.maxUsageLimit}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                effStatus === 'Active'
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                  : effStatus === 'Scheduled'
                                  ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30'
                                  : effStatus === 'Draft'
                                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {effStatus}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewDiscount(cp)}
                                title="View Details"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setUsageCodeFilter(cp.code.toUpperCase());
                                  setActiveTab('usage');
                                }}
                                title="View Usage"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                              </button>
                              {canManage && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditDiscount(cp)}
                                    title="Edit Discount"
                                    className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateDiscount(cp)}
                                    title="Duplicate"
                                    className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStatus(cp)}
                                    title={cp.status === 'Active' ? 'Deactivate' : 'Activate'}
                                    className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                                  >
                                    <Power className="w-3.5 h-3.5" />
                                  </button>
                                  {onSaveCouponsBatch && (
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(cp)}
                                      title="Delete"
                                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </>
                              )}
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
        </div>
      )}

      {/* Tab 2: Create / Edit Discount */}
      {activeTab === 'create' && (
        canManage ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitDiscount('activate');
            }}
            className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="font-bold text-sm text-[var(--admin-text)]">
                  {editingId ? `Edit Discount (${code})` : 'Create Customer / Segment Discount'}
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Configure discount code, scope, categories, usage limits, or save as draft/schedule.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setActiveTab('list');
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold cursor-pointer"
              >
                Back to Discount List
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Discount Name / Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Eid VIP Loyalty 15% Off"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Description (Internal / Customer Note)</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details on eligibility or promo terms..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Promo Code *</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ALVINAVIP15"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono uppercase"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed' | 'free_delivery')}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (৳)</option>
                  <option value="free_delivery">Free Delivery</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Value *</label>
                <input
                  type="number"
                  min={discountType === 'free_delivery' ? 0 : 1}
                  required={discountType !== 'free_delivery'}
                  disabled={discountType === 'free_delivery'}
                  value={discountType === 'free_delivery' ? '0' : discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Max Discount Cap (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={maxDiscountAmount}
                  onChange={(e) => setMaxDiscountAmount(e.target.value)}
                  placeholder="Optional cap"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Target Scope</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as NonNullable<PromoCode['scope']>)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="all">All Customers</option>
                  <option value="vip">VIP Customers</option>
                  <option value="first_order">First Purchase Only</option>
                  <option value="repeat_purchase">Repeat Purchase</option>
                  <option value="birthday">Birthday Month Gift</option>
                  <option value="group">Specific Customer Group(s)</option>
                  <option value="segment">Specific Segment(s)</option>
                  <option value="customer_specific">Specific Mobile Number(s)</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Min Order (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Max Order (Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={maxOrderAmount}
                  onChange={(e) => setMaxOrderAmount(e.target.value)}
                  placeholder="No limit"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">End Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Schedule Date (Optional)</label>
                <input
                  type="date"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Total Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  value={maxUsageLimit}
                  onChange={(e) => setMaxUsageLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Per Customer Limit</label>
                <input
                  type="number"
                  min={1}
                  value={perUserLimit}
                  onChange={(e) => setPerUserLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>

            {/* Category Eligibility Pills — Deep Contrast */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[var(--admin-text-muted)] font-semibold mr-1">Eligible Categories:</span>
              <button
                type="button"
                onClick={() => setApplicableCategories([])}
                className={`px-3 py-1 rounded-lg border text-[11px] cursor-pointer ${
                  applicableCategories.length === 0 ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                }`}
              >
                All Categories
              </button>
              {DISCOUNT_CATEGORIES.map((cat) => {
                const active = applicableCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setApplicableCategories((p) => (active ? p.filter((x) => x !== cat) : [...p, cat]))
                    }
                    className={`px-3 py-1 rounded-lg border text-[11px] cursor-pointer ${
                      active ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {scope === 'group' && customerGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[var(--admin-text-muted)] font-semibold">Select Groups:</span>
                {customerGroups.map((g) => {
                  const active = targetGroupIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setTargetGroupIds((p) => (active ? p.filter((x) => x !== g.id) : [...p, g.id]))
                      }
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                        active ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>
            )}

            {scope === 'segment' && customerSegments.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[var(--admin-text-muted)] font-semibold">Select Segments:</span>
                {customerSegments.map((s) => {
                  const active = targetSegmentIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setTargetSegmentIds((p) => (active ? p.filter((x) => x !== s.id) : [...p, s.id]))
                      }
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                        active ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            )}

            {scope === 'customer_specific' && (
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Eligible Mobile Numbers</label>
                <input
                  value={targetPhonesText}
                  onChange={(e) => setTargetPhonesText(e.target.value)}
                  placeholder={`Eligible customer mobile numbers (comma separated). Database has ${unifiedCustomers.length} customers.`}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Campaign Label (Optional Audit Reference)</label>
                <input
                  value={refTitle}
                  onChange={(e) => setRefTitle(e.target.value)}
                  placeholder="e.g. Eid Loyalty Campaign"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Authorized By (Optional)</label>
                <input
                  value={refAuthorizer}
                  onChange={(e) => setRefAuthorizer(e.target.value)}
                  placeholder="e.g. Marketing Lead"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--admin-border)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveTab('list');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => submitDiscount('draft')}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => submitDiscount('schedule')}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" /> Schedule
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> {editingId ? 'Save & Activate' : 'Activate Discount'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="bg-[var(--admin-surface)] p-6 rounded-2xl border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
            You do not have permission to create customer discounts.
          </div>
        )
      )}

      {/* Tab 3: Discount Usage */}
      {activeTab === 'usage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <div className="text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">Total Redemptions</div>
              <div className="text-2xl font-bold font-mono text-[var(--admin-text)] mt-1">{usageStats.totalRedemptions}</div>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <div className="text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">Total Discounted</div>
              <div className="text-2xl font-bold font-mono text-[#831843] mt-1">৳{usageStats.totalDiscounted.toLocaleString()}</div>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <div className="text-[11px] font-semibold uppercase text-[var(--admin-text-muted)]">Active Coupons</div>
              <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">{usageStats.activeCoupons}</div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={usageSearch}
                    onChange={(e) => setUsageSearch(e.target.value)}
                    placeholder="Search order ID, customer, phone, code..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <select
                  value={usageCodeFilter}
                  onChange={(e) => setUsageCodeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-semibold"
                >
                  <option value="All">All Promo Codes</option>
                  {coupons.map((cp) => (
                    <option key={cp.id} value={cp.code.toUpperCase()}>
                      {cp.code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleExportUsage('csv')}
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportUsage('xlsx')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                </button>
              </div>
            </div>

            <CrmDateRangeBar
              preset={usageDatePreset}
              onPresetChange={setUsageDatePreset}
              fromDate={usageFromDate}
              toDate={usageToDate}
              onFromDateChange={setUsageFromDate}
              onToDateChange={setUsageToDate}
              onReset={() => {
                setUsageSearch('');
                setUsageCodeFilter('All');
                setUsageDatePreset('all');
                setUsageFromDate('');
                setUsageToDate('');
              }}
              isBn={isBn}
            />
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-sm">
              Orders Redeeming Discount Codes ({filteredUsageOrders.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Code</th>
                    <th className="p-3 text-right">Discount</th>
                    <th className="p-3 text-right">Order Total</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredUsageOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No order redemptions match the active filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsageOrders.slice(0, 100).map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#FDF2F8]/35">
                        <td className="p-3 font-mono font-bold">{ord.orderNumber || `#${ord.id}`}</td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{ord.customer}</div>
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{ord.phone}</div>
                        </td>
                        <td className="p-3 font-mono font-bold text-[#831843]">{ord.couponCode}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-600">
                          -৳{Number(ord.discount || 0).toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">৳{Number(ord.total || 0).toLocaleString()}</td>
                        <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                          {(ord.date || '').slice(0, 16).replace('T', ' ')}
                        </td>
                        <td className="p-3 font-semibold">{ord.status}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setViewOrderModal(ord)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> View Order
                          </button>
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

      {/* View Discount Modal */}
      {viewDiscount && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewDiscount(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <div>
                <div className="font-mono font-bold text-base text-[#831843]">{viewDiscount.code}</div>
                {viewDiscount.title && <div className="font-semibold text-[var(--admin-text)]">{viewDiscount.title}</div>}
              </div>
              <button type="button" onClick={() => setViewDiscount(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {viewDiscount.description && (
              <p className="text-[var(--admin-text-muted)]">{viewDiscount.description}</p>
            )}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Discount Offer</span>
                <span className="font-bold font-mono">
                  {viewDiscount.discountType === 'free_delivery'
                    ? 'Free Delivery'
                    : viewDiscount.discountType === 'percentage'
                    ? `${viewDiscount.discountValue}%`
                    : `৳${viewDiscount.discountValue}`}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Max Cap</span>
                <span className="font-bold font-mono">
                  {viewDiscount.maxDiscountAmount ? `৳${viewDiscount.maxDiscountAmount}` : 'No cap'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Scope</span>
                <span className="font-bold capitalize">{(viewDiscount.scope || 'all').replace('_', ' ')}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Categories</span>
                <span className="font-bold">
                  {viewDiscount.applicableCategories?.length ? viewDiscount.applicableCategories.join(', ') : 'All Categories'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Order Range</span>
                <span className="font-mono">
                  ৳{viewDiscount.minOrderValue} {viewDiscount.maxOrderAmount ? `– ৳${viewDiscount.maxOrderAmount}` : '+'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[var(--admin-text-muted)] block">Validity</span>
                <span className="font-mono">{viewDiscount.startDate || 'Now'} → {viewDiscount.expiryDate}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = viewDiscount;
                  setViewDiscount(null);
                  openEditDiscount(target);
                }}
                className="px-3.5 py-1.5 rounded-xl border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setViewDiscount(null)}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discount Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[#831843]/40 rounded-2xl p-5 space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h4 className="font-bold text-sm text-[#831843]">Checkout Discount Preview</h4>
              <button type="button" onClick={() => setPreviewOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] space-y-1.5">
              <div className="text-[10px] uppercase font-bold">Storefront Coupon Banner</div>
              <div className="text-lg font-mono font-bold">{(code || 'PROMOCODE').toUpperCase()}</div>
              <div className="font-semibold">
                {title || 'Special Customer Offer'} —{' '}
                {discountType === 'free_delivery'
                  ? 'Free Delivery'
                  : discountType === 'percentage'
                  ? `${discountValue}% Off`
                  : `৳${discountValue} Off`}
                {maxDiscountAmount ? ` (Up to ৳${maxDiscountAmount})` : ''}
              </div>
              <div className="text-[11px] opacity-85">
                Min Spend: ৳{minOrderAmount || 0} · Valid: {startDate} to {expiryDate}
              </div>
              <div className="text-[11px] opacity-85">
                Categories: {applicableCategories.length ? applicableCategories.join(', ') : 'All Products & Services'}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Order Modal */}
      {viewOrderModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewOrderModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h4 className="font-bold text-sm text-[#831843]">
                Order {viewOrderModal.orderNumber || `#${viewOrderModal.id}`} — Promo {viewOrderModal.couponCode}
              </h4>
              <button type="button" onClick={() => setViewOrderModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><span className="text-[var(--admin-text-muted)]">Customer:</span> <span className="font-bold">{viewOrderModal.customer}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Phone:</span> <span className="font-mono">{viewOrderModal.phone}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Discount:</span> <span className="font-mono font-bold text-emerald-600">-৳{Number(viewOrderModal.discount || 0).toLocaleString()}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Order Total:</span> <span className="font-mono font-bold">৳{Number(viewOrderModal.total || 0).toLocaleString()}</span></div>
            </div>
            <div className="border-t border-[var(--admin-border)] pt-2 max-h-48 overflow-y-auto space-y-1">
              {(viewOrderModal.items || []).map((it, idx) => (
                <div key={idx} className="flex items-center justify-between py-1 border-b border-[var(--admin-border)]/40">
                  <span>{it.name} × {it.qty}</span>
                  <span className="font-mono font-semibold">৳{(it.price * it.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewOrderModal(null)}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Discount Code"
        description={`Are you sure you want to permanently remove promo code ${deleteTarget?.code || ''}?`}
        confirmLabel="Delete Discount"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
