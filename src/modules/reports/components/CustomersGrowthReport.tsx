import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerReview,
  ExpenseRecord,
  LandingAnalyticsEvent,
  LandingPage,
  MarketingCampaign,
  Order,
  Product,
  ReferralCustomerRecord,
  ReferralOrderReward,
  RegisteredWebCustomer,
  WebsiteLead,
} from '../../../types';
import {
  classifyProductDivision,
  expenseMatchesCategoryScope,
  getOrderScopedRevenue,
  normalizeDateOnly,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import { computeUnifiedCustomerRecords } from '../../customers/utils/crmUtils';
import {
  computeGrowthPct,
  formatMoney,
  formatPct,
  IsolatedDivision,
  matchesPreviousWindow,
  matchesReportDate,
  ReportDateRange,
  ReportExportPayload,
} from '../utils/reportHelpers';
import {
  KpiCardItem,
  ReportBarChart,
  ReportDataTable,
  ReportDonutShareCard,
  ReportKpiGrid,
  ReportSubPageTabs,
} from './ReportPrimitives';
import { GitBranch, Megaphone, PanelsTopLeft, Star, Users } from 'lucide-react';

export type CustomersGrowthSubPage =
  | 'customer_report'
  | 'referral_report'
  | 'marketing_report'
  | 'landing_report';

interface CustomersGrowthReportProps {
  initialSubPage?: CustomersGrowthSubPage;
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerReviews: CustomerReview[];
  referrers: ReferralCustomerRecord[];
  rewards: ReferralOrderReward[];
  campaigns: MarketingCampaign[];
  landings: LandingPage[];
  landingAnalyticsEvents: LandingAnalyticsEvent[];
  websiteLeads: WebsiteLead[];
  beautyBookings: BeautyBooking[];
  division: IsolatedDivision;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const CustomersGrowthReport: React.FC<CustomersGrowthReportProps> = ({
  initialSubPage = 'customer_report',
  orders,
  products,
  expenses,
  customers,
  registeredCustomers,
  customerGroups,
  customerReviews,
  referrers,
  rewards,
  campaigns,
  landings,
  landingAnalyticsEvents,
  websiteLeads,
  beautyBookings,
  division,
  dateRange,
  customFrom,
  customTo,
  isBn,
  onExportStateChange,
}) => {
  const [subPage, setSubPage] = useState<CustomersGrowthSubPage>(initialSubPage);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const data = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const windowOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesReportDate(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    const prevOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesPreviousWindow(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    const windowBeauty =
      division === 'Beauty Parlour'
        ? beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo))
        : [];

    // Customer metrics strictly scoped to division
    const unified = computeUnifiedCustomerRecords({
      crmCustomers: customers,
      registeredCustomers,
      orders: windowOrders,
      customerGroups,
      products,
    }).filter((c) => !c.isArchived);

    const customerRecords =
      division === 'Beauty Parlour'
        ? (() => {
            const bMap = new Map<string, { name: string; phone: string; orders: number; spent: number; lastDate: string }>();
            windowBeauty.forEach((b) => {
              const key = b.customerPhone || b.customerName;
              const cur = bMap.get(key) || { name: b.customerName, phone: b.customerPhone, orders: 0, spent: 0, lastDate: '' };
              cur.orders += 1;
              if (!['Cancelled', 'Rejected', 'No Show'].includes(b.status)) {
                cur.spent += Number(b.totalAmount || 0);
              }
              if (b.date > cur.lastDate) cur.lastDate = b.date;
              bMap.set(key, cur);
            });
            return Array.from(bMap.values()).map((c) => ({
              code: c.phone || 'SALON',
              name: c.name,
              phone: c.phone,
              status: c.orders >= 3 ? 'VIP' : c.orders === 2 ? 'Returning' : c.orders === 1 ? 'New' : 'Inactive',
              ordersCount: c.orders,
              spent: c.spent,
              avgSpend: c.orders > 0 ? Math.round(c.spent / c.orders) : 0,
              lastOrderDate: c.lastDate,
            }));
          })()
        : unified
            .filter((c) => c.alvinaTotalOrders > 0)
            .map((c) => ({
              code: c.customerCode,
              name: c.name,
              phone: c.phone,
              status: c.status,
              ordersCount: c.alvinaTotalOrders,
              spent: c.alvinaTotalSpent,
              avgSpend: c.alvinaAverageOrderValue,
              lastOrderDate: c.lastOrderDate || '',
            }));

    const totalCustomers = customerRecords.length;
    const newCust = customerRecords.filter((c) => c.status === 'New').length;
    const returningCust = customerRecords.filter((c) => c.status === 'Returning').length;
    const activeCust = customerRecords.filter((c) => c.status === 'Active' || c.ordersCount > 0).length;
    const inactiveCust = customerRecords.filter((c) => c.status === 'Inactive').length;
    const vipCust = customerRecords.filter((c) => c.status === 'VIP').length;
    const totalClv = customerRecords.reduce((s, c) => s + c.spent, 0);
    const avgSpending = totalCustomers > 0 ? Math.round(totalClv / totalCustomers) : 0;
    const retentionRate = totalCustomers > 0 ? ((returningCust + vipCust) / totalCustomers) * 100 : 0;
    const prevUniqueCount = new Set(prevOrders.map((o) => o.phone || o.customer)).size;
    const customerGrowth = computeGrowthPct(totalCustomers, prevUniqueCount);

    // Reviews & Rating strictly isolated by division
    const scopedReviews = customerReviews.filter((r) => {
      if (!matchesReportDate(r.createdAt, dateRange, customFrom, customTo)) return false;
      if (division === 'Beauty Parlour') {
        return r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour' || Boolean(r.beautyServiceId);
      }
      const div = r.division || classifyProductDivision(products.find((p) => Number(p.id) === Number(r.productId)), r.productName);
      return div === division;
    });
    const avgRating =
      scopedReviews.length > 0
        ? scopedReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / scopedReviews.length
        : 0;
    const itemRatingMap = new Map<string, { item: string; count: number; totalStars: number }>();
    scopedReviews.forEach((r) => {
      const label = r.beautyServiceName || r.productName || 'Item';
      const cur = itemRatingMap.get(label) || { item: label, count: 0, totalStars: 0 };
      cur.count += 1;
      cur.totalStars += Number(r.rating || 0);
      itemRatingMap.set(label, cur);
    });
    const itemRatings = Array.from(itemRatingMap.values()).sort((a, b) => b.count - a.count);

    // Referrals
    const scopedRewards = rewards.filter((rw) => {
      if (!matchesReportDate(rw.createdAt, dateRange, customFrom, customTo)) return false;
      const ord = activeOrders.find((o) => Number(o.id) === Number(rw.orderId));
      if (!ord) return division === 'Dress';
      return division !== 'Beauty Parlour' && orderMatchesCategoryScope(ord, products, division);
    });
    const refOrdersFromOrders = windowOrders.filter((o) => Boolean(o.referralCode));
    const totalReferrals = scopedRewards.length || refOrdersFromOrders.length || referrers.reduce((s, r) => s + r.successfulReferrals + r.pendingReferrals, 0);
    const successfulReferrals =
      scopedRewards.filter((r) => ['Qualified', 'Approved', 'Rewarded', 'Completed'].includes(r.status)).length ||
      referrers.reduce((s, r) => s + Number(r.successfulReferrals || 0), 0);
    const pendingReferrals =
      scopedRewards.filter((r) => r.status === 'Pending').length ||
      referrers.reduce((s, r) => s + Number(r.pendingReferrals || 0), 0);
    const referralRevenue =
      scopedRewards.reduce((s, r) => s + Number(r.orderAmount || 0), 0) +
      refOrdersFromOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
    const totalRefClicks = referrers.reduce((s, r) => s + Number(r.totalClicks || 0), 0);
    const referralConversion = totalRefClicks > 0 ? (successfulReferrals / totalRefClicks) * 100 : totalReferrals > 0 ? (successfulReferrals / totalReferrals) * 100 : 0;

    // Marketing Report
    const adExpenses = expenses
      .filter((e) => matchesReportDate(e.date, dateRange, customFrom, customTo))
      .filter((e) => expenseMatchesCategoryScope(e, division))
      .filter((e) => /ad|facebook|boost|marketing|promo/i.test(`${e.category} ${e.note || ''}`))
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    const campaignPerf = campaigns.map((cmp) => {
      const matchedOrders = windowOrders.filter(
        (o) =>
          (cmp.utmCampaign && o.utmCampaign === cmp.utmCampaign) ||
          (cmp.promoCode && o.couponCode === cmp.promoCode)
      );
      const rev = matchedOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
      const spend = Number(cmp.spend || cmp.budget || 0);
      const reach = Number(cmp.reach || cmp.sentCount || 0);
      const impressions = reach;
      const clicks = Number(cmp.clicks || 0);
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const convRate = clicks > 0 ? (matchedOrders.length / clicks) * 100 : reach > 0 ? (matchedOrders.length / reach) * 100 : 0;
      const roas = spend > 0 ? rev / spend : 0;
      return {
        name: cmp.name,
        channel: cmp.channel,
        status: cmp.status,
        spend,
        reach,
        impressions,
        clicks,
        ctr,
        orders: matchedOrders.length,
        revenue: rev,
        convRate,
        roas,
      };
    });
    const totalCampSpend = campaignPerf.reduce((s, c) => s + c.spend, 0) + adExpenses;
    const totalCampReach = campaignPerf.reduce((s, c) => s + c.reach, 0);
    const totalCampClicks = campaignPerf.reduce((s, c) => s + c.clicks, 0);
    const totalCampOrders = campaignPerf.reduce((s, c) => s + c.orders, 0);
    const totalCampRevenue = campaignPerf.reduce((s, c) => s + c.revenue, 0);
    const overallCtr = totalCampReach > 0 ? (totalCampClicks / totalCampReach) * 100 : 0;
    const overallConv = totalCampClicks > 0 ? (totalCampOrders / totalCampClicks) * 100 : totalCampReach > 0 ? (totalCampOrders / totalCampReach) * 100 : 0;
    const overallRoas = totalCampSpend > 0 ? totalCampRevenue / totalCampSpend : 0;

    // Landing Page Report
    const landingPerf = landings.map((lp) => {
      const events = landingAnalyticsEvents.filter(
        (ev) => ev.landingPageId === lp.id && matchesReportDate(ev.timestamp, dateRange, customFrom, customTo)
      );
      const viewsFromEvents = events.filter((e) => e.eventType === 'view').length;
      const uniqueVisitors = new Set(events.map((e) => e.visitorId)).size || Math.round(Number(lp.views || 0) * 0.85);
      const pageViews = viewsFromEvents || Number(lp.views || 0);
      const matchedOrders = windowOrders.filter(
        (o) => Number(o.landingPageId) === Number(lp.id) || (lp.slug && o.landingPageSlug === lp.slug)
      );
      const leads = websiteLeads.filter((wl) => matchesReportDate(wl.timestamp, dateRange, customFrom, customTo)).length || Number(lp.leadsCount || 0);
      const ordersCount = matchedOrders.length || Number(lp.ordersCount || 0);
      const revenue =
        matchedOrders.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0) ||
        Number(lp.revenue || 0);
      const convRate = pageViews > 0 ? ((ordersCount + leads) / pageViews) * 100 : 0;
      return {
        name: lp.name,
        slug: `/${lp.slug}`,
        status: lp.status,
        pageViews,
        uniqueVisitors,
        leads,
        ordersCount,
        revenue,
        convRate,
      };
    });

    const lpTotalViews = landingPerf.reduce((s, l) => s + l.pageViews, 0);
    const lpUniqueVisitors = landingPerf.reduce((s, l) => s + l.uniqueVisitors, 0);
    const lpLeads = landingPerf.reduce((s, l) => s + l.leads, 0);
    const lpOrders = landingPerf.reduce((s, l) => s + l.ordersCount, 0);
    const lpRevenue = landingPerf.reduce((s, l) => s + l.revenue, 0);
    const lpConv = lpTotalViews > 0 ? ((lpOrders + lpLeads) / lpTotalViews) * 100 : 0;

    return {
      customerRecords,
      totalCustomers,
      newCust,
      returningCust,
      activeCust,
      inactiveCust,
      vipCust,
      totalClv,
      avgSpending,
      retentionRate,
      customerGrowth,
      scopedReviews,
      avgRating,
      itemRatings,
      scopedRewards,
      totalReferrals,
      successfulReferrals,
      pendingReferrals,
      referralRevenue,
      referralConversion,
      campaignPerf,
      totalCampSpend,
      totalCampReach,
      totalCampClicks,
      totalCampRevenue,
      overallCtr,
      overallConv,
      overallRoas,
      landingPerf,
      lpTotalViews,
      lpUniqueVisitors,
      lpLeads,
      lpOrders,
      lpRevenue,
      lpConv,
    };
  }, [
    orders,
    products,
    expenses,
    customers,
    registeredCustomers,
    customerGroups,
    customerReviews,
    referrers,
    rewards,
    campaigns,
    landings,
    landingAnalyticsEvents,
    websiteLeads,
    beautyBookings,
    division,
    dateRange,
    customFrom,
    customTo,
  ]);

  const viewSpec = useMemo(() => {
    if (subPage === 'customer_report') {
      const kpis: KpiCardItem[] = [
        {
          label: isBn ? 'মোট / সক্রিয় / নিষ্ক্রিয়' : 'Total / Active / Inactive',
          value: `${data.totalCustomers} / ${data.activeCust} / ${data.inactiveCust}`,
        },
        {
          label: isBn ? 'নতুন / রিটার্নিং / VIP' : 'New / Returning / VIP',
          value: `${data.newCust} / ${data.returningCust} / ${data.vipCust}`,
          tone: 'pink',
        },
        {
          label: isBn ? 'গড় ব্যয় ও মোট CLV' : 'Avg Spending / Total CLV',
          value: `${formatMoney(data.avgSpending)} / ${formatMoney(data.totalClv)}`,
          sublabel: `${isBn ? 'রিটেনশন:' : 'Retention:'} ${formatPct(data.retentionRate)} · ${isBn ? 'গ্রোথ:' : 'Growth:'} ${data.customerGrowth.label}`,
          tone: 'emerald',
        },
        {
          label: isBn ? 'রিভিউ ও গড় রেটিং' : 'Reviews & Avg Rating',
          value: `${data.scopedReviews.length} · ${data.avgRating.toFixed(1)} ★`,
          tone: 'amber',
        },
      ];
      const columns = [
        { key: 'code', label: 'ID' },
        { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Segment' },
        { key: 'orders', label: isBn ? 'মোট অর্ডার' : 'Orders', align: 'right' as const },
        { key: 'avg', label: isBn ? 'গড় ক্রয়' : 'Avg Spend', align: 'right' as const },
        { key: 'clv', label: 'CLV', align: 'right' as const },
        { key: 'last', label: isBn ? 'সর্বশেষ ক্রয়' : 'Last Order' },
      ];
      const rows = [...data.customerRecords]
        .sort((a, b) => b.spent - a.spent)
        .map((c) => ({
          code: c.code,
          name: c.name,
          phone: c.phone,
          status: c.status,
          orders: c.ordersCount,
          avg: formatMoney(c.avgSpend),
          clv: formatMoney(c.spent),
          last: c.lastOrderDate ? normalizeDateOnly(c.lastOrderDate) : '—',
        }));
      return {
        titleEn: `Customer & Review Report (${division})`,
        titleBn: `কাস্টমার ও রিভিউ রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    if (subPage === 'referral_report') {
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট রেফারেল' : 'Total Referrals', value: String(data.totalReferrals) },
        { label: isBn ? 'সফল রেফারেল' : 'Successful Referrals', value: String(data.successfulReferrals), tone: 'emerald' },
        { label: isBn ? 'পেন্ডিং রেফারেল' : 'Pending Referrals', value: String(data.pendingReferrals), tone: 'amber' },
        {
          label: isBn ? 'রেফারেল সেলস ও কনভার্শন' : 'Referral Revenue & Conversion',
          value: `${formatMoney(data.referralRevenue)} (${formatPct(data.referralConversion)})`,
          tone: 'pink',
        },
      ];
      const columns = [
        { key: 'referrer', label: isBn ? 'রেফারার' : 'Referrer' },
        { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
        { key: 'code', label: isBn ? 'রেফারেল কোড' : 'Code' },
        { key: 'clicks', label: isBn ? 'ক্লিক' : 'Clicks', align: 'right' as const },
        { key: 'success', label: isBn ? 'সফল' : 'Successful', align: 'right' as const },
        { key: 'pending', label: isBn ? 'পেন্ডিং' : 'Pending', align: 'right' as const },
        { key: 'earned', label: isBn ? 'রিওয়ার্ড / আয়' : 'Rewards Earned', align: 'right' as const },
      ];
      const rows = referrers.map((rf) => ({
        referrer: rf.referrerName,
        phone: rf.referrerPhone,
        code: rf.referralCode,
        clicks: rf.totalClicks,
        success: rf.successfulReferrals,
        pending: rf.pendingReferrals,
        earned: formatMoney(rf.totalDiscountEarned),
      }));
      return {
        titleEn: `Referral Report (${division})`,
        titleBn: `রেফারেল রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    if (subPage === 'marketing_report') {
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট ক্যাম্পেইন' : 'Total Campaigns', value: String(data.campaignPerf.length) },
        {
          label: isBn ? 'বিজ্ঞাপন ব্যয় (Ad Spend)' : 'Ad Spend',
          value: formatMoney(data.totalCampSpend),
          tone: 'amber',
        },
        {
          label: isBn ? 'রিচ / ক্লিক / CTR' : 'Reach / Clicks / CTR',
          value: `${data.totalCampReach.toLocaleString()} / ${data.totalCampClicks.toLocaleString()} (${formatPct(data.overallCtr)})`,
          tone: 'sky',
        },
        {
          label: isBn ? 'রেভিনিউ / ROAS' : 'Campaign Revenue & ROAS',
          value: `${formatMoney(data.totalCampRevenue)} (${data.overallRoas.toFixed(2)}x)`,
          sublabel: `${isBn ? 'কনভার্শন:' : 'Conv Rate:'} ${formatPct(data.overallConv)}`,
          tone: 'emerald',
        },
      ];
      const columns = [
        { key: 'name', label: isBn ? 'ক্যাম্পেইনের নাম' : 'Campaign' },
        { key: 'channel', label: isBn ? 'চ্যানেল' : 'Channel' },
        { key: 'spend', label: isBn ? 'ব্যয়' : 'Ad Spend', align: 'right' as const },
        { key: 'reach', label: isBn ? 'রিচ/ইমপ্রেশন' : 'Reach / Impr.', align: 'right' as const },
        { key: 'clicks', label: isBn ? 'ক্লিক (CTR)' : 'Clicks (CTR)', align: 'right' as const },
        { key: 'orders', label: isBn ? 'অর্ডার' : 'Orders', align: 'right' as const },
        { key: 'revenue', label: isBn ? 'রেভিনিউ' : 'Revenue', align: 'right' as const },
        { key: 'roas', label: 'ROAS', align: 'right' as const },
      ];
      const rows = data.campaignPerf.map((c) => ({
        name: c.name,
        channel: c.channel,
        spend: formatMoney(c.spend),
        reach: c.reach.toLocaleString(),
        clicks: `${c.clicks} (${formatPct(c.ctr)})`,
        orders: c.orders,
        revenue: formatMoney(c.revenue),
        roas: `${c.roas.toFixed(2)}x`,
      }));
      return {
        titleEn: `Marketing Report (${division})`,
        titleBn: `মার্কেটিং রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    // landing_report
    const kpis: KpiCardItem[] = [
      { label: isBn ? 'মোট ল্যান্ডিং পেজ' : 'Total Landing Pages', value: String(data.landingPerf.length) },
      {
        label: isBn ? 'মোট ভিউ / ইউনিক ভিজিটর' : 'Page Views / Unique Visitors',
        value: `${data.lpTotalViews.toLocaleString()} / ${data.lpUniqueVisitors.toLocaleString()}`,
        tone: 'sky',
      },
      {
        label: isBn ? 'মোট লিড / অর্ডার' : 'Leads / Orders',
        value: `${data.lpLeads} / ${data.lpOrders}`,
        tone: 'pink',
      },
      {
        label: isBn ? 'ল্যান্ডিং আয় ও কনভার্শন' : 'Revenue & Conversion Rate',
        value: `${formatMoney(data.lpRevenue)} (${formatPct(data.lpConv)})`,
        tone: 'emerald',
      },
    ];
    const columns = [
      { key: 'name', label: isBn ? 'ল্যান্ডিং পেজ' : 'Landing Page' },
      { key: 'slug', label: 'URL Slug' },
      { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
      { key: 'views', label: isBn ? 'পেজ ভিউ' : 'Page Views', align: 'right' as const },
      { key: 'unique', label: isBn ? 'ইউনিক ভিজিটর' : 'Unique', align: 'right' as const },
      { key: 'leads', label: isBn ? 'লিড' : 'Leads', align: 'right' as const },
      { key: 'orders', label: isBn ? 'অর্ডার' : 'Orders', align: 'right' as const },
      { key: 'conv', label: isBn ? 'কনভার্শন %' : 'Conv %', align: 'right' as const },
      { key: 'revenue', label: isBn ? 'রেভিনিউ' : 'Revenue', align: 'right' as const },
    ];
    const rows = data.landingPerf.map((l) => ({
      name: l.name,
      slug: l.slug,
      status: l.status,
      views: l.pageViews,
      unique: l.uniqueVisitors,
      leads: l.leads,
      orders: l.ordersCount,
      conv: formatPct(l.convRate),
      revenue: formatMoney(l.revenue),
    }));
    return {
      titleEn: `Landing Page Report (${division})`,
      titleBn: `ল্যান্ডিং পেজ রিপোর্ট (${division})`,
      kpis,
      columns,
      rows,
    };
  }, [subPage, data, referrers, division, isBn]);

  useEffect(() => {
    onExportStateChange({
      filenameBase: `alvina_${subPage}_${division.toLowerCase().replace(/\s+/g, '_')}`,
      title: isBn ? viewSpec.titleBn : viewSpec.titleEn,
      subtitle: `${isBn ? 'বিভাগ:' : 'Division:'} ${division}`,
      scopeLabel: division,
      dateRangeLabel: dateRange,
      kpis: viewSpec.kpis.map((k) => ({ label: k.label, value: k.value })),
      columns: viewSpec.columns,
      rows: viewSpec.rows,
    });
  }, [subPage, division, dateRange, viewSpec, isBn, onExportStateChange]);

  return (
    <div className="space-y-4">
      <ReportSubPageTabs
        tabs={[
          { id: 'customer_report', labelEn: 'Customer Report', labelBn: 'কাস্টমার রিপোর্ট', icon: Users },
          { id: 'referral_report', labelEn: 'Referral Report', labelBn: 'রেফারেল রিপোর্ট', icon: GitBranch },
          { id: 'marketing_report', labelEn: 'Marketing Report', labelBn: 'মার্কেটিং রিপোর্ট', icon: Megaphone },
          { id: 'landing_report', labelEn: 'Landing Page Report', labelBn: 'ল্যান্ডিং পেজ রিপোর্ট', icon: PanelsTopLeft },
        ]}
        activeTab={subPage}
        onChange={setSubPage}
        isBn={isBn}
      />

      <ReportKpiGrid items={viewSpec.kpis} cols={4} />

      {subPage === 'customer_report' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportDonutShareCard
            title={isBn ? 'গ্রাহক স্তর বিভাজন (VIP / Returning / Active / New / Inactive)' : 'Customer Tier Distribution'}
            valuePrefix=""
            segments={[
              { label: 'VIP', value: data.vipCust, color: '#9D174D' },
              { label: 'Returning', value: data.returningCust, color: '#0F766E' },
              { label: 'New', value: data.newCust, color: '#2563EB' },
              { label: 'Inactive', value: data.inactiveCust, color: '#D97706' },
            ]}
          />
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500" />
              <span>{isBn ? `রিভিউ ও রেটিং (${division})` : `Review & Rating Breakdown (${division})`}</span>
            </h3>
            <div className="overflow-x-auto max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="p-2">{isBn ? 'পণ্য / সার্ভিস' : 'Product / Service'}</th>
                    <th className="p-2 text-right">{isBn ? 'মোট রিভিউ' : 'Reviews'}</th>
                    <th className="p-2 text-right">{isBn ? 'গড় রেটিং' : 'Avg Rating'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {data.itemRatings.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-5 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো রিভিউ পাওয়া যায়নি' : 'No reviews found for this category'}
                      </td>
                    </tr>
                  ) : (
                    data.itemRatings.map((ir) => (
                      <tr key={ir.item}>
                        <td className="p-2 font-semibold text-[var(--admin-text)]">{ir.item}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{ir.count}</td>
                        <td className="p-2 text-right font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                          {(ir.totalStars / ir.count).toFixed(1)} ★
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

      {subPage === 'marketing_report' && (
        <ReportBarChart
          title={isBn ? 'ক্যাম্পেইনভিত্তিক ব্যয় বনাম রেভিনিউ' : 'Campaign Performance Comparison (Revenue vs Ad Spend)'}
          items={data.campaignPerf.slice(0, 10).map((c) => ({
            label: c.name.slice(0, 14),
            value: c.revenue,
            secondaryValue: c.spend,
          }))}
          primaryLabel={isBn ? 'রেভিনিউ' : 'Revenue'}
          secondaryLabel={isBn ? 'অ্যাড ব্যয়' : 'Ad Spend'}
          primaryColor="#0F766E"
          secondaryColor="#D97706"
        />
      )}

      {subPage === 'landing_report' && (
        <ReportBarChart
          title={isBn ? 'ল্যান্ডিং পেজ কনভার্শন ও ভিউ তুলনা' : 'Landing Page Views vs Conversions Comparison'}
          items={data.landingPerf.slice(0, 10).map((l) => ({
            label: l.name.slice(0, 14),
            value: l.pageViews,
            secondaryValue: l.ordersCount + l.leads,
          }))}
          primaryLabel={isBn ? 'পেজ ভিউ' : 'Page Views'}
          secondaryLabel={isBn ? 'অর্ডার + লিড' : 'Orders + Leads'}
          valuePrefix=""
          primaryColor="#2563EB"
          secondaryColor="#9D174D"
        />
      )}

      <ReportDataTable
        title={isBn ? viewSpec.titleBn : viewSpec.titleEn}
        columns={viewSpec.columns}
        rows={viewSpec.rows}
        search={search}
        onSearchChange={setSearch}
        scopeBadge={division}
        isBn={isBn}
      />
    </div>
  );
};
