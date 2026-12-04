import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Eye,
  History,
  Lock,
  Percent,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  CouponScope,
  DynamicCategory,
  Language,
  MembershipTier,
  Product,
  PromoCode,
  WebsiteOfferCampaign,
  WebsiteOfferCampaignType,
} from '../../types';
import { INITIAL_MEMBERSHIP_TIERS } from '../../data/initialData';
import { GalleryImageField } from '../../components/media/GalleryImageField';

interface WebsiteOffersCouponsViewProps {
  initialTab?: 'offers' | 'coupons';
  offerCampaigns?: WebsiteOfferCampaign[];
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  coupons?: PromoCode[];
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onSaveCoupon?: (c: PromoCode) => void;
  products?: Product[];
  dynamicCategories?: DynamicCategory[];
  membershipTiers?: MembershipTier[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const CAMPAIGN_TYPES: WebsiteOfferCampaignType[] = [
  'Regular Public Offer',
  'Members-Only Offer',
  'Flash Sale',
  'Limited-Time Discount',
  'Percentage Discount',
  'Fixed Discount',
  'Buy One Get One',
  'Bundle Discount',
  'Dress Offer',
  'Skincare Offer',
  'Category Offer',
  'Product Offer',
  'Free Delivery Offer',
  'First-Order Discount',
  'Birthday Campaign',
  'Wedding Anniversary Campaign',
  'New-Member Offer',
  'Special Coupon Campaign',
  'Early Access Campaign',
];

const COUPON_SCOPES: { id: CouponScope; label: string }[] = [
  { id: 'all', label: 'All Orders (Public)' },
  { id: 'first_order', label: 'First Order Only' },
  { id: 'member_only', label: 'Member Exclusive' },
  { id: 'birthday', label: 'Birthday Campaign' },
  { id: 'anniversary', label: 'Wedding Anniversary' },
  { id: 'referral', label: 'Referral Reward' },
  { id: 'product', label: 'Product Specific' },
  { id: 'category', label: 'Category Specific' },
  { id: 'customer_specific', label: 'Customer Specific (Phones)' },
];

export const WebsiteOffersCouponsView: React.FC<WebsiteOffersCouponsViewProps> = ({
  initialTab = 'offers',
  offerCampaigns = [],
  onSaveOfferCampaigns,
  coupons = [],
  onSaveCouponsBatch,
  onSaveCoupon,
  products = [],
  dynamicCategories = [],
  membershipTiers = INITIAL_MEMBERSHIP_TIERS,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'offers' | 'coupons'>(initialTab);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [editingCouponId, setEditingCouponId] = useState<number | null>(null);
  const [historyModalCoupon, setHistoryModalCoupon] = useState<PromoCode | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [offerForm, setOfferForm] = useState<Omit<WebsiteOfferCampaign, 'id'>>({
    name: '',
    type: 'Regular Public Offer',
    bannerImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    description: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    startTime: '00:00',
    endTime: '23:59',
    discountType: 'percentage',
    discountAmount: 10,
    division: 'All',
    eligibleCategories: [],
    eligibleProductIds: [],
    minOrderValue: 0,
    maxDiscount: 1000,
    requiresAccount: false,
    eligibleTiers: [],
    couponCode: '',
    usageLimit: 500,
    perCustomerLimit: 2,
    usedCount: 0,
    status: 'Active',
  });

  const [couponForm, setCouponForm] = useState<{
    code: string;
    title: string;
    discountType: PromoCode['discountType'];
    discountValue: number;
    maxDiscountAmount: number;
    freeDelivery: boolean;
    scope: CouponScope;
    applicableCategoriesText: string;
    applicableProductIds: number[];
    allowedCustomerPhonesText: string;
    allowedMembershipTiers: string[];
    minOrderValue: number;
    maxUsageLimit: number;
    perCustomerLimit: number;
    expiryDate: string;
    status: PromoCode['status'];
  }>({
    code: '',
    title: '',
    discountType: 'percentage',
    discountValue: 10,
    maxDiscountAmount: 800,
    freeDelivery: false,
    scope: 'all',
    applicableCategoriesText: '',
    applicableProductIds: [],
    allowedCustomerPhonesText: '',
    allowedMembershipTiers: [],
    minOrderValue: 500,
    maxUsageLimit: 200,
    perCustomerLimit: 1,
    expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: 'Active',
  });

  const categoryChoices = useMemo(() => {
    const set = new Set<string>();
    dynamicCategories.forEach((c) => set.add(c.name));
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [dynamicCategories, products]);

  const handleSaveOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerForm.name.trim()) return;
    if (editingOfferId) {
      onSaveOfferCampaigns?.(
        offerCampaigns.map((c) => (c.id === editingOfferId ? { ...offerForm, id: editingOfferId } : c))
      );
      setEditingOfferId(null);
      onNotify?.('success', 'Offer campaign updated.');
    } else {
      onSaveOfferCampaigns?.([
        { ...offerForm, id: `cmp-${Date.now()}` },
        ...offerCampaigns,
      ]);
      onNotify?.('success', 'Offer campaign created.');
    }
    setOfferForm({
      name: '',
      type: 'Regular Public Offer',
      bannerImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      description: '',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      startTime: '00:00',
      endTime: '23:59',
      discountType: 'percentage',
      discountAmount: 10,
      division: 'All',
      eligibleCategories: [],
      eligibleProductIds: [],
      minOrderValue: 0,
      maxDiscount: 1000,
      requiresAccount: false,
      eligibleTiers: [],
      couponCode: '',
      usageLimit: 500,
      perCustomerLimit: 2,
      usedCount: 0,
      status: 'Active',
    });
  };

  const generateRandomCouponCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCouponForm((prev) => ({ ...prev, code: `ALV${suffix}` }));
  };

  const handleSaveCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponForm.code.trim().toUpperCase();
    if (!cleanCode) return;

    const existing = editingCouponId ? coupons.find((c) => c.id === editingCouponId) : undefined;
    const payload: PromoCode = {
      id: editingCouponId || Date.now(),
      code: cleanCode,
      title: couponForm.title.trim() || cleanCode,
      discountType: couponForm.discountType,
      discountValue: couponForm.discountType === 'free_delivery' ? 0 : Number(couponForm.discountValue || 0),
      maxDiscountAmount: Number(couponForm.maxDiscountAmount || 0) || undefined,
      freeDelivery: couponForm.freeDelivery || couponForm.discountType === 'free_delivery',
      scope: couponForm.scope,
      applicableCategories: couponForm.applicableCategoriesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      applicableProductIds: couponForm.applicableProductIds,
      allowedCustomerPhones: couponForm.allowedCustomerPhonesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      allowedMembershipTiers: couponForm.allowedMembershipTiers,
      minOrderValue: Number(couponForm.minOrderValue || 0),
      maxUsageLimit: Number(couponForm.maxUsageLimit || 100),
      perCustomerLimit: Number(couponForm.perCustomerLimit || 1),
      usedCount: existing?.usedCount ?? 0,
      expiryDate: couponForm.expiryDate,
      status: couponForm.status,
      usageHistory: existing?.usageHistory || [],
    };

    if (onSaveCouponsBatch) {
      const next = editingCouponId
        ? coupons.map((c) => (c.id === editingCouponId ? payload : c))
        : [payload, ...coupons];
      onSaveCouponsBatch(next);
    } else {
      onSaveCoupon?.(payload);
    }
    setEditingCouponId(null);
    onNotify?.('success', `Coupon ${cleanCode} saved.`);
    setCouponForm({
      code: '',
      title: '',
      discountType: 'percentage',
      discountValue: 10,
      maxDiscountAmount: 800,
      freeDelivery: false,
      scope: 'all',
      applicableCategoriesText: '',
      applicableProductIds: [],
      allowedCustomerPhonesText: '',
      allowedMembershipTiers: [],
      minOrderValue: 500,
      maxUsageLimit: 200,
      perCustomerLimit: 1,
      expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: 'Active',
    });
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#60A5FA]" />
            <span>
              {isBn
                ? 'ওয়েবসাইট অফার ও কুপন'
                : 'Website Offers & Coupons'}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('offers')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'offers'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Offers & Campaigns ({offerCampaigns.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('coupons')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'coupons'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Website Coupons ({coupons.length})
          </button>
        </div>
      </div>

      {/* TAB 1: OFFERS & CAMPAIGNS */}
      {activeTab === 'offers' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveOffer}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingOfferId ? 'Edit Offer Campaign' : 'Create Offer Campaign'}
              </h3>
              {editingOfferId && (
                <button
                  type="button"
                  onClick={() => setEditingOfferId(null)}
                  className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                value={offerForm.name}
                onChange={(e) => setOfferForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Campaign Name *"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <select
                value={offerForm.type}
                onChange={(e) => {
                  const nextType = e.target.value as WebsiteOfferCampaignType;
                  const defaultMember =
                    nextType === 'Members-Only Offer' ||
                    nextType === 'Birthday Campaign' ||
                    nextType === 'Wedding Anniversary Campaign' ||
                    nextType === 'New-Member Offer' ||
                    nextType === 'Early Access Campaign';
                  setOfferForm((p) => ({
                    ...p,
                    type: nextType,
                    requiresAccount: defaultMember ? true : p.requiresAccount,
                  }));
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                {CAMPAIGN_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
              <select
                value={offerForm.division || 'All'}
                onChange={(e) => setOfferForm((p) => ({ ...p, division: e.target.value as any }))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="All">All Divisions (Dress + Skincare)</option>
                <option value="Dress">Dress Division Only</option>
                <option value="Skincare">Skincare Division Only</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={offerForm.description}
              onChange={(e) => setOfferForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Campaign description & customer terms..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />

            <GalleryImageField
              label={isBn ? 'ক্যাম্পেইন ব্যানার ছবি' : 'Campaign Banner Image'}
              value={offerForm.bannerImage}
              onChange={(url) => setOfferForm((p) => ({ ...p, bannerImage: url }))}
              folder="Banners"
              previewShape="landscape"
              lang={lang}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Start Date</label>
                <input
                  type="date"
                  value={offerForm.startDate}
                  onChange={(e) => setOfferForm((p) => ({ ...p, startDate: e.target.value }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Start Time</label>
                <input
                  type="time"
                  value={offerForm.startTime}
                  onChange={(e) => setOfferForm((p) => ({ ...p, startTime: e.target.value }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">End Date</label>
                <input
                  type="date"
                  value={offerForm.endDate}
                  onChange={(e) => setOfferForm((p) => ({ ...p, endDate: e.target.value }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">End Time</label>
                <input
                  type="time"
                  value={offerForm.endTime}
                  onChange={(e) => setOfferForm((p) => ({ ...p, endTime: e.target.value }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Discount Type</label>
                <select
                  value={offerForm.discountType}
                  onChange={(e) => setOfferForm((p) => ({ ...p, discountType: e.target.value as any }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="percentage">% Percent</option>
                  <option value="fixed">৳ Fixed</option>
                  <option value="free_delivery">Free Delivery</option>
                  <option value="bogo">BOGO</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Amount</label>
                <input
                  type="number"
                  min={0}
                  value={offerForm.discountAmount}
                  onChange={(e) => setOfferForm((p) => ({ ...p, discountAmount: Number(e.target.value) }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Order ৳</label>
                <input
                  type="number"
                  min={0}
                  value={offerForm.minOrderValue}
                  onChange={(e) => setOfferForm((p) => ({ ...p, minOrderValue: Number(e.target.value) }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Max Discount ৳</label>
                <input
                  type="number"
                  min={0}
                  value={offerForm.maxDiscount}
                  onChange={(e) => setOfferForm((p) => ({ ...p, maxDiscount: Number(e.target.value) }))}
                  className="w-full px-2 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                value={offerForm.couponCode || ''}
                onChange={(e) => setOfferForm((p) => ({ ...p, couponCode: e.target.value.toUpperCase() }))}
                placeholder="Optional Coupon Code"
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                type="number"
                min={1}
                value={offerForm.usageLimit}
                onChange={(e) => setOfferForm((p) => ({ ...p, usageLimit: Number(e.target.value) }))}
                placeholder="Total Usage Limit"
                title="Total Usage Limit"
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                type="number"
                min={1}
                value={offerForm.perCustomerLimit}
                onChange={(e) => setOfferForm((p) => ({ ...p, perCustomerLimit: Number(e.target.value) }))}
                placeholder="Per Customer"
                title="Per Customer Limit"
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>

            <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-[var(--admin-text)] flex items-center gap-1.5">
                  {offerForm.requiresAccount ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5 text-emerald-400" />}
                  Require Customer Account Login (Member-Exclusive Offer)
                </span>
                <input
                  type="checkbox"
                  checked={offerForm.requiresAccount}
                  onChange={(e) => setOfferForm((p) => ({ ...p, requiresAccount: e.target.checked }))}
                  className="accent-[#0F2342]"
                />
              </label>

              {offerForm.requiresAccount && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {membershipTiers.map((tier) => {
                    const selected = offerForm.eligibleTiers.includes(tier.id);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() =>
                          setOfferForm((p) => ({
                            ...p,
                            eligibleTiers: selected
                              ? p.eligibleTiers.filter((id) => id !== tier.id)
                              : [...p.eligibleTiers, tier.id],
                          }))
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          selected
                            ? 'bg-[#0F2342] text-white border-[#0F2342]'
                            : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                        }`}
                      >
                        {tier.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                  Eligible Categories (Optional)
                </label>
                <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap gap-1">
                  {categoryChoices.map((cat) => {
                    const active = offerForm.eligibleCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setOfferForm((p) => ({
                            ...p,
                            eligibleCategories: active
                              ? p.eligibleCategories.filter((c) => c !== cat)
                              : [...p.eligibleCategories, cat],
                          }))
                        }
                        className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                          active ? 'bg-[#0F2342] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                  Eligible Products (Optional)
                </label>
                <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                  {products.slice(0, 24).map((prod) => {
                    const active = offerForm.eligibleProductIds.includes(prod.id);
                    return (
                      <label key={prod.id} className="flex items-center gap-1.5 text-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(e) =>
                            setOfferForm((p) => ({
                              ...p,
                              eligibleProductIds: e.target.checked
                                ? [...p.eligibleProductIds, prod.id]
                                : p.eligibleProductIds.filter((id) => id !== prod.id),
                            }))
                          }
                        />
                        <span className="truncate text-[var(--admin-text)]">{prod.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <select
                value={offerForm.status}
                onChange={(e) => setOfferForm((p) => ({ ...p, status: e.target.value as any }))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
              >
                <option value="Active">Active</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingOfferId ? 'Update Campaign' : 'Save Offer Campaign'}</span>
              </button>
            </div>
          </form>

          <div className="xl:col-span-7 space-y-3">
            {offerCampaigns.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
                No website offer campaigns configured yet.
              </div>
            ) : (
              offerCampaigns.map((cmp) => (
                <div
                  key={cmp.id}
                  className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row gap-4 justify-between"
                >
                  <div className="flex gap-3 min-w-0">
                    {cmp.bannerImage && (
                      <img
                        src={cmp.bannerImage}
                        alt={cmp.name}
                        className="w-16 h-16 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sm text-[var(--admin-text)]">{cmp.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0F2342] text-white">
                          {cmp.type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            cmp.requiresAccount
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {cmp.requiresAccount ? 'Member Login Required' : 'Public Offer'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            cmp.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : cmp.status === 'Scheduled'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-slate-500/20 text-slate-300'
                          }`}
                        >
                          {cmp.status}
                        </span>
                      </div>
                      <p className="text-[var(--admin-text-muted)] line-clamp-2">{cmp.description}</p>
                      <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[var(--admin-soft-text)]">
                        <span>
                          Discount:{' '}
                          {cmp.discountType === 'percentage'
                            ? `${cmp.discountAmount}%`
                            : cmp.discountType === 'fixed'
                            ? `৳${cmp.discountAmount}`
                            : cmp.discountType.toUpperCase()}
                        </span>
                        <span>Division: {cmp.division || 'All'}</span>
                        <span>
                          <Calendar className="w-3 h-3 inline mr-1" />
                          {cmp.startDate} → {cmp.endDate}
                        </span>
                        {cmp.couponCode && <span>Code: {cmp.couponCode}</span>}
                        <span>
                          Used: {cmp.usedCount}/{cmp.usageLimit}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOfferId(cmp.id);
                        const { id: _id, ...rest } = cmp;
                        setOfferForm(rest);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:bg-[#0F2342] hover:text-white cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveOfferCampaigns?.(
                          offerCampaigns.map((c) =>
                            c.id === cmp.id
                              ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active' }
                              : c
                          )
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold cursor-pointer"
                    >
                      {cmp.status === 'Active' ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveOfferCampaigns?.(offerCampaigns.filter((c) => c.id !== cmp.id))
                      }
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete Campaign"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WEBSITE COUPONS */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveCouponSubmit}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingCouponId ? 'Edit Website Coupon' : 'Create Website Coupon'}
              </h3>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={() => setEditingCouponId(null)}
                  className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                required
                value={couponForm.code}
                onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="Coupon Code * (e.g. ALVINA10)"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono uppercase outline-none"
              />
              <button
                type="button"
                onClick={generateRandomCouponCode}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:bg-[#0F2342] hover:text-white cursor-pointer"
              >
                Generate
              </button>
            </div>

            <input
              value={couponForm.title}
              onChange={(e) => setCouponForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Coupon Title / Display Label (e.g. Eid 15% Off)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Coupon Scope</label>
                <select
                  value={couponForm.scope}
                  onChange={(e) => setCouponForm((p) => ({ ...p, scope: e.target.value as CouponScope }))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {COUPON_SCOPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Discount Type</label>
                <select
                  value={couponForm.discountType}
                  onChange={(e) =>
                    setCouponForm((p) => ({
                      ...p,
                      discountType: e.target.value as PromoCode['discountType'],
                      freeDelivery: e.target.value === 'free_delivery' ? true : p.freeDelivery,
                    }))
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (৳)</option>
                  <option value="free_delivery">Free Delivery Only</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Value</label>
                <input
                  type="number"
                  min={0}
                  disabled={couponForm.discountType === 'free_delivery'}
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm((p) => ({ ...p, discountValue: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Max Discount ৳</label>
                <input
                  type="number"
                  min={0}
                  value={couponForm.maxDiscountAmount}
                  onChange={(e) => setCouponForm((p) => ({ ...p, maxDiscountAmount: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Order ৳</label>
                <input
                  type="number"
                  min={0}
                  value={couponForm.minOrderValue}
                  onChange={(e) => setCouponForm((p) => ({ ...p, minOrderValue: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Max Uses</label>
                <input
                  type="number"
                  min={1}
                  value={couponForm.maxUsageLimit}
                  onChange={(e) => setCouponForm((p) => ({ ...p, maxUsageLimit: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Per Customer</label>
                <input
                  type="number"
                  min={1}
                  value={couponForm.perCustomerLimit}
                  onChange={(e) => setCouponForm((p) => ({ ...p, perCustomerLimit: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={couponForm.expiryDate}
                  onChange={(e) => setCouponForm((p) => ({ ...p, expiryDate: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={couponForm.freeDelivery}
                onChange={(e) => setCouponForm((p) => ({ ...p, freeDelivery: e.target.checked }))}
                className="accent-[#0F2342]"
              />
              <span className="text-[var(--admin-text)] font-semibold">
                Also grant Free Delivery when this coupon is applied
              </span>
            </label>

            {couponForm.scope === 'category' && (
              <input
                value={couponForm.applicableCategoriesText}
                onChange={(e) => setCouponForm((p) => ({ ...p, applicableCategoriesText: e.target.value }))}
                placeholder="Applicable Categories (comma-separated, e.g. Skincare, Anarkali)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            )}

            {couponForm.scope === 'customer_specific' && (
              <input
                value={couponForm.allowedCustomerPhonesText}
                onChange={(e) => setCouponForm((p) => ({ ...p, allowedCustomerPhonesText: e.target.value }))}
                placeholder="Allowed Customer Mobiles (comma-separated)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            )}

            {couponForm.scope === 'member_only' && (
              <div className="flex flex-wrap gap-1.5">
                {membershipTiers.map((tier) => {
                  const selected = couponForm.allowedMembershipTiers.includes(tier.id);
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() =>
                        setCouponForm((p) => ({
                          ...p,
                          allowedMembershipTiers: selected
                            ? p.allowedMembershipTiers.filter((t) => t !== tier.id)
                            : [...p.allowedMembershipTiers, tier.id],
                        }))
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        selected
                          ? 'bg-[#0F2342] text-white border-[#0F2342]'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                      }`}
                    >
                      {tier.name}
                    </button>
                  );
                })}
              </div>
            )}

            {couponForm.scope === 'product' && (
              <div className="max-h-28 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                {products.slice(0, 30).map((prod) => (
                  <label key={prod.id} className="flex items-center gap-1.5 text-[10px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={couponForm.applicableProductIds.includes(prod.id)}
                      onChange={(e) =>
                        setCouponForm((p) => ({
                          ...p,
                          applicableProductIds: e.target.checked
                            ? [...p.applicableProductIds, prod.id]
                            : p.applicableProductIds.filter((id) => id !== prod.id),
                        }))
                      }
                    />
                    <span className="truncate text-[var(--admin-text)]">{prod.name}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <select
                value={couponForm.status}
                onChange={(e) => setCouponForm((p) => ({ ...p, status: e.target.value as PromoCode['status'] }))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
              >
                <option value="Active">Active</option>
                <option value="Disabled">Disabled</option>
                <option value="Expired">Expired</option>
              </select>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Tag className="w-4 h-4" />
                <span>{editingCouponId ? 'Update Coupon' : 'Save Coupon'}</span>
              </button>
            </div>
          </form>

          <div className="xl:col-span-7 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Code</th>
                    <th className="p-3">Scope & Discount</th>
                    <th className="p-3">Min / Max</th>
                    <th className="p-3">Used</th>
                    <th className="p-3">Expiry</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#60A5FA]">{c.code}</span>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(c.code);
                              setCopiedCode(c.code);
                              setTimeout(() => setCopiedCode(null), 1500);
                            }}
                            className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                            title="Copy Code"
                          >
                            {copiedCode === c.code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                        {c.title && <div className="text-[10px] text-[var(--admin-text-muted)]">{c.title}</div>}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-[var(--admin-text)]">
                          {c.discountType === 'free_delivery'
                            ? 'Free Delivery'
                            : c.discountType === 'percentage'
                            ? `${c.discountValue}% OFF`
                            : `৳${c.discountValue} OFF`}
                          {c.freeDelivery && c.discountType !== 'free_delivery' && ' + Free Delivery'}
                        </div>
                        <div className="text-[10px] text-[var(--admin-text-muted)] capitalize">
                          {(c.scope || 'all').replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-[var(--admin-text)]">
                        Min ৳{c.minOrderValue}
                        {c.maxDiscountAmount ? ` · Cap ৳${c.maxDiscountAmount}` : ''}
                      </td>
                      <td className="p-3 font-mono">
                        {c.usedCount}/{c.maxUsageLimit}
                      </td>
                      <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">{c.expiryDate}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : c.status === 'Disabled'
                              ? 'bg-slate-500/20 text-slate-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setHistoryModalCoupon(c)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] cursor-pointer"
                          title="Usage History"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCouponId(c.id);
                            setCouponForm({
                              code: c.code,
                              title: c.title || '',
                              discountType: c.discountType,
                              discountValue: c.discountValue,
                              maxDiscountAmount: c.maxDiscountAmount || 0,
                              freeDelivery: Boolean(c.freeDelivery),
                              scope: c.scope || 'all',
                              applicableCategoriesText: (c.applicableCategories || []).join(', '),
                              applicableProductIds: c.applicableProductIds || [],
                              allowedCustomerPhonesText: (c.allowedCustomerPhones || []).join(', '),
                              allowedMembershipTiers: c.allowedMembershipTiers || [],
                              minOrderValue: c.minOrderValue,
                              maxUsageLimit: c.maxUsageLimit,
                              perCustomerLimit: c.perCustomerLimit || 1,
                              expiryDate: c.expiryDate,
                              status: c.status,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)] font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = c.status === 'Active' ? 'Disabled' : 'Active';
                            if (onSaveCouponsBatch) {
                              onSaveCouponsBatch(coupons.map((item) => (item.id === c.id ? { ...item, status: nextStatus } : item)));
                            } else {
                              onSaveCoupon?.({ ...c, status: nextStatus });
                            }
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text-muted)] cursor-pointer"
                        >
                          {c.status === 'Active' ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Coupon Usage History Modal */}
      {historyModalCoupon && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setHistoryModalCoupon(null)}
        >
          <div
            className="w-full max-w-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h4 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#60A5FA]" />
                <span>Usage History — {historyModalCoupon.code}</span>
              </h4>
              <button type="button" onClick={() => setHistoryModalCoupon(null)} className="cursor-pointer">
                <X className="w-4 h-4 text-[var(--admin-text-muted)]" />
              </button>
            </div>
            {(historyModalCoupon.usageHistory || []).length === 0 ? (
              <div className="p-6 text-center text-[var(--admin-text-muted)]">
                No verified redemptions recorded for this coupon yet.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--admin-border)]">
                {(historyModalCoupon.usageHistory || []).map((u, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">Order #{u.orderId}</div>
                      <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{u.customerPhone}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-emerald-400">-৳{u.discountApplied}</div>
                      <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                        {u.usedAt.slice(0, 16).replace('T', ' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
