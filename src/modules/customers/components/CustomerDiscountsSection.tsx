import React, { useMemo, useState } from 'react';
import {
  PromoCode,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  DiscountReferenceRecord,
  Order,
  Language,
} from '../../../types';
import { UnifiedCustomerRecord, normalizeBdPhone } from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import { Tag, Plus, Power, Trash2, List, BarChart3 } from 'lucide-react';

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

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [scope, setScope] = useState<NonNullable<PromoCode['scope']>>('all');
  const [minOrderAmount, setMinOrderAmount] = useState('1000');
  const [maxOrderAmount, setMaxOrderAmount] = useState('');
  const [maxUsageLimit, setMaxUsageLimit] = useState('100');
  const [perUserLimit, setPerUserLimit] = useState('1');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [targetGroupIds, setTargetGroupIds] = useState<string[]>([]);
  const [targetSegmentIds, setTargetSegmentIds] = useState<string[]>([]);
  const [targetPhonesText, setTargetPhonesText] = useState('');

  // Quick reference discount note (reuses existing DiscountReferenceRecord)
  const [refTitle, setRefTitle] = useState('');
  const [refAuthorizer, setRefAuthorizer] = useState('');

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
    const activeCoupons = coupons.filter((c) => c.status === 'Active').length;

    return {
      couponOrders,
      perCoupon,
      totalDiscounted,
      totalRedemptions,
      activeCoupons,
    };
  }, [orders, coupons]);

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !code.trim()) return;
    const cleanCode = code.trim().toUpperCase();
    const phones = targetPhonesText
      .split(/[,\s\n]+/)
      .map(normalizeBdPhone)
      .filter((p) => p.length >= 10);

    const promo: PromoCode = {
      id: Date.now(),
      code: cleanCode,
      discountType,
      discountValue: Math.max(1, Number(discountValue) || 10),
      minOrderValue: Math.max(0, Number(minOrderAmount) || 0),
      maxOrderAmount: maxOrderAmount ? Number(maxOrderAmount) : undefined,
      maxUsageLimit: Math.max(1, Number(maxUsageLimit) || 100),
      usedCount: 0,
      perCustomerLimit: Math.max(1, Number(perUserLimit) || 1),
      startDate,
      expiryDate,
      status: 'Active',
      scope,
      customerGroupIds: targetGroupIds,
      allowedSegmentIds: targetSegmentIds,
      allowedCustomerPhones: phones,
    };

    onSaveCoupon(promo);

    if (refTitle.trim() && onSaveDiscountReferences) {
      const refRec: DiscountReferenceRecord = {
        id: `dref-${Date.now()}`,
        title: refTitle.trim(),
        referenceCode: cleanCode,
        referenceName: refAuthorizer.trim() || 'CRM Campaign',
        discountType,
        discountValue: promo.discountValue,
        validFrom: startDate,
        validTo: expiryDate,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
      onSaveDiscountReferences([refRec, ...discountReferences]);
    }

    setCode('');
    setTargetPhonesText('');
    setRefTitle('');
    setRefAuthorizer('');
    setActiveTab('list');
    onNotify?.('success', `Discount code ${cleanCode} created & synced to Checkout.`);
  };

  const handleToggleStatus = (promo: PromoCode) => {
    if (!canManage) return;
    const nextStatus = promo.status === 'Active' ? 'Disabled' : 'Active';
    onSaveCoupon({ ...promo, status: nextStatus });
  };

  const handleDeletePromo = (id: number) => {
    if (!canManage || !onSaveCouponsBatch) return;
    onSaveCouponsBatch(coupons.filter((c) => c.id !== id));
    onNotify?.('info', 'Discount removed.');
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
            onClick={() => setActiveTab('create')}
            className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন ডিসকাউন্ট' : 'Create Discount'}</span>
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        {[
          { id: 'list' as const, label: isBn ? `ডিসকাউন্ট তালিকা (${coupons.length})` : `Discount List (${coupons.length})`, icon: List },
          { id: 'create' as const, label: isBn ? 'ডিসকাউন্ট তৈরি' : 'Create Discount', icon: Plus },
          { id: 'usage' as const, label: isBn ? `ব্যবহার ও অডিট (${usageStats.totalRedemptions})` : `Discount Usage (${usageStats.totalRedemptions})`, icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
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
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Offer</th>
                  <th className="p-3.5">Target Scope</th>
                  <th className="p-3.5">Min / Max Order</th>
                  <th className="p-3.5">Validity Window</th>
                  <th className="p-3.5 text-center">Usage</th>
                  <th className="p-3.5">Status</th>
                  {canManage && <th className="p-3.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {coupons.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 8 : 7} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No discount codes configured yet. Switch to Create Discount to add one.
                    </td>
                  </tr>
                ) : (
                  coupons.map((cp) => {
                    const liveStats = usageStats.perCoupon.get(cp.code.toUpperCase());
                    const used = Math.max(cp.usedCount || 0, liveStats?.redemptions || 0);
                    return (
                      <tr key={cp.id} className="hover:bg-[#FDF2F8]/50">
                        <td className="p-3.5 font-mono font-bold text-[#831843]">{cp.code}</td>
                        <td className="p-3.5 font-mono font-bold">
                          {cp.discountType === 'percentage' ? `${cp.discountValue}% Off` : `৳${cp.discountValue} Off`}
                        </td>
                        <td className="p-3.5 capitalize">
                          {cp.scope || 'all'}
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
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                              cp.status === 'Active'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {cp.status}
                          </span>
                        </td>
                        {canManage && (
                          <td className="p-3.5 text-right space-x-1">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cp)}
                              title="Toggle Active/Disabled"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePromo(cp.id)}
                              title="Delete"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Create Discount */}
      {activeTab === 'create' && (
        canManage ? (
          <form
            onSubmit={handleCreatePromo}
            className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[var(--admin-text)]">Create Customer / Segment Discount</div>
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold cursor-pointer"
              >
                Back to Discount List
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Promo Code *</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ALVINAVIP15"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono uppercase"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (৳)</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Value *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Target Scope</label>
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
                <label className="block mb-1 text-[var(--admin-text-muted)]">Min Order (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Max Order (Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={maxOrderAmount}
                  onChange={(e) => setMaxOrderAmount(e.target.value)}
                  placeholder="No limit"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">End Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Total Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  value={maxUsageLimit}
                  onChange={(e) => setMaxUsageLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Per Customer Limit</label>
                <input
                  type="number"
                  min={1}
                  value={perUserLimit}
                  onChange={(e) => setPerUserLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Campaign Label</label>
                <input
                  value={refTitle}
                  onChange={(e) => setRefTitle(e.target.value)}
                  placeholder="e.g. Eid Loyalty"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Code
                </button>
              </div>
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
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        active ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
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
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        active ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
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
                <input
                  value={targetPhonesText}
                  onChange={(e) => setTargetPhonesText(e.target.value)}
                  placeholder={`Eligible customer mobile numbers (comma separated). Database has ${unifiedCustomers.length} customers.`}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            )}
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

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-sm">
              Orders Redeeming Discount Codes ({usageStats.couponOrders.length})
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {usageStats.couponOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No order redemptions recorded with coupon codes yet.
                      </td>
                    </tr>
                  ) : (
                    usageStats.couponOrders.slice(0, 80).map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#FDF2F8]/40">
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
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
