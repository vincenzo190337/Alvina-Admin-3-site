import React, { useMemo, useState } from 'react';
import {
  AffiliateCommissionRecord,
  CrmCustomer,
  ExternalConnectionConfig,
  FlashSale,
  GiftCard,
  GuestCartSession,
  LandingAnalyticsEvent,
  LandingPage,
  Language,
  LoyaltyAccount,
  MarketingAudience,
  MarketingAutomation,
  MarketingCampaign,
  MarketingChannelConnection,
  MarketingEmailCampaign,
  MarketingForm,
  NewsletterSubscriber,
  Order,
  PromoCode,
  RegisteredWebCustomer,
  SupportTicket,
  TrackingPixel,
  AffiliatePartner,
  WebsiteOfferCampaign,
} from '../../../../types';
import { CrmMarketingView } from '../../../../views/CrmMarketingView';
import {
  Activity,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  Filter,
  FormInput,
  LineChart,
  Mail,
  Megaphone,
  Share2,
  Sparkles,
  Ticket,
  TrendingUp,
  UsersRound,
  Workflow,
} from 'lucide-react';

interface MarketingOverviewAnalyticsViewProps {
  mode: 'overview' | 'analytics';
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  orders: Order[];
  coupons: PromoCode[];
  flashSales: FlashSale[];
  giftCards: GiftCard[];
  loyalty: LoyaltyAccount[];
  affiliates: AffiliatePartner[];
  affiliateCommissions: AffiliateCommissionRecord[];
  campaigns: MarketingCampaign[];
  offerCampaigns: WebsiteOfferCampaign[];
  automations: MarketingAutomation[];
  audiences: MarketingAudience[];
  emailCampaigns: MarketingEmailCampaign[];
  forms: MarketingForm[];
  channels: MarketingChannelConnection[];
  newsletterSubscribers: NewsletterSubscriber[];
  guestCartSessions: GuestCartSession[];
  landings: LandingPage[];
  landingAnalyticsEvents: LandingAnalyticsEvent[];
  pixels: TrackingPixel[];
  externalConnections: ExternalConnectionConfig[];
  tickets: SupportTicket[];
  onToggleBlacklist: (id: number) => void;
  onSaveCoupon: (c: PromoCode) => void;
  onSaveCampaign: (cmp: MarketingCampaign) => void;
  onNavigate: (pageId: string) => void;
  lang: Language;
}

export const MarketingOverviewAnalyticsView: React.FC<MarketingOverviewAnalyticsViewProps> = ({
  mode,
  customers,
  registeredCustomers,
  orders,
  coupons,
  flashSales,
  giftCards,
  loyalty,
  affiliates,
  affiliateCommissions,
  campaigns,
  offerCampaigns,
  automations,
  audiences,
  emailCampaigns,
  forms,
  channels,
  newsletterSubscribers,
  guestCartSessions,
  landingAnalyticsEvents,
  pixels,
  externalConnections,
  tickets,
  onToggleBlacklist,
  onSaveCoupon,
  onSaveCampaign,
  onNavigate,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [periodMode, setPeriodMode] = useState<'today_vs_yesterday' | 'week_vs_last' | 'month_vs_last'>('month_vs_last');
  const [selectedChannel, setSelectedChannel] = useState<string>('All');

  // Strict real non-deleted, non-cancelled orders only (never double-count cancelled/deleted, never confuse revenue with profit)
  const validOrders = useMemo(
    () => orders.filter((o) => !o.deletedAt && o.status !== 'Cancelled'),
    [orders]
  );

  const activeCoupons = useMemo(() => coupons.filter((c) => c.status === 'Active').length, [coupons]);
  const activeFlash = useMemo(() => flashSales.filter((f) => f.status === 'Live Now').length, [flashSales]);
  const totalReached = useMemo(() => campaigns.reduce((s, c) => s + (c.sentCount || c.reach || 0), 0), [campaigns]);
  const totalRevenue = useMemo(() => validOrders.reduce((s, o) => s + Number(o.total || 0), 0), [validOrders]);

  const activeCampaignsCount = useMemo(
    () =>
      campaigns.filter((c) => !c.archived && (c.status === 'Active' || c.status === 'Sent')).length +
      offerCampaigns.filter((o) => o.status === 'Active').length,
    [campaigns, offerCampaigns]
  );
  const scheduledCampaignsCount = useMemo(
    () =>
      campaigns.filter((c) => !c.archived && c.status === 'Scheduled').length +
      offerCampaigns.filter((o) => o.status === 'Scheduled').length +
      emailCampaigns.filter((e) => e.status === 'Scheduled').length,
    [campaigns, offerCampaigns, emailCampaigns]
  );
  const activeAutomationsCount = useMemo(() => automations.filter((a) => a.status === 'Active').length, [automations]);
  const activeSubscribersCount = newsletterSubscribers.length;

  // Coupon & Promo Discount impact
  const couponOrders = useMemo(() => validOrders.filter((o) => Boolean(o.couponCode || Number(o.discount || 0) > 0)), [validOrders]);
  const totalPromoDiscountGiven = useMemo(
    () => validOrders.reduce((s, o) => s + Number(o.discount || 0), 0),
    [validOrders]
  );
  const promoAttributedRevenue = useMemo(
    () => couponOrders.reduce((s, o) => s + Number(o.total || 0), 0),
    [couponOrders]
  );

  // Customer acquisition (New vs Returning by phone)
  const acquisitionStats = useMemo(() => {
    const orderCountByPhone = new Map<string, { count: number; revenue: number }>();
    validOrders.forEach((o) => {
      const p = String(o.phone || o.customer || '').trim();
      if (!p) return;
      const prev = orderCountByPhone.get(p) || { count: 0, revenue: 0 };
      prev.count += 1;
      prev.revenue += Number(o.total || 0);
      orderCountByPhone.set(p, prev);
    });
    let newCount = 0;
    let newRev = 0;
    let returningCount = 0;
    let returningRev = 0;
    orderCountByPhone.forEach((v) => {
      if (v.count === 1) {
        newCount += 1;
        newRev += v.revenue;
      } else {
        returningCount += 1;
        returningRev += v.revenue;
      }
    });
    const avgLtv = orderCountByPhone.size > 0 ? Math.round(totalRevenue / orderCountByPhone.size) : 0;
    return {
      totalUniqueBuyers: orderCountByPhone.size,
      newCount,
      newRev,
      returningCount,
      returningRev,
      avgLtv,
      registeredCount: registeredCustomers.length,
    };
  }, [validOrders, totalRevenue, registeredCustomers.length]);

  // Conversion funnel built strictly from tracked events, cart sessions, and valid orders
  const funnel = useMemo(() => {
    const pageViews = landingAnalyticsEvents.filter((e) => e.eventType === 'view').length;
    const productViews = landingAnalyticsEvents.filter((e) => e.eventType === 'product_click').length;
    const addToCart =
      landingAnalyticsEvents.filter((e) => e.eventType === 'add_to_cart').length +
      guestCartSessions.length;
    const checkoutStarted =
      landingAnalyticsEvents.filter((e) => e.eventType === 'checkout_start').length +
      guestCartSessions.filter((g) => g.activityType === 'Initiated Checkout' || g.activityType === 'Converted').length;
    const completedOrders = validOrders.filter((o) =>
      String(o.source || '').toLowerCase().includes('web') ||
      String(o.source || '').toLowerCase().includes('landing')
    ).length;

    return [
      { label: isBn ? 'সাইট / ল্যান্ডিং ভিজিট' : 'Page Views & Visits', value: pageViews },
      { label: isBn ? 'প্রোডাক্ট ভিউ' : 'Product Views', value: productViews },
      { label: isBn ? 'কার্টে যোগ (সেশন)' : 'Add to Cart', value: addToCart },
      { label: isBn ? 'চেকআউট শুরু' : 'Checkout Started', value: checkoutStarted },
      { label: isBn ? 'সম্পন্ন ওয়েব/ল্যান্ডিং অর্ডার' : 'Completed Web/Landing Orders', value: completedOrders },
    ];
  }, [landingAnalyticsEvents, guestCartSessions, validOrders, isBn]);

  // Channel attribution by Order source & UTM
  const channelBreakdown = useMemo(() => {
    const map = new Map<string, { orders: number; revenue: number; discounts: number }>();
    validOrders.forEach((o) => {
      const ch = o.source || 'Direct / Manual';
      if (selectedChannel !== 'All' && ch !== selectedChannel) return;
      const prev = map.get(ch) || { orders: 0, revenue: 0, discounts: 0 };
      prev.orders += 1;
      prev.revenue += Number(o.total || 0);
      prev.discounts += Number(o.discount || 0);
      map.set(ch, prev);
    });
    return Array.from(map.entries())
      .map(([channel, stats]) => ({
        channel,
        ...stats,
        aov: stats.orders > 0 ? Math.round(stats.revenue / stats.orders) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [validOrders, selectedChannel]);

  const availableChannels = useMemo(
    () => ['All', ...Array.from(new Set(validOrders.map((o) => o.source || 'Direct / Manual')))],
    [validOrders]
  );

  // Period Comparison helper (strictly real order timestamps)
  const comparison = useMemo(() => {
    const today = new Date();
    const toDateStr = (d: Date) => d.toISOString().slice(0, 10);
    const addDays = (d: Date, delta: number) => new Date(d.getTime() + delta * 86400000);

    let currStart = '';
    let currEnd = toDateStr(today);
    let prevStart = '';
    let prevEnd = '';

    if (periodMode === 'today_vs_yesterday') {
      currStart = toDateStr(today);
      prevStart = toDateStr(addDays(today, -1));
      prevEnd = prevStart;
    } else if (periodMode === 'week_vs_last') {
      currStart = toDateStr(addDays(today, -6));
      prevStart = toDateStr(addDays(today, -13));
      prevEnd = toDateStr(addDays(today, -7));
    } else {
      currStart = toDateStr(addDays(today, -29));
      prevStart = toDateStr(addDays(today, -59));
      prevEnd = toDateStr(addDays(today, -30));
    }

    const inRange = (dStr: string | undefined, from: string, to: string) => {
      const clean = String(dStr || '').slice(0, 10);
      return Boolean(clean && clean >= from && clean <= to);
    };

    const currOrders = validOrders.filter((o) => inRange(o.date, currStart, currEnd));
    const prevOrders = validOrders.filter((o) => inRange(o.date, prevStart, prevEnd));
    const currRev = currOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const prevRev = prevOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    return {
      currOrders: currOrders.length,
      prevOrders: prevOrders.length,
      currRev,
      prevRev,
      currStart,
      currEnd,
      prevStart,
      prevEnd,
    };
  }, [validOrders, periodMode]);

  const connectedPixelsCount = pixels.filter((p) => p.status === 'Active').length + externalConnections.filter((c) => c.status === 'Connected').length;
  const totalAffiliateSales = affiliateCommissions.reduce((s, c) => s + (c.status !== 'Cancelled' ? c.orderAmount : 0), 0);
  const totalCampaignBudget = campaigns.reduce((s, c) => s + Number(c.budget || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {mode === 'analytics' ? (
              <LineChart className="w-5 h-5 text-[#EC4899]" />
            ) : (
              <Megaphone className="w-5 h-5 text-[#EC4899]" />
            )}
            <span>
              {mode === 'analytics'
                ? isBn
                  ? 'মার্কেটিং অ্যানালিটিক্স ও অ্যাট্রিবিউশন'
                  : 'Marketing Analytics & Attribution'
                : isBn
                ? 'মার্কেটিং ওভারভিউ'
                : 'Marketing Overview'}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {mode === 'analytics'
              ? 'Real conversion funnel, customer acquisition, channel attribution, and period comparisons.'
              : 'Unified marketing command center — campaigns, promo codes, automations, email, audiences, forms, and attribution.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('discount_campaigns')}
            className="px-3 py-1.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'ক্যাম্পেইন' : 'Campaigns'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('promo_codes_coupons')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রমো কোড' : 'Promo Codes'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate(mode === 'overview' ? 'marketing_analytics' : 'marketing_reports')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{mode === 'overview' ? (isBn ? 'অ্যানালিটিক্স' : 'Analytics') : (isBn ? 'রিপোর্ট' : 'Reports')}</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards (preserving original 4 KPIs + extended Marketing KPIs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সক্রিয় প্রমো কোড' : 'Active Promo Codes'}</div>
          <div className="text-2xl font-bold text-[var(--admin-text)] font-mono tabular-nums mt-1">
            {activeCoupons} / {coupons.length}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono tabular-nums">
            ৳{promoAttributedRevenue.toLocaleString()} promo orders
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সক্রিয় ক্যাম্পেইন ও ফ্ল্যাশ সেল' : 'Active Campaigns & Flash'}</div>
          <div className="text-2xl font-bold text-amber-500 font-mono tabular-nums mt-1">
            {activeCampaignsCount} <span className="text-xs text-[var(--admin-text-muted)] font-normal">({activeFlash} flash)</span>
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono tabular-nums">
            {scheduledCampaignsCount} scheduled · Budget ৳{totalCampaignBudget.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'অটোমেশন ও সাবস্ক্রাইবার' : 'Automations & Subscribers'}</div>
          <div className="text-2xl font-bold text-sky-500 font-mono tabular-nums mt-1">
            {activeSubscribersCount.toLocaleString()} <span className="text-xs text-[var(--admin-text-muted)] font-normal">subs</span>
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono tabular-nums">
            {activeAutomationsCount} active workflows · {totalReached.toLocaleString()} reached
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'গ্রস বিক্রয় আয় (অর্ডার ভ্যালু)' : 'Gross Order Revenue'}</div>
          <div className="text-2xl font-bold text-emerald-500 font-mono tabular-nums mt-1">
            ৳{totalRevenue.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono tabular-nums">
            {validOrders.length} active orders · ৳{totalPromoDiscountGiven.toLocaleString()} discounts
          </div>
        </div>
      </div>

      {/* Quick Marketing Module Navigation Strip (Overview Mode) */}
      {mode === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {[
            { id: 'marketing_automations', label: 'Automations', count: `${automations.length} workflows`, icon: Workflow },
            { id: 'marketing_audiences', label: 'Audiences', count: `${audiences.length} custom`, icon: UsersRound },
            { id: 'marketing_newsletter', label: 'Email', count: `${emailCampaigns.length} campaigns`, icon: Mail },
            { id: 'marketing_forms', label: 'Forms', count: `${forms.length} forms`, icon: FormInput },
            { id: 'marketing_channels', label: 'Ads & Channels', count: `${connectedPixelsCount} connected`, icon: ChartNoAxesCombined },
            { id: 'marketing_calendar', label: 'Calendar', count: `${scheduledCampaignsCount} scheduled`, icon: CalendarDays },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#EC4899]/60 text-left transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between text-[var(--admin-text)] font-bold">
                  <span>{tile.label}</span>
                  <Icon className="w-4 h-4 text-[#EC4899]" />
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)] font-mono tabular-nums">{tile.count}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Analytics Deep Dive Grid: Period Comparison + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Period Comparison */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#EC4899]" />
              <span>{isBn ? 'সময়ভিত্তিক তুলনা' : 'Period Comparisons'}</span>
            </h3>
            <div className="flex bg-[var(--admin-surface)] p-0.5 rounded-xl border border-[var(--admin-border)] text-[11px]">
              {[
                { id: 'today_vs_yesterday', label: 'Today vs Yesterday' },
                { id: 'week_vs_last', label: 'Week vs Last' },
                { id: 'month_vs_last', label: '30d vs Prev 30d' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodMode(p.id as any)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    periodMode === p.id ? 'bg-[#EC4899] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Current Orders ({comparison.currStart} – {comparison.currEnd})</div>
              <div className="text-xl font-bold font-mono text-[var(--admin-text)] mt-1 tabular-nums">{comparison.currOrders}</div>
              <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono">Prev: {comparison.prevOrders}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Current Gross Revenue</div>
              <div className="text-xl font-bold font-mono text-emerald-500 mt-1 tabular-nums">৳{comparison.currRev.toLocaleString()}</div>
              <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono">Prev: ৳{comparison.prevRev.toLocaleString()}</div>
            </div>
          </div>

          {/* Customer Acquisition */}
          <div className="pt-3 border-t border-[var(--admin-border)] grid grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">New Buyers (1 Order)</div>
              <div className="text-base font-bold font-mono text-[var(--admin-text)] tabular-nums">{acquisitionStats.newCount}</div>
              <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">৳{acquisitionStats.newRev.toLocaleString()}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">Returning Buyers (2+)</div>
              <div className="text-base font-bold font-mono text-[#EC4899] tabular-nums">{acquisitionStats.returningCount}</div>
              <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">৳{acquisitionStats.returningRev.toLocaleString()}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">Avg Customer LTV</div>
              <div className="text-base font-bold font-mono text-sky-500 tabular-nums">৳{acquisitionStats.avgLtv.toLocaleString()}</div>
              <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">{acquisitionStats.registeredCount} web accounts</div>
            </div>
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#EC4899]" />
              <span>{isBn ? 'কনভার্শন ফানেল' : 'Conversion Funnel (Tracked Storefront & Landing Events)'}</span>
            </h3>
            <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
              {affiliateCommissions.length} affiliate conv · ৳{totalAffiliateSales.toLocaleString()}
            </span>
          </div>
          <div className="space-y-2.5">
            {funnel.map((step, idx) => {
              const maxVal = Math.max(1, ...funnel.map((f) => f.value));
              const pct = Math.round((step.value / maxVal) * 100);
              return (
                <div key={step.label} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--admin-text)] font-medium">
                      {idx + 1}. {step.label}
                    </span>
                    <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums">{step.value.toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--admin-surface)] overflow-hidden border border-[var(--admin-border)]">
                    <div
                      className="h-full rounded-full bg-[#EC4899] transition-all"
                      style={{ width: `${Math.max(step.value > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Channel Attribution Table */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#EC4899]" />
            <span>{isBn ? 'চ্যানেল অ্যাট্রিবিউশন ও পারফরম্যান্স' : 'Channel Attribution & Order Breakdown'}</span>
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {availableChannels.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Channel / Source</th>
                <th className="p-3 text-right">Valid Orders</th>
                <th className="p-3 text-right">Gross Order Value</th>
                <th className="p-3 text-right">Discounts Applied</th>
                <th className="p-3 text-right">Avg Order Value</th>
                <th className="p-3 text-right">Revenue Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {channelBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                    No attributed order records matched this filter yet.
                  </td>
                </tr>
              ) : (
                channelBreakdown.map((row) => (
                  <tr key={row.channel} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3 font-semibold text-[var(--admin-text)]">{row.channel}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-[var(--admin-text)]">{row.orders}</td>
                    <td className="p-3 text-right font-mono font-bold tabular-nums text-emerald-500">
                      ৳{row.revenue.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-amber-500">
                      ৳{row.discounts.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-[var(--admin-text)]">
                      ৳{row.aov.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">
                      {totalRevenue > 0 ? `${Math.round((row.revenue / totalRevenue) * 100)}%` : '0%'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Connected Channels Readiness Summary */}
      {channels.length > 0 && mode === 'analytics' && (
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[var(--admin-text)]">
            <strong>Tracking & Channel Connections:</strong>{' '}
            <span className="text-[var(--admin-text-muted)]">
              {channels.filter((c) => c.status === 'Connected').length} connected / {channels.length} total tracked channels
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('marketing_channels')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
          >
            Manage Ads & Channels
          </button>
        </div>
      )}

      {/* Existing CrmMarketingView preserved below for seamless backwards compatibility */}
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
        onSaveCampaign={onSaveCampaign}
        initialTab="marketing"
        lang={lang}
      />
    </div>
  );
};
