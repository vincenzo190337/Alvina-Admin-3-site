/**
 * ALVINA ERP - REAL EVENT & ORDER-DRIVEN LANDING PAGE ANALYTICS SERVICE
 * Strictly computes all metrics from real tracked events (`LandingAnalyticsEvent[]`)
 * and non-cancelled/non-deleted real ERP `Order[]`.
 * NEVER invents or pads numbers. Distinguishes Tracked Revenue vs Verified Paid Revenue.
 */

import * as XLSX from 'xlsx';
import { LandingAnalyticsEvent, LandingPage, MarketingCampaign, Order, Product } from '../../../types';

export type AnalyticsDatePreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | 'all_time'
  | 'custom';

export interface FunnelStageMetric {
  stage: 'view' | 'product_click' | 'add_to_cart' | 'checkout_start' | 'purchase';
  labelEn: string;
  labelBn: string;
  count: number;
  conversionFromTopPct: number;
  conversionFromPrevPct: number;
  dropOffFromPrevPct: number;
}

export interface PagePerformanceRow {
  landing: LandingPage;
  views: number;
  uniqueVisitors: number;
  productClicks: number;
  addToCart: number;
  checkoutStarted: number;
  completedOrders: number;
  conversionRatePct: number;
  trackedRevenue: number;
  verifiedPaidRevenue: number;
  avgTimeSeconds: number;
}

export interface AbTestEvaluation {
  landing: LandingPage;
  testId: string;
  status: 'Draft' | 'Running' | 'Paused' | 'Completed';
  visitorsA: number;
  visitorsB: number;
  conversionsA: number;
  conversionsB: number;
  revenueA: number;
  revenueB: number;
  rateA: number;
  rateB: number;
  hasSufficientData: boolean;
  recommendedWinner: 'A' | 'B' | null;
  minViewsRequired: number;
  minConversionsRequired: number;
}

export interface LandingAnalyticsSnapshot {
  totalLandingPages: number;
  publishedCount: number;
  totalViews: number;
  uniqueVisitors: number;
  totalProductClicks: number;
  totalAddToCart: number;
  totalCheckoutStarted: number;
  completedOrders: number;
  trackedRevenue: number;
  verifiedPaidRevenue: number;
  overallConversionRatePct: number;
  pageRows: PagePerformanceRow[];
  funnel: FunnelStageMetric[];
  trafficSources: { source: string; views: number; visitors: number; orders: number; revenue: number }[];
  devices: { device: 'mobile' | 'desktop' | 'tablet'; views: number; sharePct: number; orders: number }[];
  productPerformance: {
    productId: number;
    name: string;
    sku?: string;
    views: number;
    clicks: number;
    addToCart: number;
    purchases: number;
    revenue: number;
    conversionRatePct: number;
  }[];
  campaignPerformance: {
    campaignName: string;
    campaignSource: string;
    landingName: string;
    landingSlug: string;
    visitors: number;
    clicks: number;
    orders: number;
    revenue: number;
    conversionRatePct: number;
  }[];
  abTests: AbTestEvaluation[];
}

const EXCLUDED_ORDER_STATUSES = new Set(['Cancelled', 'Pending Cancel', 'Approved Cancel', 'Lost', 'Returned']);

export function isVerifiedPaidOrder(order: Order): boolean {
  if (EXCLUDED_ORDER_STATUSES.has(order.status) || order.deletedAt) return false;
  if (order.paymentVerificationStatus === 'Verified') return true;
  if (order.paymentApprovalStatus === 'Approved' && Number(order.advance || 0) >= Number(order.total || 0) && Number(order.total || 0) > 0) return true;
  if (order.status === 'Delivered') return true;
  if (order.paymentMethod === 'Paid') return true;
  return false;
}

export function resolveDateRangeBounds(
  preset: AnalyticsDatePreset,
  customStart?: string,
  customEnd?: string
): { startMs: number; endMs: number } {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();

  switch (preset) {
    case 'today':
      return { startMs: startOfToday, endMs: endOfToday };
    case 'yesterday': {
      const yStart = startOfToday - 86400000;
      return { startMs: yStart, endMs: startOfToday - 1 };
    }
    case '7d':
      return { startMs: startOfToday - 6 * 86400000, endMs: endOfToday };
    case '30d':
      return { startMs: startOfToday - 29 * 86400000, endMs: endOfToday };
    case 'this_month': {
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
      return { startMs: mStart, endMs: endOfToday };
    }
    case 'last_month': {
      const lmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0).getTime();
      const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
      return { startMs: lmStart, endMs: lmEnd };
    }
    case 'custom': {
      const s = customStart ? new Date(`${customStart}T00:00:00`).getTime() : 0;
      const e = customEnd ? new Date(`${customEnd}T23:59:59`).getTime() : endOfToday;
      return { startMs: isNaN(s) ? 0 : s, endMs: isNaN(e) ? endOfToday : e };
    }
    case 'all_time':
    default:
      return { startMs: 0, endMs: endOfToday + 86400000 };
  }
}

function orderMatchesLanding(order: Order, lp: LandingPage): boolean {
  if (order.landingPageId && Number(order.landingPageId) === Number(lp.id)) return true;
  if (order.landingPageSlug && order.landingPageSlug.toLowerCase() === lp.slug.toLowerCase()) return true;
  const note = String(order.note || '').toLowerCase();
  const ref = String(order.referenceLink || '').toLowerCase();
  const slugLower = lp.slug.toLowerCase();
  if (slugLower && (note.includes(slugLower) || ref.includes(slugLower))) return true;
  return false;
}

export function computeLandingAnalytics(params: {
  landings: LandingPage[];
  events: LandingAnalyticsEvent[];
  orders: Order[];
  products: Product[];
  campaigns?: MarketingCampaign[];
  datePreset: AnalyticsDatePreset;
  customStart?: string;
  customEnd?: string;
  filterPageId?: number | 'all';
  filterCampaign?: string | 'all';
}): LandingAnalyticsSnapshot {
  const {
    landings,
    events,
    orders,
    products,
    datePreset,
    customStart,
    customEnd,
    filterPageId = 'all',
    filterCampaign = 'all',
  } = params;

  const { startMs, endMs } = resolveDateRangeBounds(datePreset, customStart, customEnd);
  const validOrders = orders.filter((o) => !o.deletedAt && !EXCLUDED_ORDER_STATUSES.has(o.status));

  const targetLandings = landings.filter((lp) => {
    if (filterPageId !== 'all' && Number(lp.id) !== Number(filterPageId)) return false;
    if (filterCampaign !== 'all') {
      const lpCamp = lp.campaignLink?.campaignName || lp.campaignLink?.utmCampaign || lp.campaign || '';
      if (lpCamp !== filterCampaign) return false;
    }
    return true;
  });

  const targetIds = new Set(targetLandings.map((l) => Number(l.id)));

  const filteredEvents = events.filter((ev) => {
    if (!targetIds.has(Number(ev.landingPageId))) return false;
    const t = new Date(ev.timestamp).getTime();
    return !isNaN(t) && t >= startMs && t <= endMs;
  });

  const filteredOrders = validOrders.filter((o) => {
    const t = new Date(o.createdAt || o.date).getTime();
    return isNaN(t) ? true : t >= startMs && t <= endMs;
  });

  const pageRows: PagePerformanceRow[] = targetLandings.map((lp) => {
    const lpEvents = filteredEvents.filter((e) => Number(e.landingPageId) === Number(lp.id));
    const viewsList = lpEvents.filter((e) => e.eventType === 'view');
    const views = viewsList.length;
    const uniqueVisitors = new Set(viewsList.map((e) => e.visitorId)).size;
    const productClicks = lpEvents.filter((e) => e.eventType === 'product_click').length;
    const addToCart = lpEvents.filter((e) => e.eventType === 'add_to_cart').length;
    const checkoutStarted = lpEvents.filter((e) => e.eventType === 'checkout_start').length;

    // Combine matched ERP orders and tracked purchase events (deduplicated by orderId/orderNumber)
    const lpOrders = filteredOrders.filter((o) => orderMatchesLanding(o, lp));
    const purchaseEvents = lpEvents.filter((e) => e.eventType === 'purchase');

    const countedOrderKeys = new Set<string>();
    let completedOrders = 0;
    let trackedRevenue = 0;
    let verifiedPaidRevenue = 0;

    lpOrders.forEach((o) => {
      const key = o.orderNumber || String(o.id);
      if (countedOrderKeys.has(key)) return;
      countedOrderKeys.add(key);
      completedOrders += 1;
      trackedRevenue += Number(o.total || 0);
      if (isVerifiedPaidOrder(o)) {
        verifiedPaidRevenue += Number(o.total || 0);
      }
    });

    purchaseEvents.forEach((pe) => {
      const key = pe.orderNumber || (pe.orderId ? String(pe.orderId) : pe.id);
      if (countedOrderKeys.has(key)) return;
      // Check if that order exists in cancelled/deleted orders before counting
      const matchingErp = orders.find(
        (o) => (pe.orderId && Number(o.id) === Number(pe.orderId)) || (pe.orderNumber && o.orderNumber === pe.orderNumber)
      );
      if (matchingErp && (matchingErp.deletedAt || EXCLUDED_ORDER_STATUSES.has(matchingErp.status))) {
        return;
      }
      countedOrderKeys.add(key);
      completedOrders += 1;
      trackedRevenue += Number(pe.revenue || 0);
      if (matchingErp && isVerifiedPaidOrder(matchingErp)) {
        verifiedPaidRevenue += Number(matchingErp.total || pe.revenue || 0);
      }
    });

    const durations = lpEvents.map((e) => e.durationSeconds || 0).filter((d) => d > 0);
    const avgTimeSeconds = durations.length > 0 ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length) : 0;
    const denominator = uniqueVisitors > 0 ? uniqueVisitors : views;
    const conversionRatePct = denominator > 0 ? Number(((completedOrders / denominator) * 100).toFixed(2)) : 0;

    return {
      landing: lp,
      views,
      uniqueVisitors,
      productClicks,
      addToCart,
      checkoutStarted,
      completedOrders,
      conversionRatePct,
      trackedRevenue,
      verifiedPaidRevenue,
      avgTimeSeconds,
    };
  });

  const totalViews = pageRows.reduce((s, r) => s + r.views, 0);
  const uniqueVisitors = new Set(filteredEvents.filter((e) => e.eventType === 'view').map((e) => e.visitorId)).size;
  const totalProductClicks = pageRows.reduce((s, r) => s + r.productClicks, 0);
  const totalAddToCart = pageRows.reduce((s, r) => s + r.addToCart, 0);
  const totalCheckoutStarted = pageRows.reduce((s, r) => s + r.checkoutStarted, 0);
  const completedOrders = pageRows.reduce((s, r) => s + r.completedOrders, 0);
  const trackedRevenue = pageRows.reduce((s, r) => s + r.trackedRevenue, 0);
  const verifiedPaidRevenue = pageRows.reduce((s, r) => s + r.verifiedPaidRevenue, 0);
  const denom = uniqueVisitors > 0 ? uniqueVisitors : totalViews;
  const overallConversionRatePct = denom > 0 ? Number(((completedOrders / denom) * 100).toFixed(2)) : 0;

  const rawStages: { stage: FunnelStageMetric['stage']; labelEn: string; labelBn: string; count: number }[] = [
    { stage: 'view', labelEn: 'Landing Page View', labelBn: 'পেজ ভিউ', count: totalViews },
    { stage: 'product_click', labelEn: 'Product Click', labelBn: 'প্রোডাক্ট ক্লিক', count: totalProductClicks },
    { stage: 'add_to_cart', labelEn: 'Add to Cart', labelBn: 'কার্টে যোগ', count: totalAddToCart },
    { stage: 'checkout_start', labelEn: 'Checkout Started', labelBn: 'চেকআউট শুরু', count: totalCheckoutStarted },
    { stage: 'purchase', labelEn: 'Purchase Completed', labelBn: 'অর্ডার সম্পন্ন', count: completedOrders },
  ];

  const funnel: FunnelStageMetric[] = rawStages.map((s, idx) => {
    const prevCount = idx === 0 ? s.count : rawStages[idx - 1].count;
    const convTop = totalViews > 0 ? Number(((s.count / totalViews) * 100).toFixed(1)) : 0;
    const convPrev = idx === 0 ? (s.count > 0 ? 100 : 0) : prevCount > 0 ? Number(((s.count / prevCount) * 100).toFixed(1)) : 0;
    const dropPrev = idx === 0 ? 0 : prevCount > 0 ? Number(Math.max(0, 100 - convPrev).toFixed(1)) : 0;
    return {
      ...s,
      conversionFromTopPct: convTop,
      conversionFromPrevPct: convPrev,
      dropOffFromPrevPct: dropPrev,
    };
  });

  // Traffic source breakdown
  const sourceOrderList = ['Direct', 'Organic Search', 'Facebook', 'Instagram', 'Google Ads', 'Campaign', 'Other'];
  const sourceMap = new Map<string, { views: number; visitors: Set<string>; orders: number; revenue: number }>();
  sourceOrderList.forEach((src) => sourceMap.set(src, { views: 0, visitors: new Set(), orders: 0, revenue: 0 }));

  filteredEvents.forEach((ev) => {
    const key = sourceOrderList.includes(ev.trafficSource) ? ev.trafficSource : 'Other';
    const bucket = sourceMap.get(key)!;
    if (ev.eventType === 'view') {
      bucket.views += 1;
      bucket.visitors.add(ev.visitorId);
    } else if (ev.eventType === 'purchase') {
      bucket.orders += 1;
      bucket.revenue += Number(ev.revenue || 0);
    }
  });

  const trafficSources = Array.from(sourceMap.entries()).map(([source, b]) => ({
    source,
    views: b.views,
    visitors: b.visitors.size,
    orders: b.orders,
    revenue: b.revenue,
  }));

  // Device analytics
  const deviceList: Array<'mobile' | 'desktop' | 'tablet'> = ['mobile', 'desktop', 'tablet'];
  const devices = deviceList.map((dev) => {
    const views = filteredEvents.filter((e) => e.device === dev && e.eventType === 'view').length;
    const ordCount = filteredEvents.filter((e) => e.device === dev && e.eventType === 'purchase').length;
    return {
      device: dev,
      views,
      sharePct: totalViews > 0 ? Number(((views / totalViews) * 100).toFixed(1)) : 0,
      orders: ordCount,
    };
  });

  // Product performance derived from real clicks, add_to_cart, and non-cancelled landing orders
  const prodStats = new Map<
    number,
    { productId: number; name: string; sku?: string; views: number; clicks: number; addToCart: number; purchases: number; revenue: number }
  >();
  const ensureProd = (pid: number, fallbackName?: string) => {
    if (!prodStats.has(pid)) {
      const p = products.find((x) => Number(x.id) === Number(pid));
      prodStats.set(pid, {
        productId: pid,
        name: p?.name || fallbackName || `Product #${pid}`,
        sku: p?.sku,
        views: 0,
        clicks: 0,
        addToCart: 0,
        purchases: 0,
        revenue: 0,
      });
    }
    return prodStats.get(pid)!;
  };

  filteredEvents.forEach((ev) => {
    if (!ev.productId) return;
    const entry = ensureProd(ev.productId, ev.productName);
    if (ev.eventType === 'product_click') entry.clicks += 1;
    if (ev.eventType === 'add_to_cart') entry.addToCart += 1;
  });

  filteredOrders.forEach((o) => {
    const matched = targetLandings.some((lp) => orderMatchesLanding(o, lp));
    if (!matched) return;
    (o.items || []).forEach((it) => {
      const entry = ensureProd(Number(it.productId), it.name);
      entry.purchases += Number(it.qty || 1);
      entry.revenue += Number(it.price || 0) * Number(it.qty || 1);
    });
  });

  const productPerformance = Array.from(prodStats.values())
    .map((p) => ({
      ...p,
      conversionRatePct: p.clicks > 0 ? Number(((p.purchases / p.clicks) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.clicks - a.clicks);

  // Campaign Performance attribution
  const campaignPerformance = targetLandings
    .filter((lp) => Boolean(lp.campaignLink?.campaignName || lp.campaignLink?.utmCampaign || lp.campaign))
    .map((lp) => {
      const row = pageRows.find((r) => r.landing.id === lp.id)!;
      return {
        campaignName: lp.campaignLink?.campaignName || lp.campaignLink?.utmCampaign || lp.campaign || 'Campaign',
        campaignSource: lp.campaignLink?.utmSource || lp.campaignLink?.campaignSource || 'Direct',
        landingName: lp.name,
        landingSlug: lp.slug,
        visitors: row.uniqueVisitors,
        clicks: row.productClicks,
        orders: row.completedOrders,
        revenue: row.trackedRevenue,
        conversionRatePct: row.conversionRatePct,
      };
    });

  // A/B Testing Evaluation (requires minimum sample threshold before declaring a winner)
  const abTests: AbTestEvaluation[] = targetLandings
    .filter((lp) => lp.abTest && (lp.abTest.enabled || lp.abTest.status !== 'Draft'))
    .map((lp) => {
      const test = lp.abTest!;
      const lpEvents = filteredEvents.filter((e) => Number(e.landingPageId) === Number(lp.id));
      const visitorsA = new Set(lpEvents.filter((e) => e.eventType === 'view' && (e.variant || 'A') === 'A').map((e) => e.visitorId)).size;
      const visitorsB = new Set(lpEvents.filter((e) => e.eventType === 'view' && e.variant === 'B').map((e) => e.visitorId)).size;

      const lpOrders = filteredOrders.filter((o) => orderMatchesLanding(o, lp));
      const ordersA = lpOrders.filter((o) => (o.abVariant || 'A') === 'A');
      const ordersB = lpOrders.filter((o) => o.abVariant === 'B');

      const conversionsA = Math.max(ordersA.length, lpEvents.filter((e) => e.eventType === 'purchase' && (e.variant || 'A') === 'A').length);
      const conversionsB = Math.max(ordersB.length, lpEvents.filter((e) => e.eventType === 'purchase' && e.variant === 'B').length);

      const revenueA = ordersA.reduce((s, o) => s + Number(o.total || 0), 0);
      const revenueB = ordersB.reduce((s, o) => s + Number(o.total || 0), 0);

      const rateA = visitorsA > 0 ? Number(((conversionsA / visitorsA) * 100).toFixed(2)) : 0;
      const rateB = visitorsB > 0 ? Number(((conversionsB / visitorsB) * 100).toFixed(2)) : 0;

      const minViews = test.minimumViewsThreshold ?? 20;
      const minConvs = test.minimumConversionsThreshold ?? 5;
      const hasSufficientData = visitorsA + visitorsB >= minViews && conversionsA + conversionsB >= minConvs;
      const recommendedWinner: 'A' | 'B' | null = hasSufficientData
        ? rateB > rateA
          ? 'B'
          : rateA > rateB
          ? 'A'
          : null
        : null;

      return {
        landing: lp,
        testId: test.id,
        status: test.status,
        visitorsA,
        visitorsB,
        conversionsA,
        conversionsB,
        revenueA,
        revenueB,
        rateA,
        rateB,
        hasSufficientData,
        recommendedWinner,
        minViewsRequired: minViews,
        minConversionsRequired: minConvs,
      };
    });

  return {
    totalLandingPages: targetLandings.length,
    publishedCount: targetLandings.filter((l) => l.status === 'Published' || l.status === 'Active').length,
    totalViews,
    uniqueVisitors,
    totalProductClicks,
    totalAddToCart,
    totalCheckoutStarted,
    completedOrders,
    trackedRevenue,
    verifiedPaidRevenue,
    overallConversionRatePct,
    pageRows,
    funnel,
    trafficSources,
    devices,
    productPerformance,
    campaignPerformance,
    abTests,
  };
}

export function exportLandingAnalyticsCsv(snapshot: LandingAnalyticsSnapshot): void {
  const headers = [
    'Page Name',
    'Slug',
    'Status',
    'Views',
    'Unique Visitors',
    'Product Clicks',
    'Add to Cart',
    'Checkout Started',
    'Completed Orders',
    'Conversion Rate (%)',
    'Tracked Revenue (BDT)',
    'Verified Paid Revenue (BDT)',
    'Avg Time (s)',
  ];
  const rows = snapshot.pageRows.map((r) => [
    `"${r.landing.name.replace(/"/g, '""')}"`,
    `/${r.landing.slug}`,
    r.landing.status,
    r.views,
    r.uniqueVisitors,
    r.productClicks,
    r.addToCart,
    r.checkoutStarted,
    r.completedOrders,
    r.conversionRatePct,
    r.trackedRevenue,
    r.verifiedPaidRevenue,
    r.avgTimeSeconds,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `alvina_landing_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportLandingAnalyticsExcel(snapshot: LandingAnalyticsSnapshot): void {
  const wb = XLSX.utils.book_new();
  const pageSheet = XLSX.utils.json_to_sheet(
    snapshot.pageRows.map((r) => ({
      'Page ID': r.landing.id,
      'Page Name': r.landing.name,
      Slug: `/${r.landing.slug}`,
      Status: r.landing.status,
      Views: r.views,
      'Unique Visitors': r.uniqueVisitors,
      'Product Clicks': r.productClicks,
      'Add to Cart': r.addToCart,
      'Checkout Started': r.checkoutStarted,
      'Completed Orders': r.completedOrders,
      'Conversion Rate (%)': r.conversionRatePct,
      'Tracked Revenue (BDT)': r.trackedRevenue,
      'Verified Paid Revenue (BDT)': r.verifiedPaidRevenue,
      'Avg Time (sec)': r.avgTimeSeconds,
    }))
  );
  const funnelSheet = XLSX.utils.json_to_sheet(
    snapshot.funnel.map((f) => ({
      Stage: f.labelEn,
      Count: f.count,
      'Conversion from Views (%)': f.conversionFromTopPct,
      'Step Conversion (%)': f.conversionFromPrevPct,
      'Drop-off (%)': f.dropOffFromPrevPct,
    }))
  );
  XLSX.utils.book_append_sheet(wb, pageSheet, 'Page Performance');
  XLSX.utils.book_append_sheet(wb, funnelSheet, 'Conversion Funnel');
  XLSX.writeFile(wb, `alvina_landing_analytics_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function printLandingAnalyticsPdf(snapshot: LandingAnalyticsSnapshot, dateLabel: string): void {
  const rowsHtml = snapshot.pageRows
    .map(
      (r) => `
      <tr>
        <td>${r.landing.name}</td>
        <td>/${r.landing.slug}</td>
        <td>${r.landing.status}</td>
        <td style="text-align:right">${r.views}</td>
        <td style="text-align:right">${r.uniqueVisitors}</td>
        <td style="text-align:right">${r.completedOrders}</td>
        <td style="text-align:right">${r.conversionRatePct}%</td>
        <td style="text-align:right">৳${r.trackedRevenue.toLocaleString()}</td>
        <td style="text-align:right">৳${r.verifiedPaidRevenue.toLocaleString()}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
  <html><head><title>ALVINA Landing Page Analytics Report</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;padding:28px;color:#111827}
    h1{font-size:20px;margin:0 0 4px}
    p{font-size:12px;color:#6B7280;margin:0 0 18px}
    .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px}
    .card{border:1px solid #E5E7EB;border-radius:8px;padding:10px}
    .label{font-size:10px;text-transform:uppercase;color:#6B7280}
    .val{font-size:18px;font-weight:700;margin-top:4px}
    table{width:100%;border-collapse:collapse;font-size:11px}
    th,td{border:1px solid #E5E7EB;padding:7px 8px;text-align:left}
    th{background:#F9FAFB}
  </style></head><body>
    <h1>ALVINA — Landing Page Analytics Report</h1>
    <p>Range: ${dateLabel} • Generated: ${new Date().toLocaleString()} • Excludes Cancelled Orders</p>
    <div class="grid">
      <div class="card"><div class="label">Total Views</div><div class="val">${snapshot.totalViews}</div></div>
      <div class="card"><div class="label">Completed Orders</div><div class="val">${snapshot.completedOrders}</div></div>
      <div class="card"><div class="label">Tracked Revenue</div><div class="val">৳${snapshot.trackedRevenue.toLocaleString()}</div></div>
      <div class="card"><div class="label">Verified Paid Revenue</div><div class="val">৳${snapshot.verifiedPaidRevenue.toLocaleString()}</div></div>
    </div>
    <table>
      <thead><tr><th>Page Name</th><th>Slug</th><th>Status</th><th>Views</th><th>Visitors</th><th>Orders</th><th>CVR</th><th>Tracked Rev</th><th>Verified Paid</th></tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="9">No landing pages in selected filter.</td></tr>'}</tbody>
    </table>
    <script>window.onload=function(){window.print();}</script>
  </body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(() => {
      try {
        document.body.removeChild(iframe);
      } catch {}
    }, 30000);
  }
}
