import React, { useEffect, useMemo, useState } from 'react';
import {
  CrmCustomer,
  DynamicCategory,
  FlashSale,
  GiftCard,
  Language,
  LoyaltyAccount,
  MarketingAudience,
  MarketingCampaign,
  MarketingCampaignType,
  Order,
  Product,
  PromoCode,
  StaffMember,
  WebsiteOfferCampaign,
  AffiliatePartner,
  SupportTicket,
} from '../../../../types';
import { CrmMarketingView } from '../../../../views/CrmMarketingView';
import {
  Archive,
  Calendar,
  Copy,
  Edit3,
  Eye,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';

const CAMPAIGN_TYPES: MarketingCampaignType[] = [
  'Discount Campaigns',
  'Product Launch',
  'New Collection',
  'Seasonal Campaign',
  'Eid Campaign',
  'Flash Sale',
  'Clearance Campaign',
  'Bundle Campaign',
  'Free Delivery Campaign',
  'New Customer Campaign',
  'Customer Retention',
  'Win-back Campaign',
  'VIP Campaign',
];

const CHANNELS = ['Website', 'Landing Page', 'Facebook', 'Instagram', 'WhatsApp', 'SMS', 'Email', 'Meta Ads', 'Google Ads'];

interface MarketingCampaignsViewProps {
  campaigns: MarketingCampaign[];
  onSaveCampaign: (cmp: MarketingCampaign) => void;
  offerCampaigns?: WebsiteOfferCampaign[];
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  coupons: PromoCode[];
  flashSales: FlashSale[];
  giftCards: GiftCard[];
  loyalty: LoyaltyAccount[];
  affiliates: AffiliatePartner[];
  customers: CrmCustomer[];
  orders: Order[];
  products: Product[];
  dynamicCategories: DynamicCategory[];
  audiences: MarketingAudience[];
  staff: StaffMember[];
  tickets?: SupportTicket[];
  onToggleBlacklist: (id: number) => void;
  onSaveCoupon: (c: PromoCode) => void;
  onSaveFlashSale?: (fs: FlashSale) => void;
  onUpdateFlashSale?: (fs: FlashSale) => void;
  onDeleteFlashSale?: (id: number) => void;
  onSaveGiftCard?: (gc: GiftCard) => void;
  onUpdateGiftCard?: (gc: GiftCard) => void;
  onSaveLoyalty?: (ly: LoyaltyAccount) => void;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  initialSectionTab?: 'campaigns' | 'flashSales' | 'giftCards' | 'loyalty';
  lang: Language;
}

export const MarketingCampaignsView: React.FC<MarketingCampaignsViewProps> = ({
  campaigns,
  onSaveCampaign,
  coupons,
  flashSales,
  giftCards,
  loyalty,
  affiliates,
  customers,
  orders,
  products,
  dynamicCategories,
  audiences,
  staff,
  tickets = [],
  onToggleBlacklist,
  onSaveCoupon,
  onSaveFlashSale,
  onUpdateFlashSale,
  onDeleteFlashSale,
  onSaveGiftCard,
  onUpdateGiftCard,
  onSaveLoyalty,
  onNotify,
  initialSectionTab = 'campaigns',
  lang,
}) => {
  const isBn = lang === 'bn';
  const [sectionTab, setSectionTab] = useState<'campaigns' | 'flashSales' | 'giftCards' | 'loyalty'>(initialSectionTab);

  useEffect(() => {
    setSectionTab(initialSectionTab);
  }, [initialSectionTab]);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [modalCampaign, setModalCampaign] = useState<Partial<MarketingCampaign> | null>(null);
  const [viewCampaign, setViewCampaign] = useState<MarketingCampaign | null>(null);

  const validOrders = useMemo(() => orders.filter((o) => !o.deletedAt && o.status !== 'Cancelled'), [orders]);

  // Real performance metrics per campaign matched by promoCode or utm/name in orders
  const campaignMetricsMap = useMemo(() => {
    const m = new Map<number, { orders: number; revenue: number }>();
    campaigns.forEach((cmp) => {
      const promo = (cmp.promoCode || '').trim().toUpperCase();
      const matched = validOrders.filter((o) => {
        if (promo && String(o.couponCode || '').trim().toUpperCase() === promo) return true;
        return false;
      });
      const rev = matched.reduce((s, o) => s + Number(o.total || 0), 0);
      m.set(cmp.id, { orders: matched.length, revenue: rev });
    });
    return m;
  }, [campaigns, validOrders]);

  const filteredCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (statusFilter === 'Archived') {
        if (!c.archived) return false;
      } else {
        if (c.archived) return false;
        if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      }
      if (typeFilter !== 'All' && (c.campaignType || 'Discount Campaigns') !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.campaignType || '').toLowerCase().includes(q) ||
        (c.promoCode || '').toLowerCase().includes(q) ||
        (c.targetAudience || '').toLowerCase().includes(q)
      );
    });
  }, [campaigns, statusFilter, typeFilter, search]);

  const openCreateModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    setModalCampaign({
      id: Date.now(),
      name: '',
      campaignType: 'Discount Campaigns',
      objective: 'Drive website conversion & repeat orders',
      description: '',
      channel: 'Multi-Channel',
      channels: ['Website', 'Facebook', 'Email'],
      targetAudience: audiences[0]?.name || 'All Customers',
      audienceId: audiences[0]?.id,
      productIds: [],
      categoryNames: [],
      promoCode: '',
      utmCampaign: '',
      startDate: today,
      endDate: nextWeek,
      budget: 0,
      spend: 0,
      clicks: 0,
      reach: 0,
      assignedStaff: staff[0]?.name || '',
      messageTemplate: '',
      scheduledTime: today,
      sentCount: 0,
      deliveredRate: '0%',
      status: 'Draft',
      archived: false,
    });
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalCampaign || !modalCampaign.name?.trim()) return;
    const saved: MarketingCampaign = {
      id: modalCampaign.id || Date.now(),
      name: modalCampaign.name.trim(),
      campaignType: modalCampaign.campaignType || 'Discount Campaigns',
      objective: modalCampaign.objective || '',
      description: modalCampaign.description || '',
      channel: modalCampaign.channel || 'Multi-Channel',
      channels: modalCampaign.channels || ['Website'],
      targetAudience: modalCampaign.targetAudience || 'All Customers',
      audienceId: modalCampaign.audienceId,
      productIds: modalCampaign.productIds || [],
      categoryNames: modalCampaign.categoryNames || [],
      promoCode: modalCampaign.promoCode || '',
      utmCampaign: modalCampaign.utmCampaign || modalCampaign.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      startDate: modalCampaign.startDate || new Date().toISOString().slice(0, 10),
      endDate: modalCampaign.endDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      budget: Number(modalCampaign.budget || 0),
      spend: Number(modalCampaign.spend || 0),
      clicks: Number(modalCampaign.clicks || 0),
      reach: Number(modalCampaign.reach || 0),
      assignedStaff: modalCampaign.assignedStaff || '',
      messageTemplate: modalCampaign.messageTemplate || modalCampaign.description || modalCampaign.name.trim(),
      scheduledTime: modalCampaign.startDate || new Date().toISOString().slice(0, 16),
      sentCount: Number(modalCampaign.sentCount || 0),
      deliveredRate: modalCampaign.deliveredRate || '0%',
      status: modalCampaign.status || 'Draft',
      archived: Boolean(modalCampaign.archived),
    };
    onSaveCampaign(saved);
    setModalCampaign(null);
  };

  const updateStatus = (cmp: MarketingCampaign, status: MarketingCampaign['status'], archived?: boolean) => {
    onSaveCampaign({
      ...cmp,
      status,
      archived: archived !== undefined ? archived : cmp.archived,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'মার্কেটিং ক্যাম্পেইনসমূহ' : 'Marketing Campaigns'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Plan, schedule, launch, and track Discount, Eid, Launch, Bundle, VIP, and Win-back campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
            {[
              { id: 'campaigns', label: isBn ? 'সকল ক্যাম্পেইন' : 'Campaigns' },
              { id: 'flashSales', label: isBn ? 'ফ্ল্যাশ সেল' : 'Flash Sales' },
              { id: 'giftCards', label: isBn ? 'গিফট কার্ড' : 'Gift Cards' },
              { id: 'loyalty', label: isBn ? 'লয়ালটি' : 'Loyalty Points' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  sectionTab === t.id ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {sectionTab === 'campaigns' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ক্যাম্পেইন' : 'Create Campaign'}</span>
            </button>
          )}
        </div>
      </div>

      {sectionTab !== 'campaigns' ? (
        <CrmMarketingView
          customers={customers}
          orders={orders}
          coupons={coupons}
          flashSales={flashSales}
          giftCards={giftCards}
          loyalty={loyalty}
          affiliates={affiliates}
          campaigns={campaigns}
          tickets={tickets}
          onToggleBlacklist={onToggleBlacklist}
          onSaveCoupon={onSaveCoupon}
          onSaveFlashSale={onSaveFlashSale}
          onUpdateFlashSale={onUpdateFlashSale}
          onDeleteFlashSale={onDeleteFlashSale}
          onSaveGiftCard={onSaveGiftCard}
          onUpdateGiftCard={onUpdateGiftCard}
          onSaveLoyalty={onSaveLoyalty}
          onSaveCampaign={onSaveCampaign}
          initialTab={sectionTab}
          hideHeaderTabs={true}
          lang={lang}
        />
      ) : (
        <>
          {/* Filter Bar */}
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Active', 'Scheduled', 'Draft', 'Paused', 'Completed', 'Cancelled', 'Archived'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#EC4899] text-white keep-white'
                      : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="All">All Campaign Types</option>
                {CAMPAIGN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search campaigns..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Campaigns Grid */}
          {filteredCampaigns.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
              <p className="text-[var(--admin-text-muted)]">No campaigns match the current filter.</p>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Campaign</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {filteredCampaigns.map((cmp) => {
                const perf = campaignMetricsMap.get(cmp.id) || { orders: 0, revenue: 0 };
                return (
                  <div
                    key={cmp.id}
                    className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold text-[11px]">
                            {cmp.campaignType || 'Discount Campaigns'}
                          </span>
                          {cmp.promoCode && (
                            <span className="px-2 py-0.5 rounded-full bg-pink-500/15 text-[#EC4899] font-mono font-bold text-[11px] inline-flex items-center gap-1">
                              <Tag className="w-3 h-3" /> {cmp.promoCode}
                            </span>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            cmp.status === 'Active' || cmp.status === 'Sent'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : cmp.status === 'Scheduled'
                              ? 'bg-sky-500/15 text-sky-500'
                              : cmp.status === 'Paused'
                              ? 'bg-amber-500/15 text-amber-500'
                              : cmp.status === 'Cancelled'
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {cmp.archived ? 'Archived' : cmp.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-[var(--admin-text)]">{cmp.name}</h3>
                        {cmp.objective && (
                          <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{cmp.objective}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(cmp.channels && cmp.channels.length > 0 ? cmp.channels : [cmp.channel]).map((ch) => (
                          <span
                            key={ch}
                            className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] text-[var(--admin-text-muted)]"
                          >
                            {ch}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px]">
                        <div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">Budget</div>
                          <div className="font-bold text-[var(--admin-text)] tabular-nums">৳{(cmp.budget || 0).toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">Orders</div>
                          <div className="font-bold text-[var(--admin-text)] tabular-nums">{perf.orders}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">Revenue</div>
                          <div className="font-bold text-emerald-500 tabular-nums">৳{perf.revenue.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">Dates</div>
                          <div className="font-bold text-[var(--admin-text)] truncate">{cmp.startDate || cmp.scheduledTime.slice(0, 10)}</div>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                      <span className="text-[11px] text-[var(--admin-text-muted)]">
                        Audience: <strong className="text-[var(--admin-text)]">{cmp.targetAudience}</strong>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewCampaign(cmp)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setModalCampaign({ ...cmp })}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveCampaign({
                              ...cmp,
                              id: Date.now(),
                              name: `${cmp.name} (Copy)`,
                              status: 'Draft',
                              archived: false,
                            });
                          }}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {cmp.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => updateStatus(cmp, 'Paused')}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Pause className="w-3 h-3" /> Pause
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateStatus(cmp, 'Active', false)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" /> Activate
                          </button>
                        )}
                        {!cmp.archived && (
                          <button
                            type="button"
                            onClick={() => updateStatus(cmp, 'Completed', true)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] cursor-pointer"
                            title="Archive"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* View Details Modal */}
      {viewCampaign && (
        <div
          onClick={() => setViewCampaign(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">{viewCampaign.name}</h3>
                <span className="text-[11px] text-[var(--admin-text-muted)]">{viewCampaign.campaignType}</span>
              </div>
              <button type="button" onClick={() => setViewCampaign(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">Schedule</div>
                <div className="font-mono text-[var(--admin-text)] mt-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#EC4899]" />
                  {viewCampaign.startDate || '—'} to {viewCampaign.endDate || '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">Linked Audience & Promo</div>
                <div className="text-[var(--admin-text)] mt-1 font-semibold">
                  {viewCampaign.targetAudience} · {viewCampaign.promoCode || 'No Promo'}
                </div>
              </div>
            </div>
            {viewCampaign.description && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                {viewCampaign.description}
              </div>
            )}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)] uppercase mb-1">Campaign Copy / Template</div>
              <div className="text-[var(--admin-text)]">{viewCampaign.messageTemplate}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onNotify?.('info', 'Campaign status updated to Completed.');
                  updateStatus(viewCampaign, 'Completed');
                  setViewCampaign(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Mark Completed
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalCampaign({ ...viewCampaign });
                  setViewCampaign(null);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer"
              >
                Edit Campaign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      {modalCampaign && (
        <div
          onClick={() => setModalCampaign(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveModal}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {campaigns.some((c) => c.id === modalCampaign.id) ? 'Edit Marketing Campaign' : 'Create Marketing Campaign'}
              </h3>
              <button type="button" onClick={() => setModalCampaign(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Campaign Name *</label>
                <input
                  required
                  value={modalCampaign.name || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, name: e.target.value })}
                  placeholder="e.g. Eid Festive Kurti Launch 2026"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Campaign Type</label>
                <select
                  value={modalCampaign.campaignType || 'Discount Campaigns'}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, campaignType: e.target.value as MarketingCampaignType })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  {CAMPAIGN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Objective</label>
                <input
                  value={modalCampaign.objective || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, objective: e.target.value })}
                  placeholder="e.g. Increase Eid collection AOV"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Status</label>
                <select
                  value={modalCampaign.status || 'Draft'}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, status: e.target.value as MarketingCampaign['status'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  {['Draft', 'Scheduled', 'Active', 'Paused', 'Completed', 'Cancelled'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Target Audience</label>
                <select
                  value={modalCampaign.targetAudience || 'All Customers'}
                  onChange={(e) => {
                    const aud = audiences.find((a) => a.name === e.target.value);
                    setModalCampaign({ ...modalCampaign, targetAudience: e.target.value, audienceId: aud?.id });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="All Customers">All Customers</option>
                  <option value="Repeat Buyers">Repeat Buyers</option>
                  <option value="Abandoned Cart">Abandoned Cart</option>
                  <option value="Dhaka Customers">Dhaka Customers</option>
                  {audiences.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Linked Promo Code</label>
                <select
                  value={modalCampaign.promoCode || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, promoCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="">None</option>
                  {coupons.map((cp) => (
                    <option key={cp.id} value={cp.code}>
                      {cp.code} ({cp.discountValue}
                      {cp.discountType === 'percentage' ? '%' : '৳'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Assigned Staff</label>
                <select
                  value={modalCampaign.assignedStaff || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, assignedStaff: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="">Unassigned</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Start Date</label>
                <input
                  type="date"
                  value={modalCampaign.startDate || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">End Date</label>
                <input
                  type="date"
                  value={modalCampaign.endDate || ''}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Budget (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={modalCampaign.budget || 0}
                  onChange={(e) => setModalCampaign({ ...modalCampaign, budget: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1.5">Channels</label>
              <div className="flex flex-wrap gap-1.5">
                {CHANNELS.map((ch) => {
                  const active = (modalCampaign.channels || []).includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        const prev = modalCampaign.channels || [];
                        const next = active ? prev.filter((x) => x !== ch) : [...prev, ch];
                        setModalCampaign({ ...modalCampaign, channels: next });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#EC4899] border-[#EC4899] text-white keep-white'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Categories ({dynamicCategories.length})</label>
                <select
                  multiple
                  value={modalCampaign.categoryNames || []}
                  onChange={(e) =>
                    setModalCampaign({
                      ...modalCampaign,
                      categoryNames: Array.from(e.target.selectedOptions, (opt) => opt.value),
                    })
                  }
                  className="w-full h-24 px-2 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {dynamicCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Products ({products.length})</label>
                <select
                  multiple
                  value={(modalCampaign.productIds || []).map(String)}
                  onChange={(e) =>
                    setModalCampaign({
                      ...modalCampaign,
                      productIds: Array.from(e.target.selectedOptions, (opt) => Number(opt.value)),
                    })
                  }
                  className="w-full h-24 px-2 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {products.slice(0, 60).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (৳{p.offer && p.offer > 0 && p.offer < p.price ? p.offer : p.price})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Message Template / Description</label>
              <textarea
                rows={3}
                value={modalCampaign.messageTemplate || ''}
                onChange={(e) => setModalCampaign({ ...modalCampaign, messageTemplate: e.target.value })}
                placeholder="Write promotional message or campaign brief..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalCampaign(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white font-bold cursor-pointer">
                Save Campaign
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
