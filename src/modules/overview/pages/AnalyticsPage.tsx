/**
 * ALVINA ERP - BUSINESS ANALYTICS PAGE
 * Live metrics for Sales, Daily Trend, Category Share, and Courier Ratio computed from real orders & products.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  BarChart3,
  Truck,
  ArrowUpRight,
  DollarSign,
  Package,
} from 'lucide-react';
import { Order, Product } from '../../../types';
import { normalizeOrderStatus } from '../../../services/workflow';

interface AnalyticsPageProps {
  orders: Order[];
  products: Product[];
  lang?: 'en' | 'bn';
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ orders, products, lang = 'en' }) => {
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days' | 'thisMonth' | 'all'>('30days');
  const [activeTab, setActiveTab] = useState<'sales' | 'products' | 'courier'>('sales');
  const [barsReady, setBarsReady] = useState(false);

  const isBn = lang === 'bn';

  useEffect(() => {
    setBarsReady(false);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setBarsReady(true);
      return;
    }
    const raf = requestAnimationFrame(() => {
      setBarsReady(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab, dateRange]);

  // Filter orders by date range (excluding soft-deleted orders)
  const activeOrders = useMemo(() => {
    const base = orders.filter((o) => !o.deletedAt);
    if (dateRange === 'all') return base;
    const now = new Date();
    let cutoffMs = 0;
    if (dateRange === 'today') {
      cutoffMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    } else if (dateRange === '7days') {
      cutoffMs = Date.now() - 7 * 86400 * 1000;
    } else if (dateRange === '30days') {
      cutoffMs = Date.now() - 30 * 86400 * 1000;
    } else if (dateRange === 'thisMonth') {
      cutoffMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    }
    return base.filter((o) => {
      const ts = Date.parse(o.date);
      return Number.isNaN(ts) ? true : ts >= cutoffMs;
    });
  }, [orders, dateRange]);

  const validOrders = activeOrders.filter((o) => normalizeOrderStatus(o.status) !== 'Cancelled');
  const totalSales = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const deliveredOrders = activeOrders.filter((o) => normalizeOrderStatus(o.status) === 'Delivered');
  const totalOrdersCount = activeOrders.length;
  const deliverySuccessRate = totalOrdersCount > 0 ? Math.round((deliveredOrders.length / totalOrdersCount) * 100) : 0;
  const averageOrderValue = validOrders.length > 0 ? Math.round(totalSales / validOrders.length) : 0;

  // Real 7-day slim bar trend from orders
  const raw7Days = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const dateKey = d.toISOString().slice(0, 10);
    const dayOrders = activeOrders.filter(
      (o) => (o.date || '').slice(0, 10) === dateKey && normalizeOrderStatus(o.status) !== 'Cancelled'
    );
    const rev = dayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    return {
      dayBn: d.toLocaleDateString('bn-BD', { weekday: 'short' }),
      dayEn: d.toLocaleDateString('en-US', { weekday: 'short' }),
      val: rev,
      count: dayOrders.length,
    };
  });
  const maxDayVal = Math.max(...raw7Days.map((b) => b.val), 1000);
  const weeklyBars = raw7Days.map((b) => ({
    ...b,
    pct: b.val > 0 ? Math.max(14, Math.round((b.val / maxDayVal) * 100)) : 8,
  }));

  // Live Category Share derived from real orders + products
  const categoryBreakdown = useMemo(() => {
    const catMap = new Map<string, number>();
    const productCatById = new Map<number, string>();
    products.forEach((p) => productCatById.set(Number(p.id), p.category || 'Boutique'));

    validOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const cat = productCatById.get(Number(it.productId)) || 'Boutique Dress';
        catMap.set(cat, (catMap.get(cat) || 0) + Number(it.qty || 1));
      });
    });

    // If zero order items yet, fallback cleanly to product catalog category counts
    if (catMap.size === 0) {
      products.forEach((p) => {
        const cat = p.category || 'Boutique Dress';
        catMap.set(cat, (catMap.get(cat) || 0) + 1);
      });
    }

    const total = Array.from(catMap.values()).reduce((s, n) => s + n, 0) || 1;
    const colors = ['bg-[#0F2342]', 'bg-[#0B0F17]', 'bg-[#16A34A]', 'bg-[#2563EB]', 'bg-[#D97706]', 'bg-[#173461]'];
    return Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count], idx) => ({
        name,
        count,
        percent: Math.round((count / total) * 100),
        color: colors[idx % colors.length],
      }));
  }, [validOrders, products]);

  // Live Courier Ratio derived from real orders
  const courierBreakdown = useMemo(() => {
    const map = new Map<string, { delivered: number; returned: number; total: number }>();
    activeOrders.forEach((o) => {
      const name = o.courierService || (isBn ? 'পার্সোনাল / অনির্ধারিত' : 'Direct / Unassigned');
      const cur = map.get(name) || { delivered: 0, returned: 0, total: 0 };
      cur.total += 1;
      const st = normalizeOrderStatus(o.status);
      if (st === 'Delivered') cur.delivered += 1;
      if (st === 'Returned' || st === 'Cancelled' || st === 'Lost') cur.returned += 1;
      map.set(name, cur);
    });
    return Array.from(map.entries())
      .map(([name, st]) => ({
        name,
        delivered: st.delivered,
        returned: st.returned,
        rate: st.total > 0 ? `${((st.delivered / st.total) * 100).toFixed(1)}%` : '0.0%',
      }))
      .sort((a, b) => b.delivered - a.delivered);
  }, [activeOrders, isBn]);

  return (
    <div className="space-y-6">
      {/* Top Title & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0F2342]" />
            <span>{isBn ? 'বিজনেস পারফরম্যান্স ও গ্রোথ অ্যানালিটিক্স' : 'Business Analytics & Growth'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'বিক্রয়, ক্যাটালগ ভেলোসিটি, কুরিয়ার ডেলিভারি রেট ও কাস্টমার গ্রোথ ট্র্যাক করুন'
              : 'Real-time sales velocity, fulfillment metrics, and category trends'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1.5 rounded-xl border border-[var(--admin-border)]">
          {[
            { id: 'today', labelEn: 'Today', labelBn: 'আজ' },
            { id: '7days', labelEn: 'Last 7 Days', labelBn: 'গত ৭ দিন' },
            { id: '30days', labelEn: 'Last 30 Days', labelBn: 'গত ৩০ দিন' },
            { id: 'thisMonth', labelEn: 'This Month', labelBn: 'চলতি মাস' },
            { id: 'all', labelEn: 'All Time', labelBn: 'সব' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDateRange(tab.id as any)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                dateRange === tab.id
                  ? 'bg-[#0F2342] text-white keep-white font-bold shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
              }`}
            >
              {isBn ? tab.labelBn : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-info-bg)] border border-[var(--admin-info-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'গ্রস অর্ডার সেলস' : 'Gross Sales Volume'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#0F2342] flex items-center justify-center text-white keep-white">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--admin-text)] mt-2 font-mono tabular-nums">
            ৳{totalSales.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-xs text-[var(--admin-success-text)] mt-2 font-semibold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>
              {validOrders.length} {isBn ? 'টি সক্রিয় অর্ডার' : 'active orders'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-success-bg)] border border-[var(--admin-success-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-success-text)]">
              {isBn ? 'গড় অর্ডার মূল্য' : 'Average Order Value'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#16A34A] flex items-center justify-center text-white keep-white">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--admin-text)] mt-2 font-mono tabular-nums">
            ৳{averageOrderValue.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-xs text-[var(--admin-success-text)] mt-2 font-semibold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{isBn ? 'গড় ইনভয়েস' : 'Per valid invoice'}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-warning-bg)] border border-[var(--admin-warning-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-warning-text)]">
              {isBn ? 'সফল ডেলিভারি রেট' : 'Fulfillment Success Rate'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#D97706] flex items-center justify-center text-white keep-white">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--admin-text)] mt-2 font-mono tabular-nums">{deliverySuccessRate}%</div>
          <div className="flex items-center gap-1 text-xs text-[var(--admin-warning-text)] mt-2 font-semibold">
            <span>
              {isBn
                ? `${deliveredOrders.length} টি পার্সেল সম্পন্ন`
                : `${deliveredOrders.length} parcels completed`}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-info-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'সক্রিয় ক্যাটালগ পণ্য' : 'Active Catalog SKU'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#0B0F17] flex items-center justify-center text-white keep-white">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--admin-text)] mt-2 font-mono tabular-nums">{products.length}</div>
          <div className="flex items-center gap-1 text-xs text-[var(--admin-text-muted)] mt-2 font-medium">
            <span>
              {isBn
                ? `${products.reduce((acc, p) => acc + (p.stock || 0), 0)} টি মোট স্টক`
                : `${products.reduce((acc, p) => acc + (p.stock || 0), 0)} total stock units`}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Charts & Breakdown Tabs */}
      <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5">
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-4 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'sales', label: isBn ? 'দৈনিক সেলস ট্রেন্ড' : 'Daily Sales Trend' },
              { id: 'products', label: isBn ? 'টপ সেলিং ক্যাটাগরি' : 'Category Share' },
              { id: 'courier', label: isBn ? 'কুরিয়ার ডেলিভারি পারফরম্যান্স' : 'Courier Ratio' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#0F2342] text-white keep-white border border-[#0F2342]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'sales' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn
                  ? 'দৈনিক অর্ডার সংখ্যা ও বিক্রয় পরিমাণ (গত ৭ দিন)'
                  : 'Daily Orders & Sales Volume (Last 7 Days)'}
              </h4>
              <span className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn ? 'গত ৭ দিনের লাইভ সেলস বিশ্লেষণ' : '7-Day Slim Bar Trend'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-3 pt-8 pb-4 items-end h-52 border-b border-[var(--admin-border)] px-2 sm:px-6">
              {weeklyBars.map((bar, i) => (
                <div key={i} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] text-[var(--admin-soft-text)] font-mono font-bold tabular-nums opacity-80 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-all">
                    ৳{bar.val >= 1000 ? `${(bar.val / 1000).toFixed(1)}k` : bar.val}
                  </span>
                  <div className="w-4 sm:w-5 h-36 flex items-end justify-center bg-[var(--admin-surface)] border border-[var(--admin-border)]/50 rounded-full p-0.5">
                    <div
                      style={{
                        height: barsReady ? `${bar.pct}%` : '4%',
                        transitionDelay: `${i * 65}ms`,
                      }}
                      className={`w-2 sm:w-2.5 rounded-full transition-all duration-700 ease-out origin-bottom ${
                        i % 3 === 0 ? 'bg-[#0F2342]' : i % 3 === 1 ? 'bg-[#2563EB]' : 'bg-[#16A34A]'
                      }`}
                    />
                  </div>
                  <span className="text-xs text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text)] font-semibold transition-colors">
                    {isBn ? bar.dayBn : bar.dayEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {categoryBreakdown.length === 0 ? (
              <div className="col-span-full py-10 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'কোনো ক্যাটাগরি ডাটা পাওয়া যায়নি' : 'No category data available'}
              </div>
            ) : (
              categoryBreakdown.map((c, i) => (
                <div key={i} className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[var(--admin-text)]">{c.name}</span>
                    <span className="text-[#2563EB] font-mono tabular-nums font-bold">{c.percent}%</span>
                  </div>
                  <div className="w-full bg-[var(--admin-surface-alt)] h-2 rounded-full mt-3 overflow-hidden">
                    <div style={{ width: `${c.percent}%` }} className={`h-full ${c.color} rounded-full transition-all duration-500`} />
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-2 font-mono tabular-nums">
                    {isBn ? `${c.count} পিস ইউনিট` : `${c.count} units`}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'courier' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {courierBreakdown.length === 0 ? (
              <div className="col-span-full py-10 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'নির্বাচিত সময়ে কোনো কুরিয়ার অর্ডার পাওয়া যায়নি' : 'No courier shipments found for this period'}
              </div>
            ) : (
              courierBreakdown.map((cr, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <h5 className="text-xs font-bold text-[var(--admin-text)]">{cr.name}</h5>
                  <div className="mt-3 flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-[var(--admin-success-text)] font-semibold">
                      {cr.delivered} {isBn ? 'ডেলিভার্ড' : 'Delivered'}
                    </span>
                    <span className="text-[var(--admin-error-text)] font-semibold">
                      {cr.returned} {isBn ? 'রিটার্ন' : 'Returned'}
                    </span>
                  </div>
                  <div className="mt-2 text-right text-xs font-bold text-[#2563EB] font-mono tabular-nums">
                    {isBn ? `সাকসেস রেট: ${cr.rate}` : `Success Rate: ${cr.rate}`}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
