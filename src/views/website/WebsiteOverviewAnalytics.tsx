import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  TrendingUp,
  Users,
  ShoppingCart,
  AlertTriangle,
  Heart,
  Clock,
  Landmark,
  Ticket,
  Megaphone,
  Award,
  Share2,
  Star,
  Package,
  Sparkles,
  UserPlus,
  Percent,
  Eye,
  Monitor,
  Smartphone,
  Activity,
} from 'lucide-react';
import {
  AffiliateCommissionRecord,
  BankMfsAccount,
  CustomerReview,
  GuestCartSession,
  Language,
  MembershipTier,
  Order,
  Product,
  PromoCode,
  RegisteredWebCustomer,
  WebsiteOfferCampaign,
} from '../../types';
import { getProductDivision } from './helpers';
import { getStoredWebsiteVisits, WebsiteVisitRecord } from '../../services/website/websiteVisitorTracker';

interface WebsiteOverviewAnalyticsProps {
  orders?: Order[];
  products?: Product[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  coupons?: PromoCode[];
  offerCampaigns?: WebsiteOfferCampaign[];
  membershipTiers?: MembershipTier[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  customerReviews?: CustomerReview[];
  bankMfsAccounts?: BankMfsAccount[];
  lang?: Language;
  onNavigate?: (pageId: string) => void;
}

export const WebsiteOverviewAnalytics: React.FC<WebsiteOverviewAnalyticsProps> = ({
  orders = [],
  products = [],
  registeredCustomers = [],
  guestCartSessions = [],
  coupons = [],
  offerCampaigns = [],
  membershipTiers = [],
  affiliateCommissions = [],
  customerReviews = [],
  lang = 'en',
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [trendRange, setTrendRange] = useState<7 | 14 | 30>(14);
  const [trackedVisits, setTrackedVisits] = useState<WebsiteVisitRecord[]>(() => getStoredWebsiteVisits());

  useEffect(() => {
    const refreshVisits = () => setTrackedVisits(getStoredWebsiteVisits());
    window.addEventListener('alvina:website-visit-recorded', refreshVisits);
    window.addEventListener('storage', refreshVisits);
    return () => {
      window.removeEventListener('alvina:website-visit-recorded', refreshVisits);
      window.removeEventListener('storage', refreshVisits);
    };
  }, []);

  const metrics = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const websiteOrders = orders.filter(
      (o) => !o.deletedAt && (!o.source || o.source === 'Website' || o.channelType === 'Website')
    );
    const validWebsiteOrders = websiteOrders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Cancelled Delivery' && o.status !== 'Returned'
    );
    const todayOrders = websiteOrders.filter((o) => (o.date || o.createdAt || '').slice(0, 10) === todayStr);
    const websiteRevenue = validWebsiteOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    // Website customers derived from unique phone numbers + registered accounts
    const phoneSet = new Set<string>();
    registeredCustomers.forEach((c) => c.phone && phoneSet.add(c.phone));
    websiteOrders.forEach((o) => o.phone && phoneSet.add(o.phone));

    // New customers: registered in last 30 days or single order
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const orderCountByPhone: Record<string, number> = {};
    websiteOrders.forEach((o) => {
      if (o.phone) orderCountByPhone[o.phone] = (orderCountByPhone[o.phone] || 0) + 1;
    });
    const newCustomersCount = registeredCustomers.filter(
      (c) => (c.createdAt || '').slice(0, 10) >= thirtyDaysAgo
    ).length || Object.values(orderCountByPhone).filter((cnt) => cnt === 1).length;
    const returningCustomersCount = Math.max(0, phoneSet.size - newCustomersCount);

    const activeWebsiteProducts = products.filter((p) => p.status === 'Active' && p.showOnWebsite !== false);
    const dressProducts = activeWebsiteProducts.filter((p) => getProductDivision(p) === 'Dress');
    const skincareProducts = activeWebsiteProducts.filter((p) => getProductDivision(p) === 'Skincare');

    const activeCartSessions = guestCartSessions.filter((s) => s.cartStatus === 'Active Cart');
    const abandonedCartSessions = guestCartSessions.filter(
      (s) => s.cartStatus === 'Abandoned Cart' || s.cartStatus === 'Expired Cart'
    );
    const convertedCartSessions = guestCartSessions.filter(
      (s) => s.cartStatus === 'Converted to Order' || s.activityType === 'Converted'
    );
    const recoveredCartSessions = guestCartSessions.filter((s) => s.recoveryStatus === 'Recovered');

    const totalCartUnits = activeCartSessions.reduce(
      (s, sess) => s + (sess.items || []).reduce((u, it) => u + Number(it.qty || 1), 0),
      0
    );

    const totalSessionsDenominator = Math.max(guestCartSessions.length, websiteOrders.length);
    const conversionRate =
      totalSessionsDenominator > 0
        ? Math.min(100, Math.round((websiteOrders.length / totalSessionsDenominator) * 1000) / 10)
        : 0;

    const wishlistActivity = registeredCustomers.reduce(
      (s, c) => s + (c.wishlistProductIds?.length || 0),
      0
    );

    const pendingPayments = validWebsiteOrders.filter(
      (o) =>
        o.paymentVerificationStatus === 'Unpaid' ||
        o.paymentVerificationStatus === 'Awaiting Verification' ||
        o.paymentApprovalStatus === 'On Hold' ||
        (o.due > 0 && o.status !== 'Delivered')
    ).length;

    const bankTransfersAwaiting = websiteOrders.filter(
      (o) =>
        o.paymentMethod === 'Bank Transfer' &&
        (o.paymentVerificationStatus === 'Awaiting Verification' ||
          o.paymentDetails?.verificationStatus === 'Awaiting Verification')
    ).length;

    const activeCoupons = coupons.filter((c) => c.status === 'Active');
    const activeCampaigns = offerCampaigns.filter((c) => c.status === 'Active');
    const membershipCustomers = registeredCustomers.filter((c) => Boolean(c.membershipTierId)).length;

    const validCommissions = affiliateCommissions.filter((c) => c.status !== 'Cancelled');
    const referralSales = validCommissions.reduce((s, c) => s + Number(c.orderAmount || 0), 0);

    // Daily trend series for last N days
    const days: string[] = [];
    for (let i = trendRange - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      days.push(d);
    }
    const trendData = days.map((dateKey) => {
      const dayOrders = validWebsiteOrders.filter((o) => (o.date || '').slice(0, 10) === dateKey);
      return {
        date: dateKey,
        label: dateKey.slice(5),
        revenue: dayOrders.reduce((s, o) => s + Number(o.total || 0), 0),
        ordersCount: websiteOrders.filter((o) => (o.date || '').slice(0, 10) === dateKey).length,
      };
    });

    // Dress vs Skincare revenue
    const productById = new Map(products.map((p) => [p.id, p]));
    let dressSales = 0;
    let skincareSales = 0;
    const productSalesMap = new Map<string, { name: string; revenue: number; qty: number }>();
    const categorySalesMap = new Map<string, { category: string; revenue: number; qty: number }>();

    validWebsiteOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const lineRev = Number(it.price || 0) * Number(it.qty || 1);
        const prod = it.productId ? productById.get(it.productId) : undefined;
        const div = prod ? getProductDivision(prod) : 'Dress';
        if (div === 'Skincare') skincareSales += lineRev;
        else dressSales += lineRev;

        const key = it.name || prod?.name || 'Boutique Item';
        const prevP = productSalesMap.get(key) || { name: key, revenue: 0, qty: 0 };
        productSalesMap.set(key, { name: key, revenue: prevP.revenue + lineRev, qty: prevP.qty + Number(it.qty || 1) });

        const cat = prod?.category || 'General';
        const prevC = categorySalesMap.get(cat) || { category: cat, revenue: 0, qty: 0 };
        categorySalesMap.set(cat, { category: cat, revenue: prevC.revenue + lineRev, qty: prevC.qty + Number(it.qty || 1) });
      });
    });

    // Payment method breakdown
    const paymentBreakdownMap = new Map<string, { method: string; count: number; amount: number }>();
    validWebsiteOrders.forEach((o) => {
      const m = o.paymentMethod || 'Cash on Delivery';
      const prev = paymentBreakdownMap.get(m) || { method: m, count: 0, amount: 0 };
      paymentBreakdownMap.set(m, { method: m, count: prev.count + 1, amount: prev.amount + Number(o.total || 0) });
    });

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    const topCategories = Array.from(categorySalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const campaignPerf = offerCampaigns
      .map((c) => ({ name: c.name, usedCount: c.usedCount || 0, limit: c.usageLimit || 100 }))
      .sort((a, b) => b.usedCount - a.usedCount)
      .slice(0, 6);

    const couponPerf = coupons
      .map((c) => ({ code: c.code, usedCount: c.usedCount || 0, limit: c.maxUsageLimit || 100 }))
      .sort((a, b) => b.usedCount - a.usedCount)
      .slice(0, 6);

    // Real Website Visitor Metrics (tracked visits + cart sessions + registered/order accounts)
    const uniqueVisitorIds = new Set<string>();
    trackedVisits.forEach((v) => v.visitorId && uniqueVisitorIds.add(v.visitorId));
    guestCartSessions.forEach((s) => {
      const key = s.customerId || s.sessionId || s.ipAddress;
      if (key) uniqueVisitorIds.add(key);
    });
    registeredCustomers.forEach((c) => c.id && uniqueVisitorIds.add(c.id));

    const todayVisitorIds = new Set<string>();
    trackedVisits
      .filter((v) => (v.timestamp || '').slice(0, 10) === todayStr)
      .forEach((v) => v.visitorId && todayVisitorIds.add(v.visitorId));
    guestCartSessions
      .filter((s) => (s.updatedAt || s.timestamp || '').slice(0, 10) === todayStr)
      .forEach((s) => {
        const key = s.customerId || s.sessionId || s.ipAddress;
        if (key) todayVisitorIds.add(key);
      });

    const fifteenMinAgo = Date.now() - 15 * 60 * 1000;
    const liveVisitorIds = new Set<string>();
    trackedVisits
      .filter((v) => new Date(v.timestamp).getTime() >= fifteenMinAgo)
      .forEach((v) => v.visitorId && liveVisitorIds.add(v.visitorId));
    guestCartSessions
      .filter((s) => new Date(s.updatedAt || s.timestamp || 0).getTime() >= fifteenMinAgo)
      .forEach((s) => {
        const key = s.customerId || s.sessionId || s.ipAddress;
        if (key) liveVisitorIds.add(key);
      });

    const divisionVisitCounts = {
      dress: trackedVisits.filter((v) => v.section === 'dress').length,
      skincare: trackedVisits.filter((v) => v.section === 'skincare').length,
      beautyParlour: trackedVisits.filter((v) => v.section === 'beauty-parlour').length,
      landing: trackedVisits.filter((v) => v.section === 'landing').length,
    };

    const deviceVisitCounts = {
      Mobile:
        trackedVisits.filter((v) => v.device === 'Mobile').length +
        guestCartSessions.filter((s) => s.device === 'Mobile').length,
      Desktop:
        trackedVisits.filter((v) => v.device === 'Desktop').length +
        guestCartSessions.filter((s) => s.device === 'Desktop').length,
      Tablet:
        trackedVisits.filter((v) => v.device === 'Tablet').length +
        guestCartSessions.filter((s) => s.device !== 'Mobile' && s.device !== 'Desktop').length,
    };

    return {
      totalVisitors: uniqueVisitorIds.size,
      todayVisitors: todayVisitorIds.size,
      liveVisitors: liveVisitorIds.size,
      totalPageViews: trackedVisits.length,
      divisionVisitCounts,
      deviceVisitCounts,
      recentVisits: trackedVisits.slice(0, 8),
      totalWebsiteOrders: websiteOrders.length,
      todayOrdersCount: todayOrders.length,
      websiteRevenue,
      totalCustomers: phoneSet.size,
      newCustomersCount,
      returningCustomersCount,
      conversionRate,
      totalProducts: activeWebsiteProducts.length,
      dressProductsCount: dressProducts.length,
      skincareProductsCount: skincareProducts.length,
      websiteCartProducts: totalCartUnits,
      abandonedCarts: abandonedCartSessions.length,
      recoveredCarts: recoveredCartSessions.length,
      convertedCarts: convertedCartSessions.length,
      totalCartSessions: guestCartSessions.length,
      wishlistActivity,
      pendingPayments,
      bankTransfersAwaiting,
      activeCouponsCount: activeCoupons.length,
      activeCampaignsCount: activeCampaigns.length,
      membershipCustomers,
      membershipTiersCount: membershipTiers.length,
      referralSales,
      reviewsCount: customerReviews.length,
      approvedReviewsCount: customerReviews.filter((r) => r.status === 'Approved').length,
      trendData,
      dressSales,
      skincareSales,
      paymentBreakdown: Array.from(paymentBreakdownMap.values()),
      topProducts,
      topCategories,
      campaignPerf,
      couponPerf,
      checkoutInitiatedCount: guestCartSessions.filter((s) => s.activityType === 'Initiated Checkout').length,
    };
  }, [
    orders,
    products,
    registeredCustomers,
    guestCartSessions,
    coupons,
    offerCampaigns,
    membershipTiers,
    affiliateCommissions,
    customerReviews,
    trendRange,
    trackedVisits,
  ]);

  const kpiCards = [
    { label: isBn ? 'মোট ওয়েবসাইট ভিজিটর' : 'Website Visitors', value: metrics.totalVisitors.toLocaleString(), icon: Eye, route: 'website_overview' },
    { label: isBn ? 'আজকের ভিজিটর' : "Today's Visitors", value: metrics.todayVisitors.toLocaleString(), icon: Activity, route: 'website_overview' },
    { label: isBn ? 'লাইভ ভিজিটর (১৫মি)' : 'Live Visitors (15m)', value: metrics.liveVisitors.toLocaleString(), icon: Users, route: 'website_overview' },
    { label: isBn ? 'মোট ওয়েবসাইট অর্ডার' : 'Total Website Orders', value: metrics.totalWebsiteOrders.toLocaleString(), icon: ShoppingBag, route: 'website_orders' },
    { label: isBn ? 'আজকের অর্ডার' : "Today's Orders", value: metrics.todayOrdersCount.toLocaleString(), icon: Clock, route: 'website_orders' },
    { label: isBn ? 'ওয়েবসাইট আয়' : 'Website Revenue', value: `৳${metrics.websiteRevenue.toLocaleString()}`, icon: TrendingUp, route: 'website_orders' },
    { label: isBn ? 'ওয়েবসাইট ক্রেতা' : 'Website Customers', value: metrics.totalCustomers.toLocaleString(), icon: Users, route: 'website_customers' },
    { label: isBn ? 'নতুন ক্রেতা (৩০ দিন)' : 'New Customers', value: metrics.newCustomersCount.toLocaleString(), icon: UserPlus, route: 'website_customers' },
    { label: isBn ? 'কনভার্সন রেট' : 'Conversion Rate', value: `${metrics.conversionRate}%`, icon: Percent, route: 'analytics_tracking' },
    { label: isBn ? 'মোট লাইভ প্রোডাক্ট' : 'Total Products', value: metrics.totalProducts.toLocaleString(), icon: Package, route: 'website_catalogue' },
    { label: isBn ? 'ড্রেস প্রোডাক্টস' : 'Dress Products', value: metrics.dressProductsCount.toLocaleString(), icon: Sparkles, route: 'website_catalogue' },
    { label: isBn ? 'স্কিনকেয়ার প্রোডাক্টস' : 'Skincare Products', value: metrics.skincareProductsCount.toLocaleString(), icon: Sparkles, route: 'website_catalogue' },
    { label: isBn ? 'কার্টে থাকা পণ্য' : 'Website Cart Products', value: metrics.websiteCartProducts.toLocaleString(), icon: ShoppingCart, route: 'website_cart_products' },
    { label: isBn ? 'পরিত্যক্ত কার্ট' : 'Abandoned Carts', value: metrics.abandonedCarts.toLocaleString(), icon: AlertTriangle, route: 'website_cart_products' },
    { label: isBn ? 'উইশলিস্ট অ্যাক্টিভিটি' : 'Wishlist Activity', value: metrics.wishlistActivity.toLocaleString(), icon: Heart, route: 'website_wishlist' },
    { label: isBn ? 'অপেক্ষমাণ পেমেন্ট' : 'Pending Payments', value: metrics.pendingPayments.toLocaleString(), icon: Clock, route: 'website_payments_delivery' },
    { label: isBn ? 'ব্যাংক যাচাই বাকি' : 'Bank Transfers Awaiting Verification', value: metrics.bankTransfersAwaiting.toLocaleString(), icon: Landmark, route: 'website_payments_delivery' },
    { label: isBn ? 'সক্রিয় কুপন' : 'Active Coupons', value: metrics.activeCouponsCount.toLocaleString(), icon: Ticket, route: 'website_offers' },
    { label: isBn ? 'সক্রিয় ক্যাম্পেইন' : 'Active Campaigns', value: metrics.activeCampaignsCount.toLocaleString(), icon: Megaphone, route: 'website_offers' },
    { label: isBn ? 'মেম্বারশিপ ক্রেতা' : 'Membership Customers', value: metrics.membershipCustomers.toLocaleString(), icon: Award, route: 'website_membership' },
    { label: isBn ? 'রেফারেল বিক্রয়' : 'Referral Sales', value: `৳${metrics.referralSales.toLocaleString()}`, icon: Share2, route: 'website_affiliates' },
    { label: isBn ? 'প্রোডাক্ট রিভিউ' : 'Product Reviews', value: `${metrics.approvedReviewsCount}/${metrics.reviewsCount}`, icon: Star, route: 'website_reviews' },
  ];

  const maxTrendRevenue = Math.max(1, ...metrics.trendData.map((d) => d.revenue));
  const maxTrendOrders = Math.max(1, ...metrics.trendData.map((d) => d.ordersCount));
  const divisionTotal = Math.max(1, metrics.dressSales + metrics.skincareSales);
  const custTotal = Math.max(1, metrics.newCustomersCount + metrics.returningCustomersCount);
  const maxPayAmount = Math.max(1, ...metrics.paymentBreakdown.map((p) => p.amount));
  const maxTopProdRev = Math.max(1, ...metrics.topProducts.map((p) => p.revenue));
  const maxTopCatRev = Math.max(1, ...metrics.topCategories.map((c) => c.revenue));

  return (
    <div className="space-y-6">
      {/* 19 Real-Time KPI Cards */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'লাইভ ওয়েবসাইট পারফরম্যান্স' : 'Website Performance'}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] text-[11px]">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTrendRange(d)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  trendRange === d
                    ? 'bg-[#0F2342] text-white keep-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="text-left p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--admin-text-muted)]">
                  <span className="truncate font-semibold">{card.label}</span>
                  <Icon className="w-3.5 h-3.5 shrink-0 text-[var(--admin-accent)]" />
                </div>
                <div className="text-lg font-extrabold text-[var(--admin-text)] font-mono tabular-nums mt-1.5">
                  {card.value}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Website Visitors Section (Real Tracked Storefront Visitors & Division Traffic) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Eye className="w-4 h-4 text-[var(--admin-accent)]" />
              <span>{isBn ? 'ওয়েবসাইট ভিজিটর অ্যানালিটিক্স' : 'Website Visitors'}</span>
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'ড্রেস, স্কিনকেয়ার, বিউটি পার্লার এবং ল্যান্ডিং পেজের রিয়েল-টাইম ভিজিটর পরিসংখ্যান'
                : 'Real storefront visitor sessions across Dress, Skincare, Beauty Parlour & Landing pages'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold">
              {isBn ? `পেজ ভিউ: ${metrics.totalPageViews}` : `Page Views: ${metrics.totalPageViews}`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Summary Stats */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'ভিজিটর সারসংক্ষেপ' : 'Visitor Summary'}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? 'মোট' : 'Total'}</div>
                <div className="text-base font-extrabold font-mono text-[var(--admin-accent)]">{metrics.totalVisitors}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? 'আজকের' : 'Today'}</div>
                <div className="text-base font-extrabold font-mono text-[var(--admin-text)]">{metrics.todayVisitors}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? 'লাইভ' : 'Live'}</div>
                <div className="text-base font-extrabold font-mono text-emerald-600">{metrics.liveVisitors}</div>
              </div>
            </div>
          </div>

          {/* Section Breakdown */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'সেকশন অনুযায়ী ভিজিট' : 'Visits by Storefront Section'}
            </div>
            <div className="space-y-1.5 text-[11px]">
              {[
                { label: isBn ? 'ড্রেস (/dress)' : 'Dress (/dress)', count: metrics.divisionVisitCounts.dress },
                { label: isBn ? 'স্কিনকেয়ার (/skincare)' : 'Skincare (/skincare)', count: metrics.divisionVisitCounts.skincare },
                { label: isBn ? 'বিউটি পার্লার (/beauty-parlour)' : 'Beauty Parlour (/beauty-parlour)', count: metrics.divisionVisitCounts.beautyParlour },
                { label: isBn ? 'ল্যান্ডিং পেজ' : 'Landing Pages', count: metrics.divisionVisitCounts.landing },
              ].map((sec) => (
                <div key={sec.label} className="flex items-center justify-between">
                  <span className="text-[var(--admin-text)]">{sec.label}</span>
                  <span className="font-mono font-bold text-[var(--admin-accent)]">{sec.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Device Breakdown */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'ডিভাইস অনুযায়ী ভিজিটর' : 'Visitors by Device'}
            </div>
            <div className="space-y-2 pt-1 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[var(--admin-text)]">
                  <Smartphone className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                  <span>{isBn ? 'মোবাইল' : 'Mobile'}</span>
                </span>
                <span className="font-mono font-bold text-[var(--admin-text)]">{metrics.deviceVisitCounts.Mobile}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[var(--admin-text)]">
                  <Monitor className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                  <span>{isBn ? 'ডেস্কটপ' : 'Desktop'}</span>
                </span>
                <span className="font-mono font-bold text-[var(--admin-text)]">{metrics.deviceVisitCounts.Desktop}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[var(--admin-text)]">
                  <Monitor className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                  <span>{isBn ? 'ট্যাবলেট / অন্যান্য' : 'Tablet / Other'}</span>
                </span>
                <span className="font-mono font-bold text-[var(--admin-text)]">{metrics.deviceVisitCounts.Tablet}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Visitor Activity */}
        <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
          <div className="px-3.5 py-2 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] font-bold text-[var(--admin-text)]">
            {isBn ? 'সাম্প্রতিক ওয়েবসাইট ভিজিটর লগ' : 'Recent Storefront Visitor Activity'}
          </div>
          {metrics.recentVisits.length === 0 ? (
            <div className="p-4 text-center text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'ওয়েবসাইট ওপেন করলে এখানে লাইভ ভিজিটর তথ্য প্রদর্শিত হবে।'
                : 'Live visitor entries will appear here as visitors browse the storefront.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[11px]">
                    <th className="px-3 py-2">{isBn ? 'ভিজিটর আইডি' : 'Visitor ID'}</th>
                    <th className="px-3 py-2">{isBn ? 'সেকশন' : 'Section'}</th>
                    <th className="px-3 py-2">{isBn ? 'পাথ' : 'Path'}</th>
                    <th className="px-3 py-2">{isBn ? 'ডিভাইস' : 'Device'}</th>
                    <th className="px-3 py-2">{isBn ? 'সোর্স' : 'Source'}</th>
                    <th className="px-3 py-2 text-right">{isBn ? 'সময়' : 'Time'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {metrics.recentVisits.map((v) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 font-mono text-[11px] text-[var(--admin-text)]">{v.visitorId}</td>
                      <td className="px-3 py-2 font-semibold uppercase text-[11px] text-[var(--admin-accent)]">{v.section}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-[var(--admin-text-muted)]">{v.path}</td>
                      <td className="px-3 py-2 text-[11px] text-[var(--admin-text)]">{v.device}</td>
                      <td className="px-3 py-2 text-[11px] text-[var(--admin-text-muted)]">{v.trafficSource}</td>
                      <td className="px-3 py-2 text-right font-mono text-[11px] text-[var(--admin-text-muted)]">
                        {new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 11 Interactive SVG / Responsive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* 1. Website Sales Trend (SVG Area/Line) */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-[var(--admin-text)]">1. Website Sales Trend ({trendRange} Days)</h4>
            <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
              ৳{metrics.trendData.reduce((s, d) => s + d.revenue, 0).toLocaleString()}
            </span>
          </div>
          <svg viewBox="0 0 420 120" className="w-full h-32 overflow-visible">
            <polyline
              fill="none"
              stroke="var(--admin-text)"
              strokeWidth="2.5"
              points={metrics.trendData
                .map((d, i) => {
                  const x = (i / Math.max(1, metrics.trendData.length - 1)) * 400 + 10;
                  const y = 100 - (d.revenue / maxTrendRevenue) * 82;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {metrics.trendData.map((d, i) => {
              const x = (i / Math.max(1, metrics.trendData.length - 1)) * 400 + 10;
              const y = 100 - (d.revenue / maxTrendRevenue) * 82;
              return (
                <g key={d.date}>
                  <circle cx={x} cy={y} r="3" fill="var(--admin-text)">
                    <title>{`${d.date}: ৳${d.revenue.toLocaleString()}`}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
          <div className="flex justify-between text-[10px] font-mono text-[var(--admin-text-muted)]">
            <span>{metrics.trendData[0]?.label}</span>
            <span>{metrics.trendData[Math.floor(metrics.trendData.length / 2)]?.label}</span>
            <span>{metrics.trendData[metrics.trendData.length - 1]?.label}</span>
          </div>
        </div>

        {/* 2. Orders Trend (SVG Bar Chart) */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-[var(--admin-text)]">2. Orders Trend ({trendRange} Days)</h4>
            <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
              {metrics.trendData.reduce((s, d) => s + d.ordersCount, 0)} Orders
            </span>
          </div>
          <div className="h-32 flex items-end gap-1.5 pt-3">
            {metrics.trendData.map((d) => {
              const pct = Math.max(4, Math.round((d.ordersCount / maxTrendOrders) * 100));
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group" title={`${d.date}: ${d.ordersCount} orders`}>
                  <div
                    className="w-full rounded-t transition-colors"
                    style={{ height: `${pct}%`, backgroundColor: 'var(--admin-text)', opacity: 0.8 }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[var(--admin-text-muted)]">
            <span>{metrics.trendData[0]?.label}</span>
            <span>{metrics.trendData[metrics.trendData.length - 1]?.label}</span>
          </div>
        </div>

        {/* 3. Dress vs Skincare Sales */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <h4 className="font-bold text-[var(--admin-text)]">3. Dress vs Skincare Sales</h4>
          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[var(--admin-text)]">Dress Division</span>
                <span className="font-mono text-[var(--admin-text)]">
                  ৳{metrics.dressSales.toLocaleString()} ({Math.round((metrics.dressSales / divisionTotal) * 100)}%)
                </span>
              </div>
              <div className="h-3 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                <div className="h-full" style={{ width: `${Math.round((metrics.dressSales / divisionTotal) * 100)}%`, backgroundColor: 'var(--admin-text)' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[var(--admin-text)]">Skincare Division</span>
                <span className="font-mono text-[var(--admin-text)]">
                  ৳{metrics.skincareSales.toLocaleString()} ({Math.round((metrics.skincareSales / divisionTotal) * 100)}%)
                </span>
              </div>
              <div className="h-3 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                <div className="h-full bg-zinc-500" style={{ width: `${Math.round((metrics.skincareSales / divisionTotal) * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* 4. New vs Returning Customers */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <h4 className="font-bold text-[var(--admin-text)]">4. New vs Returning Customers</h4>
          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[var(--admin-text)]">New Customers</span>
                <span className="font-mono">{metrics.newCustomersCount} ({Math.round((metrics.newCustomersCount / custTotal) * 100)}%)</span>
              </div>
              <div className="h-3 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                <div className="h-full" style={{ width: `${Math.round((metrics.newCustomersCount / custTotal) * 100)}%`, backgroundColor: 'var(--admin-text)' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[var(--admin-text)]">Returning Customers</span>
                <span className="font-mono">{metrics.returningCustomersCount} ({Math.round((metrics.returningCustomersCount / custTotal) * 100)}%)</span>
              </div>
              <div className="h-3 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                <div className="h-full bg-zinc-500" style={{ width: `${Math.round((metrics.returningCustomersCount / custTotal) * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* 5. Payment Method Breakdown */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <h4 className="font-bold text-[var(--admin-text)]">5. Payment Method Breakdown</h4>
          {metrics.paymentBreakdown.length === 0 ? (
            <div className="text-[var(--admin-text-muted)] py-4">No website orders recorded yet.</div>
          ) : (
            metrics.paymentBreakdown.map((pm) => (
              <div key={pm.method} className="space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--admin-text)]">{pm.method} ({pm.count})</span>
                  <span className="font-mono text-[var(--admin-text)]">৳{pm.amount.toLocaleString()}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.round((pm.amount / maxPayAmount) * 100)}%`, backgroundColor: 'var(--admin-text)' }} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* 6. Conversion Funnel */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <h4 className="font-bold text-[var(--admin-text)]">6. Storefront Conversion Funnel</h4>
          {[
            { label: 'Cart Sessions Recorded', count: metrics.totalCartSessions, opacity: 0.45 },
            { label: 'Initiated Checkout', count: Math.max(metrics.checkoutInitiatedCount, metrics.totalWebsiteOrders), opacity: 0.7 },
            { label: 'Completed Orders', count: metrics.totalWebsiteOrders, opacity: 1 },
          ].map((step) => {
            const denom = Math.max(1, metrics.totalCartSessions, metrics.totalWebsiteOrders);
            return (
              <div key={step.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--admin-text)]">{step.label}</span>
                  <span className="font-mono font-bold">{step.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, Math.round((step.count / denom) * 100))}%`,
                      backgroundColor: 'var(--admin-text)',
                      opacity: step.opacity,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* 7. Abandoned Cart Recovery */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <h4 className="font-bold text-[var(--admin-text)]">7. Abandoned Cart Recovery</h4>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Abandoned</div>
              <div className="text-base font-bold font-mono text-[var(--admin-text)]">{metrics.abandonedCarts}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Recovered</div>
              <div className="text-base font-bold font-mono text-[var(--admin-text)]">{metrics.recoveredCarts}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Converted</div>
              <div className="text-base font-bold font-mono text-[var(--admin-text)]">{metrics.convertedCarts}</div>
            </div>
          </div>
        </div>

        {/* 8. Campaign Performance */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
          <h4 className="font-bold text-[var(--admin-text)]">8. Campaign Performance</h4>
          {metrics.campaignPerf.length === 0 ? (
            <div className="text-[var(--admin-text-muted)]">No campaigns created yet.</div>
          ) : (
            metrics.campaignPerf.map((c) => (
              <div key={c.name} className="space-y-1">
                <div className="flex justify-between">
                  <span className="truncate text-[var(--admin-text)]">{c.name}</span>
                  <span className="font-mono text-[var(--admin-text-muted)]">{c.usedCount}/{c.limit}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.min(100, Math.round((c.usedCount / Math.max(1, c.limit)) * 100))}%`, backgroundColor: 'var(--admin-text)' }} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* 9. Coupon Performance */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
          <h4 className="font-bold text-[var(--admin-text)]">9. Coupon Performance</h4>
          {metrics.couponPerf.length === 0 ? (
            <div className="text-[var(--admin-text-muted)]">No coupons configured yet.</div>
          ) : (
            metrics.couponPerf.map((cp) => (
              <div key={cp.code} className="space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[var(--admin-text)]">{cp.code}</span>
                  <span className="font-mono text-[var(--admin-text-muted)]">{cp.usedCount} / {cp.limit}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.min(100, Math.round((cp.usedCount / Math.max(1, cp.limit)) * 100))}%`, backgroundColor: 'var(--admin-text)' }} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* 10. Top Selling Products */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
          <h4 className="font-bold text-[var(--admin-text)]">10. Top Selling Products (Website)</h4>
          {metrics.topProducts.length === 0 ? (
            <div className="text-[var(--admin-text-muted)]">No website product sales recorded yet.</div>
          ) : (
            metrics.topProducts.map((tp) => (
              <div key={tp.name} className="space-y-1">
                <div className="flex justify-between">
                  <span className="truncate text-[var(--admin-text)]">{tp.name} ({tp.qty} pcs)</span>
                  <span className="font-mono font-bold">৳{tp.revenue.toLocaleString()}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.round((tp.revenue / maxTopProdRev) * 100)}%`, backgroundColor: 'var(--admin-text)' }} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* 11. Top Categories */}
        <div className="lg:col-span-2 p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
          <h4 className="font-bold text-[var(--admin-text)]">11. Top Categories (Website Revenue)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {metrics.topCategories.length === 0 ? (
              <div className="text-[var(--admin-text-muted)]">No category sales recorded yet.</div>
            ) : (
              metrics.topCategories.map((tc) => (
                <div key={tc.category} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[var(--admin-text)]">{tc.category} ({tc.qty} units)</span>
                    <span className="font-mono">৳{tc.revenue.toLocaleString()}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                    <div className="h-full" style={{ width: `${Math.round((tc.revenue / maxTopCatRev) * 100)}%`, backgroundColor: 'var(--admin-text)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
