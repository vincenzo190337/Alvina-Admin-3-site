import React, { useState } from 'react';
import {
  PromoCode,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  DiscountReferenceRecord,
  Language,
} from '../../../types';
import { UnifiedCustomerRecord, normalizeBdPhone } from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import { Tag, Plus, Power, Trash2 } from 'lucide-react';

interface CustomerDiscountsSectionProps {
  coupons: PromoCode[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  discountReferences: DiscountReferenceRecord[];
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
            Customers & CRM / Discounts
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
      </div>

      {canManage && (
        <form
          onSubmit={handleCreatePromo}
          className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs"
        >
          <div className="font-bold text-sm text-[var(--admin-text)]">Create Customer / Segment Discount</div>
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
                onChange={(e) => setDiscountType(e.target.value as any)}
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
                onChange={(e) => setScope(e.target.value as any)}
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
      )}

      {/* Coupons & Usage History Table */}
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
              {coupons.map((cp) => (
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
                    {cp.usedCount} / {cp.maxUsageLimit}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
