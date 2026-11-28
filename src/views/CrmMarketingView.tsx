import React, { useState, useEffect, useMemo } from 'react';
import {
  CrmCustomer,
  PromoCode,
  FlashSale,
  GiftCard,
  LoyaltyAccount,
  AffiliatePartner,
  MarketingCampaign,
  SupportTicket,
  Order,
  Language,
} from '../types';
import {
  Users,
  Tag,
  Zap,
  Gift,
  Share2,
  MessageSquare,
  Plus,
  Phone,
  X,
  Search,
  ShoppingBag,
  Calendar,
  MapPin,
  Trash2,
} from 'lucide-react';
import { LiveFraudCheckerWidget } from '../components/LiveFraudCheckerWidget';

interface CrmMarketingViewProps {
  customers: CrmCustomer[];
  orders?: Order[];
  coupons: PromoCode[];
  flashSales: FlashSale[];
  giftCards: GiftCard[];
  loyalty: LoyaltyAccount[];
  affiliates: AffiliatePartner[];
  campaigns: MarketingCampaign[];
  tickets?: SupportTicket[];
  userRole?: string;
  onToggleBlacklist: (customerId: number) => void;
  onSaveCoupon: (c: PromoCode) => void;
  onUpdateCoupon?: (c: PromoCode) => void;
  onSaveFlashSale?: (fs: FlashSale) => void;
  onUpdateFlashSale?: (fs: FlashSale) => void;
  onDeleteFlashSale?: (id: number) => void;
  onSaveGiftCard?: (gc: GiftCard) => void;
  onUpdateGiftCard?: (gc: GiftCard) => void;
  onSaveLoyalty?: (ly: LoyaltyAccount) => void;
  onUpdateLoyalty?: (ly: LoyaltyAccount) => void;
  onSaveAffiliate?: (af: AffiliatePartner) => void;
  onUpdateAffiliate?: (af: AffiliatePartner) => void;
  onSaveCampaign: (cmp: MarketingCampaign) => void;
  onUpdateCampaign?: (cmp: MarketingCampaign) => void;
  onOpenCustomerProfile?: (phone: string) => void;
  initialTab?: 'crm' | 'coupons' | 'flashSales' | 'giftCards' | 'loyalty' | 'affiliates' | 'marketing';
  hideHeaderTabs?: boolean;
  lang?: Language;
}

type ChannelFilter = 'All' | 'Website' | 'Showroom' | 'Manual';

const classifyOrderChannel = (source?: string): Exclude<ChannelFilter, 'All'> => {
  const s = (source || '').toLowerCase();
  if (s.includes('website') || s.includes('web') || s.includes('online')) return 'Website';
  if (s.includes('pos') || s.includes('showroom')) return 'Showroom';
  return 'Manual';
};

export const CrmMarketingView: React.FC<CrmMarketingViewProps> = ({
  customers,
  orders = [],
  coupons,
  flashSales,
  giftCards,
  loyalty,
  affiliates,
  campaigns,
  userRole = 'Admin',
  onToggleBlacklist,
  onSaveCoupon,
  onUpdateCoupon,
  onSaveFlashSale,
  onUpdateFlashSale,
  onDeleteFlashSale,
  onSaveGiftCard,
  onUpdateGiftCard,
  onSaveLoyalty,
  onSaveAffiliate,
  onSaveCampaign,
  onOpenCustomerProfile,
  initialTab = 'crm',
  hideHeaderTabs = false,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'crm' | 'coupons' | 'flashSales' | 'giftCards' | 'loyalty' | 'affiliates' | 'marketing'>(initialTab);
  const [selectedCheckerPhone, setSelectedCheckerPhone] = useState('');
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('All');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CrmCustomer | null>(null);

  const canSuperEdit = userRole === 'Admin' || userRole === 'Merchant' || userRole === 'Super Admin';

  // Super Edit active modal targets
  const [editingCoupon, setEditingCoupon] = useState<PromoCode | null>(null);
  const [editingGiftCard, setEditingGiftCard] = useState<GiftCard | null>(null);
  const [editingFlashSale, setEditingFlashSale] = useState<FlashSale | null>(null);
  const [isAddFlashOpen, setIsAddFlashOpen] = useState(false);
  const [fsTitle, setFsTitle] = useState('');
  const [fsPercent, setFsPercent] = useState(20);
  const [fsCategory, setFsCategory] = useState('All Categories');
  const [fsStart, setFsStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [fsEnd, setFsEnd] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));

  // Loyalty Add/Adjust
  const [lyName, setLyName] = useState('');
  const [lyPhone, setLyPhone] = useState('');
  const [lyPoints, setLyPoints] = useState(100);

  // Affiliate Add/Edit
  const [afName, setAfName] = useState('');
  const [afPhone, setAfPhone] = useState('');
  const [afCode, setAfCode] = useState('');
  const [afRate, setAfRate] = useState(5);

  // Campaign Add/Edit
  const [cmpName, setCmpName] = useState('');
  const [cmpChannel, setCmpChannel] = useState<'SMS' | 'WhatsApp' | 'Email'>('WhatsApp');
  const [cmpAudience, setCmpAudience] = useState<'All Customers' | 'Repeat Buyers' | 'Abandoned Cart' | 'Dhaka Customers'>('All Customers');
  const [cmpTemplate, setCmpTemplate] = useState('');

  // New Gift Card form state
  const [isAddGiftCardOpen, setIsAddGiftCardOpen] = useState(false);
  const [newGcCode, setNewGcCode] = useState('');
  const [newGcCustomer, setNewGcCustomer] = useState('');
  const [newGcPhone, setNewGcPhone] = useState('');
  const [newGcAmount, setNewGcAmount] = useState<number>(2000);
  const [giftCardError, setGiftCardError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Global Escape handler for all open modals
  useEffect(() => {
    if (!selectedCustomer && !isAddGiftCardOpen && !editingCoupon && !editingGiftCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCustomer(null);
        setIsAddGiftCardOpen(false);
        setEditingCoupon(null);
        setEditingGiftCard(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedCustomer, isAddGiftCardOpen, editingCoupon, editingGiftCard]);

  // Compute order links & channels per customer
  const customerInsights = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const map = new Map<
      number,
      { matchedOrders: Order[]; channels: Set<Exclude<ChannelFilter, 'All'>>; joinDate: string }
    >();

    customers.forEach((c) => {
      const matched = activeOrders.filter(
        (o) =>
          (c.phone && o.phone.includes(c.phone)) ||
          o.customer.trim().toLowerCase() === c.name.trim().toLowerCase()
      );
      const channels = new Set<Exclude<ChannelFilter, 'All'>>();
      matched.forEach((o) => channels.add(classifyOrderChannel(o.source)));
      if (channels.size === 0) {
        if (c.tags.some((t) => t.toLowerCase().includes('web'))) channels.add('Website');
        else if (c.tags.some((t) => t.toLowerCase().includes('pos') || t.toLowerCase().includes('showroom')))
          channels.add('Showroom');
        else channels.add('Manual');
      }
      const dates = matched
        .map((o) => o.date)
        .filter(Boolean)
        .sort();
      const joinDate = dates[0] || new Date(c.id > 1000000 ? c.id : Date.now()).toISOString().slice(0, 10);

      map.set(c.id, { matchedOrders: matched, channels, joinDate });
    });

    return map;
  }, [customers, orders]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      const info = customerInsights.get(c.id);
      if (channelFilter !== 'All' && !info?.channels.has(channelFilter)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [customers, customerInsights, channelFilter, customerSearch]);

  // Quick coupon create
  const [couponCode, setCouponCode] = useState('');
  const [couponVal, setCouponVal] = useState<number>(10);
  const [couponMin, setCouponMin] = useState<number>(2000);

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const cp: PromoCode = {
      id: Date.now(),
      code: couponCode.trim().toUpperCase(),
      discountType: 'percentage',
      discountValue: couponVal,
      minOrderValue: couponMin,
      maxUsageLimit: 100,
      usedCount: 0,
      expiryDate: '2026-11-30',
      status: 'Active',
    };
    onSaveCoupon(cp);
    setCouponCode('');
  };

  const selectedCustomerInfo = selectedCustomer ? customerInsights.get(selectedCustomer.id) : undefined;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      {!hideHeaderTabs && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              {tab === 'crm' && <Users className="w-5 h-5 text-[var(--admin-text)]" />}
              {tab === 'coupons' && <Tag className="w-5 h-5 text-[var(--admin-text)]" />}
              {tab === 'flashSales' && <Zap className="w-5 h-5 text-[var(--admin-text)]" />}
              {tab === 'giftCards' && <Gift className="w-5 h-5 text-[var(--admin-text)]" />}
              {tab === 'affiliates' && <Share2 className="w-5 h-5 text-[var(--admin-text)]" />}
              {tab === 'marketing' && <MessageSquare className="w-5 h-5 text-[var(--admin-text)]" />}
              <span>
                {tab === 'crm' && (isBn ? 'কাস্টমার ডাটাবেজ' : 'Customers')}
                {tab === 'coupons' && (isBn ? 'প্রোমো কোড' : 'Promo Codes')}
                {tab === 'flashSales' && (isBn ? 'ফ্ল্যাশ সেল' : 'Flash Sales')}
                {tab === 'giftCards' && (isBn ? 'গিফট কার্ড' : 'Gift Cards')}
                {tab === 'loyalty' && (isBn ? 'লয়ালটি' : 'Loyalty Points')}
                {tab === 'affiliates' && (isBn ? 'অ্যাফিলিয়েট' : 'Affiliates')}
                {tab === 'marketing' && (isBn ? 'ক্যাম্পেইন' : 'Campaigns')}
              </span>
            </h2>
          </div>

          <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] overflow-x-auto">
            {[
              { id: 'crm', label: isBn ? 'গ্রাহক তালিকা' : 'Customers & CRM' },
              { id: 'coupons', label: isBn ? 'কুপন' : 'Coupons' },
              { id: 'flashSales', label: isBn ? 'ফ্ল্যাশ সেল' : 'Flash Sales' },
              { id: 'giftCards', label: isBn ? 'গিফট কার্ড' : 'Gift Cards' },
              { id: 'loyalty', label: isBn ? 'লয়ালটি' : 'Loyalty Points' },
              { id: 'affiliates', label: isBn ? 'অ্যাফিলিয়েট' : 'Affiliates' },
              { id: 'marketing', label: isBn ? 'ক্যাম্পেইন' : 'Campaigns' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 1. CRM & FRAUD CHECKER TAB */}
      {tab === 'crm' && (
        <div className="space-y-4">
          <LiveFraudCheckerWidget
            initialPhone={selectedCheckerPhone}
            crmCustomers={customers}
            onSelectPhone={(p) => setSelectedCheckerPhone(p)}
            compact={true}
            lang={lang}
          />

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <span className="font-bold text-[var(--admin-text)] text-sm">
                  {isBn ? 'গ্রাহক তালিকা' : 'Customer Directory'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Channel Filter Tabs */}
                <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
                  {(['All', 'Website', 'Showroom', 'Manual'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannelFilter(ch)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        channelFilter === ch
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder={isBn ? 'নাম বা ফোন খুঁজুন...' : 'Search name or phone...'}
                    className="pl-8 pr-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">{isBn ? 'গ্রাহকের নাম' : 'Customer Name'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'ফোন (ফ্রড চেক)' : 'Phone (Fraud Check)'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'চ্যানেল ও যোগদান' : 'Channel & Joined'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'অর্ডার (ডেলিভার্ড / বাতিল)' : 'Orders (Delv / Cancel)'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'মোট ক্রয়' : 'Total Spent'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'রিস্ক স্কোর' : 'Fraud Risk'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো গ্রাহক পাওয়া যায়নি' : 'No customers matched this filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const info = customerInsights.get(c.id);
                      const channelsList = info ? Array.from(info.channels) : ['Manual'];
                      return (
                        <tr
                          key={c.id}
                          onClick={() => {
                            if (onOpenCustomerProfile) onOpenCustomerProfile(c.phone);
                            else setSelectedCustomer(c);
                          }}
                          className="hover:bg-[var(--admin-soft-bg)] cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[var(--admin-text)] hover:text-[var(--admin-soft-text)]">{c.name}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] truncate max-w-[200px]">{c.address}</div>
                          </td>
                          <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setSelectedCheckerPhone(c.phone)}
                              className="font-mono text-[var(--admin-soft-text)] hover:text-[var(--admin-text)] underline underline-offset-2 flex items-center gap-1 font-semibold cursor-pointer"
                              title={isBn ? 'লাইভ ফ্রড স্কোর দেখুন' : 'Check live fraud report'}
                            >
                              <Phone className="w-3 h-3 text-[#60A5FA]" />
                              <span>{c.phone}</span>
                            </button>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap gap-1 mb-0.5">
                              {channelsList.map((ch) => (
                                <span
                                  key={ch}
                                  className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[10px] font-semibold"
                                >
                                  {ch}
                                </span>
                              ))}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                              {info?.joinDate} • {info?.matchedOrders.length || 0}{' '}
                              {isBn ? 'অর্ডার' : 'orders'}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono">
                            <span className="text-[#36c98b] font-bold">{c.deliveredCount} Delv</span>
                            <span className="text-[var(--admin-text-muted)]"> / </span>
                            <span className="text-[var(--admin-error-text)] font-bold">{c.cancelledCount} Cancel</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-[#60A5FA] tabular-nums">
                            ৳{c.totalSpent.toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                c.fraudRiskScore === 'Safe'
                                  ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                                  : c.fraudRiskScore === 'Moderate'
                                  ? 'bg-[var(--admin-warning-bg)] text-[#fcd34d]'
                                  : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                              }`}
                            >
                              {c.fraudRiskScore}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => onToggleBlacklist(c.id)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                c.isBlacklisted
                                  ? 'bg-[#ff6b83] text-black font-bold'
                                  : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)]'
                              }`}
                            >
                              {c.isBlacklisted
                                ? (isBn ? 'ব্লকলিস্টেড' : 'Blacklisted')
                                : (isBn ? 'ব্লক করুন' : 'Block')}
                            </button>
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

      {/* 2. PROMO CODES TAB */}
      {tab === 'coupons' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm">
            <h3 className="font-bold text-[var(--admin-text)] text-xs mb-3">
              {isBn ? 'নতুন প্রোমো কোড তৈরি করুন' : 'Create New Promo Code'}
            </h3>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                required
                placeholder="PROMO CODE (e.g. EID20)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono uppercase outline-none focus:border-[#2563EB]"
              />
              <input
                type="number"
                min={1}
                max={99}
                placeholder="Discount %"
                value={couponVal}
                onChange={(e) => setCouponVal(Number(e.target.value))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                type="number"
                min={500}
                placeholder="Min Order Value (৳)"
                value={couponMin}
                onChange={(e) => setCouponMin(Number(e.target.value))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
              >
                {isBn ? '+ কুপন যোগ করুন' : '+ Create Coupon'}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {coupons.map((cp) => (
              <div key={cp.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-base font-bold text-[#60A5FA]">{cp.code}</span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] ${
                        cp.status === 'Active'
                          ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                          : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                      }`}
                    >
                      {cp.status}
                    </span>
                    {canSuperEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingCoupon({ ...cp })}
                        className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#1D4ED8] hover:text-white text-[10px] font-bold cursor-pointer"
                      >
                        {isBn ? 'এডিট' : 'Edit'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-sm font-semibold text-[var(--admin-text)]">
                  {cp.discountValue}% Off on order &gt; ৳{cp.minOrderValue}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)] flex justify-between pt-2 border-t border-[var(--admin-border)]">
                  <span>{isBn ? `ব্যবহার: ${cp.usedCount} বার` : `Used: ${cp.usedCount}x`}</span>
                  <span>{isBn ? `মেয়াদ: ${cp.expiryDate}` : `Expires: ${cp.expiryDate}`}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. FLASH SALES TAB (Full CRUD) */}
      {tab === 'flashSales' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ফ্ল্যাশ সেল ও ডিসকাউন্ট ক্যাম্পেইন' : 'Flash Sale Campaigns'}
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'নতুন ফ্ল্যাশ সেল তৈরি বা সক্রিয় সেল এডিট করুন' : 'Create and manage time-bound flash sale offers'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFsTitle('');
                setFsPercent(20);
                setFsCategory('All Categories');
                setIsAddFlashOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ফ্ল্যাশ সেল' : 'New Flash Sale'}</span>
            </button>
          </div>

          {isAddFlashOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fsTitle.trim()) return;
                onSaveFlashSale?.({
                  id: Date.now(),
                  title: fsTitle.trim(),
                  discountPercent: Math.max(1, Math.min(90, fsPercent)),
                  applicableCategory: fsCategory,
                  startTime: fsStart,
                  endTime: fsEnd,
                  status: 'Live Now',
                });
                setIsAddFlashOpen(false);
              }}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs"
            >
              <input
                required
                value={fsTitle}
                onChange={(e) => setFsTitle(e.target.value)}
                placeholder={isBn ? 'ফ্ল্যাশ সেল শিরোনাম' : 'Flash Sale Title'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                type="number"
                min={1}
                max={90}
                value={fsPercent}
                onChange={(e) => setFsPercent(Number(e.target.value))}
                placeholder="Discount %"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
              <input
                value={fsCategory}
                onChange={(e) => setFsCategory(e.target.value)}
                placeholder="Category"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={fsStart}
                  onChange={(e) => setFsStart(e.target.value)}
                  className="w-1/2 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="date"
                  value={fsEnd}
                  onChange={(e) => setFsEnd(e.target.value)}
                  className="w-1/2 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
                {isBn ? 'সেভ করুন' : 'Create Sale'}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {flashSales.map((fs) => (
              <div key={fs.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[#60A5FA] text-xs font-bold flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    <span>{fs.discountPercent}% Flash Discount</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#36c98b]">{fs.status}</span>
                    {onUpdateFlashSale && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditingFlashSale(fs)}
                          className="px-2 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[#60A5FA] text-[10px] font-bold cursor-pointer"
                        >
                          {isBn ? 'এডিট' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFlashSale({
                              ...fs,
                              status: fs.status === 'Live Now' ? 'Ended' : 'Live Now',
                            })
                          }
                          className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          {fs.status === 'Live Now' ? (isBn ? 'বন্ধ' : 'Pause') : (isBn ? 'চালু' : 'Activate')}
                        </button>
                      </>
                    )}
                    {onDeleteFlashSale && (
                      <button
                        type="button"
                        onClick={() => onDeleteFlashSale(fs.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="font-bold text-[var(--admin-text)] text-base">{fs.title}</h3>
                <div className="text-xs text-[var(--admin-text)]">
                  {isBn ? `ক্যাটাগরি: ${fs.applicableCategory}` : `Category: ${fs.applicableCategory}`}
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] font-mono text-xs text-[var(--admin-soft-text)] flex justify-between">
                  <span>Start: {fs.startTime}</span>
                  <span>End: {fs.endTime}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GIFT CARDS TAB */}
      {tab === 'giftCards' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ডিজিটাল গিফট কার্ড ও স্টোর ক্রেডিট' : 'Digital Gift Cards & Store Credit'}
              </span>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'গ্রাহকের জন্য প্রিপেইড কার্ড ইস্যু ও ব্যালেন্স ম্যানেজমেন্ট' : 'Issue prepaid cards and manage customer credit balances'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGiftCardError('');
                setNewGcCode('GIFT-' + Math.floor(1000 + Math.random() * 9000));
                setNewGcCustomer('');
                setNewGcPhone('');
                setNewGcAmount(2000);
                setIsAddGiftCardOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন গিফট কার্ড ইস্যু' : 'Issue Gift Card'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {giftCards.map((g) => (
              <div key={g.id} className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm space-y-2">
                <div className="flex justify-between items-center text-xs text-[var(--admin-text-muted)]">
                  <span>ALVINA Digital Gift Card</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#36c98b] font-semibold">{g.status}</span>
                    {canSuperEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingGiftCard({ ...g })}
                        className="px-2 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] hover:bg-[#1D4ED8] hover:text-white text-[10px] font-bold cursor-pointer"
                      >
                        {isBn ? 'এডিট' : 'Edit'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="font-mono text-base font-bold text-[var(--admin-text)] tracking-wider">{g.code}</div>
                <div className="flex justify-between items-end pt-2">
                  <div>
                    <div className="text-xs text-[var(--admin-text)]">{g.customerName}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{g.customerPhone}</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ব্যালেন্স:' : 'Balance:'}</span>
                    <div className="font-mono text-lg font-bold text-[#60A5FA] tabular-nums">৳{g.balance}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. LOYALTY POINTS TAB (Add/Adjust CRUD) */}
      {tab === 'loyalty' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'লয়ালটি রিওয়ার্ডস প্রোগ্রাম রুলস' : 'Loyalty Rewards Tiers & Member Points'}
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'প্রতি ১০০ টাকা কেনাকাটায় ১ পয়েন্ট অর্জন (১ পয়েন্ট = ১ টাকা ছাড়)'
                  : '1 point earned per ৳100 spent (1 point = ৳1 redemption value)'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">Silver (0 - 500)</span>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)]">Gold (501 - 1500)</span>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-warning-bg)] text-[#fbbf24]">VIP (1500+)</span>
            </div>
          </div>

          {onSaveLoyalty && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!lyName.trim() || !lyPhone.trim()) return;
                const pts = Math.max(0, lyPoints);
                const tier = pts >= 1500 ? 'VIP' : pts > 500 ? 'Gold' : 'Silver';
                onSaveLoyalty({
                  id: Date.now(),
                  customerName: lyName.trim(),
                  customerPhone: lyPhone.trim(),
                  points: pts,
                  tier: tier as any,
                  lifetimeEarned: pts,
                });
                setLyName('');
                setLyPhone('');
                setLyPoints(100);
              }}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
            >
              <input
                required
                value={lyName}
                onChange={(e) => setLyName(e.target.value)}
                placeholder={isBn ? 'কাস্টমারের নাম' : 'Customer Name'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <input
                required
                value={lyPhone}
                onChange={(e) => setLyPhone(e.target.value)}
                placeholder={isBn ? 'ফোন নম্বর' : 'Phone Number'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <input
                type="number"
                value={lyPoints}
                onChange={(e) => setLyPoints(Number(e.target.value))}
                placeholder="Points"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
                {isBn ? '+ পয়েন্ট যোগ / আপডেট' : '+ Award / Add Member'}
              </button>
            </form>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">{isBn ? 'গ্রাহক' : 'Customer'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'ফোন' : 'Phone'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'টিয়ার' : 'Tier'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'বর্তমান পয়েন্ট' : 'Current Points'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'মোট অর্জিত' : 'Lifetime Earned'}</th>
                    {onSaveLoyalty && <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Adjust'}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {loyalty.map((ly) => (
                    <tr key={ly.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">{ly.customerName}</td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{ly.customerPhone}</td>
                      <td className="py-3 px-3 font-bold text-[#60A5FA]">{ly.tier}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#36c98b] tabular-nums">{ly.points} pts</td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text)] tabular-nums">{ly.lifetimeEarned} pts</td>
                      {onSaveLoyalty && (
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const nextPts = ly.points + 50;
                              onSaveLoyalty({
                                ...ly,
                                points: nextPts,
                                lifetimeEarned: ly.lifetimeEarned + 50,
                                tier: (nextPts >= 1500 ? 'VIP' : nextPts > 500 ? 'Gold' : 'Silver') as any,
                              });
                            }}
                            className="px-2 py-1 rounded bg-[#2563EB]/15 text-[#60A5FA] text-[10px] font-bold cursor-pointer"
                          >
                            +50 pts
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
      )}

      {/* 6. AFFILIATES TAB (Add / Edit CRUD) */}
      {tab === 'affiliates' && (
        <div className="space-y-4">
          {onSaveAffiliate && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!afName.trim() || !afCode.trim()) return;
                onSaveAffiliate({
                  id: Date.now(),
                  name: afName.trim(),
                  phone: afPhone.trim() || '01700000000',
                  affiliateCode: afCode.trim().toUpperCase(),
                  commissionRate: Math.max(1, afRate),
                  referredOrdersCount: 0,
                  totalSalesGenerated: 0,
                  earningsBalance: 0,
                  paidEarnings: 0,
                  status: 'Active',
                });
                setAfName('');
                setAfPhone('');
                setAfCode('');
                setAfRate(5);
              }}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs"
            >
              <input
                required
                value={afName}
                onChange={(e) => setAfName(e.target.value)}
                placeholder={isBn ? 'পার্টনার নাম' : 'Partner Name'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <input
                value={afPhone}
                onChange={(e) => setAfPhone(e.target.value)}
                placeholder={isBn ? 'ফোন' : 'Phone'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <input
                required
                value={afCode}
                onChange={(e) => setAfCode(e.target.value)}
                placeholder="Code (e.g. ALV-SARA)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono uppercase"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={afRate}
                onChange={(e) => setAfRate(Number(e.target.value))}
                placeholder="Commission %"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
                {isBn ? '+ পার্টনার যোগ' : '+ Add Affiliate'}
              </button>
            </form>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">{isBn ? 'পার্টনার' : 'Partner'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'কোড' : 'Affiliate Code'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'কমিশন' : 'Commission'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'অর্ডার' : 'Orders'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'মোট বিক্রি' : 'Total Sales'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'পেয়েবল' : 'Payable Balance'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {affiliates.map((af) => (
                    <tr key={af.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--admin-text)]">{af.name}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{af.phone}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-soft-text)] font-bold">{af.affiliateCode}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[var(--admin-text)]">{af.commissionRate}%</td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text)] tabular-nums">{af.referredOrdersCount}</td>
                      <td className="py-3 px-3 font-mono font-semibold text-[#60A5FA] tabular-nums">
                        ৳{af.totalSalesGenerated.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#36c98b] tabular-nums">
                        ৳{af.earningsBalance}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAffiliate?.({
                              ...af,
                              status: af.status === 'Active' ? 'Paused' : 'Active',
                            })
                          }
                          className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] cursor-pointer"
                        >
                          {af.status}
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

      {/* 7. MARKETING CAMPAIGNS TAB (Create / Edit CRUD) */}
      {tab === 'marketing' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cmpName.trim() || !cmpTemplate.trim()) return;
              onSaveCampaign({
                id: Date.now(),
                name: cmpName.trim(),
                channel: cmpChannel,
                targetAudience: cmpAudience,
                messageTemplate: cmpTemplate.trim(),
                scheduledTime: new Date().toISOString().slice(0, 16),
                sentCount: 0,
                deliveredRate: '0%',
                status: 'Scheduled',
              });
              setCmpName('');
              setCmpTemplate('');
            }}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs"
          >
            <input
              required
              value={cmpName}
              onChange={(e) => setCmpName(e.target.value)}
              placeholder={isBn ? 'ক্যাম্পেইনের নাম' : 'Campaign Name'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
            <select
              value={cmpChannel}
              onChange={(e) => setCmpChannel(e.target.value as 'WhatsApp' | 'SMS' | 'Email')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="Email">Email</option>
            </select>
            <select
              value={cmpAudience}
              onChange={(e) =>
                setCmpAudience(
                  e.target.value as 'All Customers' | 'Repeat Buyers' | 'Abandoned Cart' | 'Dhaka Customers'
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              <option value="All Customers">{isBn ? 'সকল গ্রাহক' : 'All Customers'}</option>
              <option value="Repeat Buyers">{isBn ? 'রিপিট ক্রেতা' : 'Repeat Buyers'}</option>
              <option value="Abandoned Cart">{isBn ? 'অসম্পূর্ণ কার্ট' : 'Abandoned Cart'}</option>
              <option value="Dhaka Customers">{isBn ? 'ঢাকার গ্রাহক' : 'Dhaka Customers'}</option>
            </select>
            <input
              required
              value={cmpTemplate}
              onChange={(e) => setCmpTemplate(e.target.value)}
              placeholder={isBn ? 'মেসেজ টেমপ্লেট...' : 'Message template...'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
              {isBn ? '+ ক্যাম্পেইন সেভ' : '+ Create Campaign'}
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {campaigns.map((cmp) => (
              <div key={cmp.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[#60A5FA] text-xs font-semibold">
                    {cmp.channel} Campaign
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveCampaign({
                        ...cmp,
                        status: cmp.status === 'Sent' ? 'Scheduled' : 'Sent',
                      })
                    }
                    className="text-[11px] font-semibold text-[#36c98b] cursor-pointer"
                  >
                    {cmp.status}
                  </button>
                </div>
                <h3 className="font-bold text-[var(--admin-text)] text-sm">{cmp.name}</h3>
                <p className="text-xs text-[var(--admin-text)] bg-[var(--admin-surface)] p-3 rounded-xl border border-[var(--admin-border)] leading-relaxed">
                  &ldquo;{cmp.messageTemplate}&rdquo;
                </p>
                <div className="flex justify-between text-[11px] text-[var(--admin-text-muted)] pt-1">
                  <span>{isBn ? `টার্গেট: ${cmp.targetAudience}` : `Audience: ${cmp.targetAudience}`}</span>
                  <span>{isBn ? `ডেলিভারি রেট: ${cmp.deliveredRate}` : `Delivered: ${cmp.deliveredRate}`}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMER PROFILE & ORDER HISTORY MODAL */}
      {selectedCustomer && (
        <div
          onClick={() => setSelectedCustomer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#60A5FA]" />
                  <span>{selectedCustomer.name}</span>
                </h3>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span className="font-mono text-[var(--admin-soft-text)] flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {selectedCustomer.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />{' '}
                    {isBn ? 'যোগদান:' : 'Joined:'} {selectedCustomerInfo?.joinDate || 'N/A'}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {selectedCustomer.address}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <span className="text-[10px] text-[var(--admin-text-muted)] uppercase">{isBn ? 'মোট অর্ডার' : 'Total Orders'}</span>
                <div className="text-lg font-bold text-[var(--admin-text)] font-mono mt-0.5 tabular-nums">
                  {selectedCustomerInfo?.matchedOrders.length || selectedCustomer.totalOrders}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <span className="text-[10px] text-[var(--admin-text-muted)] uppercase">{isBn ? 'সফল / বাতিল' : 'Delv / Cancelled'}</span>
                <div className="text-sm font-bold text-[#36c98b] font-mono mt-1">
                  {selectedCustomer.deliveredCount} / <span className="text-[var(--admin-error-text)]">{selectedCustomer.cancelledCount}</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <span className="text-[10px] text-[var(--admin-text-muted)] uppercase">{isBn ? 'মোট ক্রয়' : 'Lifetime Spend'}</span>
                <div className="text-lg font-bold text-[#60A5FA] font-mono mt-0.5 tabular-nums">
                  ৳{selectedCustomer.totalSpent.toLocaleString()}
                </div>
              </div>
            </div>

            {selectedCustomer.notes && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <span className="font-bold text-[var(--admin-soft-text)] block mb-0.5">{isBn ? 'নোট:' : 'CRM Notes:'}</span>
                {selectedCustomer.notes}
              </div>
            )}

            <div className="space-y-2">
              <h4 className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>{isBn ? 'অর্ডার হিস্ট্রি' : 'Order History'}</span>
              </h4>
              {!selectedCustomerInfo || selectedCustomerInfo.matchedOrders.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো অর্ডার রেকর্ড পাওয়া যায়নি' : 'No matching order records found for this customer.'}
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]">
                      <tr>
                        <th className="p-2.5">{isBn ? 'অর্ডার' : 'Order #'}</th>
                        <th className="p-2.5">{isBn ? 'তারিখ' : 'Date'}</th>
                        <th className="p-2.5">{isBn ? 'সোর্স' : 'Channel'}</th>
                        <th className="p-2.5">{isBn ? 'আইটেম' : 'Items'}</th>
                        <th className="p-2.5 text-right">{isBn ? 'মোট' : 'Total'}</th>
                        <th className="p-2.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {selectedCustomerInfo.matchedOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="p-2.5 font-mono font-bold text-[var(--admin-text)]">#{o.id}</td>
                          <td className="p-2.5 font-mono text-[var(--admin-text-muted)]">{o.date}</td>
                          <td className="p-2.5 text-[var(--admin-soft-text)]">{o.source || 'Manual'}</td>
                          <td className="p-2.5 text-[var(--admin-text)]">{o.items.length} pcs</td>
                          <td className="p-2.5 text-right font-mono font-bold text-[var(--admin-text)] tabular-nums">
                            ৳{o.total.toLocaleString()}
                          </td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[10px]">
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Gift Card Modal */}
      {isAddGiftCardOpen && (
        <div
          onClick={() => setIsAddGiftCardOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'নতুন ডিজিটাল গিফট কার্ড তৈরি' : 'Issue New Digital Gift Card'}
              </h3>
              <button onClick={() => setIsAddGiftCardOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {giftCardError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 font-semibold">
                {giftCardError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newGcCode.trim() || !newGcCustomer.trim()) {
                  setGiftCardError(isBn ? 'কোড ও গ্রাহকের নাম আবশ্যক।' : 'Gift card code and customer name are required.');
                  return;
                }
                const gc: GiftCard = {
                  id: Date.now(),
                  code: newGcCode.trim().toUpperCase(),
                  customerName: newGcCustomer.trim(),
                  customerPhone: newGcPhone.trim() || '01XXXXXXXXX',
                  balance: Number(newGcAmount) || 2000,
                  originalAmount: Number(newGcAmount) || 2000,
                  issuedDate: new Date().toISOString().slice(0, 10),
                  expiryDate: '2027-12-31',
                  status: 'Active',
                };
                if (onSaveGiftCard) onSaveGiftCard(gc);
                setIsAddGiftCardOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কার্ড কোড *' : 'Unique Card Code *'}</label>
                <input
                  required
                  value={newGcCode}
                  onChange={(e) => setNewGcCode(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono uppercase outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'গ্রাহকের নাম *' : 'Customer Name *'}</label>
                  <input
                    required
                    value={newGcCustomer}
                    onChange={(e) => setNewGcCustomer(e.target.value)}
                    placeholder="Customer Name"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন নম্বর' : 'Phone Number'}</label>
                  <input
                    value={newGcPhone}
                    onChange={(e) => setNewGcPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ক্রেডিট ব্যালেন্স (৳) *' : 'Credit Balance (৳) *'}</label>
                <input
                  type="number"
                  min={100}
                  required
                  value={newGcAmount}
                  onChange={(e) => setNewGcAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsAddGiftCardOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'কার্ড ইস্যু করুন' : 'Issue Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Coupon Modal */}
      {editingCoupon && (
        <div
          onClick={() => setEditingCoupon(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? `কুপন এডিট (${editingCoupon.code})` : `Edit Coupon (${editingCoupon.code})`}
              </h3>
              <button onClick={() => setEditingCoupon(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কুপন কোড' : 'Promo Code'}</label>
                <input
                  value={editingCoupon.code}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono uppercase outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ছাড় (%)' : 'Discount (%)'}</label>
                  <input
                    type="number"
                    value={editingCoupon.discountValue}
                    onChange={(e) => setEditingCoupon({ ...editingCoupon, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'সর্বনিম্ন অর্ডার (৳)' : 'Min Order (৳)'}</label>
                  <input
                    type="number"
                    value={editingCoupon.minOrderValue}
                    onChange={(e) => setEditingCoupon({ ...editingCoupon, minOrderValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'মেয়াদ শেষ' : 'Expiry Date'}</label>
                  <input
                    type="date"
                    value={editingCoupon.expiryDate}
                    onChange={(e) => setEditingCoupon({ ...editingCoupon, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'স্ট্যাটাস' : 'Status'}</label>
                  <select
                    value={editingCoupon.status}
                    onChange={(e) => setEditingCoupon({ ...editingCoupon, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Expired">Expired</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateCoupon) onUpdateCoupon(editingCoupon);
                    setEditingCoupon(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'সংরক্ষণ করুন' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Gift Card Modal */}
      {editingGiftCard && (
        <div
          onClick={() => setEditingGiftCard(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? `গিফট কার্ড এডিট (${editingGiftCard.code})` : `Edit Gift Card (${editingGiftCard.code})`}
              </h3>
              <button onClick={() => setEditingGiftCard(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'গ্রাহকের নাম' : 'Customer Name'}</label>
                <input
                  value={editingGiftCard.customerName}
                  onChange={(e) => setEditingGiftCard({ ...editingGiftCard, customerName: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন নম্বর' : 'Phone'}</label>
                  <input
                    value={editingGiftCard.customerPhone}
                    onChange={(e) => setEditingGiftCard({ ...editingGiftCard, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ব্যালেন্স (৳)' : 'Balance (৳)'}</label>
                  <input
                    type="number"
                    value={editingGiftCard.balance}
                    onChange={(e) => setEditingGiftCard({ ...editingGiftCard, balance: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'স্ট্যাটাস' : 'Status'}</label>
                <select
                  value={editingGiftCard.status}
                  onChange={(e) => setEditingGiftCard({ ...editingGiftCard, status: e.target.value as any })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Redeemed">Redeemed</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingGiftCard(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateGiftCard) onUpdateGiftCard(editingGiftCard);
                    setEditingGiftCard(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'আপডেট করুন' : 'Update Balance'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Edit Flash Sale Modal */}
      {editingFlashSale && (
        <div
          onClick={() => setEditingFlashSale(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? `ফ্ল্যাশ সেল এডিট (${editingFlashSale.title})` : `Edit Flash Sale (${editingFlashSale.title})`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFlashSale(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'শিরোনাম' : 'Sale Title'}</label>
                <input
                  value={editingFlashSale.title}
                  onChange={(e) => setEditingFlashSale({ ...editingFlashSale, title: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ছাড় (%)' : 'Discount (%)'}</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={editingFlashSale.discountPercent}
                    onChange={(e) =>
                      setEditingFlashSale({ ...editingFlashSale, discountPercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
                  <input
                    value={editingFlashSale.applicableCategory}
                    onChange={(e) =>
                      setEditingFlashSale({ ...editingFlashSale, applicableCategory: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'শুরুর তারিখ' : 'Start Date'}</label>
                  <input
                    type="date"
                    value={editingFlashSale.startTime}
                    onChange={(e) => setEditingFlashSale({ ...editingFlashSale, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'শেষ তারিখ' : 'End Date'}</label>
                  <input
                    type="date"
                    value={editingFlashSale.endTime}
                    onChange={(e) => setEditingFlashSale({ ...editingFlashSale, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'স্ট্যাটাস' : 'Status'}</label>
                <select
                  value={editingFlashSale.status}
                  onChange={(e) =>
                    setEditingFlashSale({ ...editingFlashSale, status: e.target.value as FlashSale['status'] })
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Live Now">{isBn ? 'চলমান' : 'Live Now'}</option>
                  <option value="Upcoming">{isBn ? 'আসন্ন' : 'Upcoming'}</option>
                  <option value="Ended">{isBn ? 'সমাপ্ত' : 'Ended'}</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingFlashSale(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateFlashSale) onUpdateFlashSale(editingFlashSale);
                    setEditingFlashSale(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'আপডেট করুন' : 'Update Sale'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
