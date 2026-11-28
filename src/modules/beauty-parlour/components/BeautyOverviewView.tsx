import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceCategory,
  BeautySpecialist,
  CustomerReview,
} from '../../../types';
import {
  BeautyDateRangePreset,
  beautyPaymentBadgeClass,
  beautyStatusBadgeClass,
  computeBeautyOverviewAnalytics,
  filterBookingsByRange,
} from '../utils/beautyMetrics';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  Percent,
  Sparkles,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';

export interface BeautyDeepFilter {
  bookingTab?: string;
  serviceTab?: string;
  packageTab?: string;
  reviewTab?: string;
  selectedBookingId?: string;
  branchId?: string;
  staffId?: string;
  date?: string;
}

interface BeautyOverviewViewProps {
  bookings: BeautyBooking[];
  services: BeautyService[];
  categories: BeautyServiceCategory[];
  packages: BeautyPackage[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  reviews: CustomerReview[];
  lang: 'en' | 'bn';
  onNavigateBeauty: (pageId: string, filter?: BeautyDeepFilter) => void;
}

export const BeautyOverviewView: React.FC<BeautyOverviewViewProps> = ({
  bookings,
  services,
  categories,
  packages,
  branches,
  specialists,
  reviews,
  lang,
  onNavigateBeauty,
}) => {
  const isBn = lang === 'bn';
  const [datePreset, setDatePreset] = useState<BeautyDateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [chartTab, setChartTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const filteredBookings = useMemo(
    () => filterBookingsByRange(bookings, datePreset, customStart, customEnd),
    [bookings, datePreset, customStart, customEnd]
  );

  const analytics = useMemo(
    () =>
      computeBeautyOverviewAnalytics({
        allBookings: bookings,
        filteredBookings,
        services,
        categories,
        packages,
        branches,
        specialists,
        reviews,
      }),
    [bookings, filteredBookings, services, categories, packages, branches, specialists, reviews]
  );

  const kpiCards: {
    id: string;
    label: string;
    value: string;
    sub?: string;
    icon: React.ComponentType<{ className?: string }>;
    tone?: string;
    pageId: string;
    filter?: BeautyDeepFilter;
  }[] = [
    {
      id: 'total_bookings',
      label: isBn ? 'মোট বুকিং' : 'Total Bookings',
      value: String(analytics.totalBookings),
      icon: Calendar,
      tone: 'text-[var(--admin-text)]',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'all' },
    },
    {
      id: 'todays_bookings',
      label: isBn ? 'আজকের বুকিং' : "Today's Bookings",
      value: String(analytics.todaysBookings),
      icon: CalendarClock,
      tone: 'text-[#EC4899]',
      pageId: 'beauty_calendar',
    },
    {
      id: 'upcoming',
      label: isBn ? 'আসন্ন বুকিং' : 'Upcoming Bookings',
      value: String(analytics.upcomingBookings),
      icon: Clock,
      tone: 'text-sky-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Confirmed' },
    },
    {
      id: 'pending',
      label: isBn ? 'নতুন/পেন্ডিং অনুরোধ' : 'Pending Requests',
      value: String(analytics.pendingRequests),
      icon: Sparkles,
      tone: 'text-amber-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Requested' },
    },
    {
      id: 'confirmed',
      label: isBn ? 'কনফার্মড বুকিং' : 'Confirmed Bookings',
      value: String(analytics.confirmedBookings),
      icon: CalendarCheck,
      tone: 'text-indigo-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Confirmed' },
    },
    {
      id: 'completed',
      label: isBn ? 'সম্পন্ন বুকিং' : 'Completed Bookings',
      value: String(analytics.completedBookings),
      icon: CheckCircle2,
      tone: 'text-emerald-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Completed' },
    },
    {
      id: 'cancelled',
      label: isBn ? 'বাতিল বুকিং' : 'Cancelled Bookings',
      value: String(analytics.cancelledBookings),
      sub: `${analytics.cancellationRate}% ${isBn ? 'হার' : 'rate'}`,
      icon: XCircle,
      tone: 'text-rose-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Cancelled' },
    },
    {
      id: 'no_show',
      label: isBn ? 'নো শো' : 'No Show',
      value: String(analytics.noShowBookings),
      sub: `${analytics.noShowRate}% ${isBn ? 'হার' : 'rate'}`,
      icon: Users,
      tone: 'text-slate-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'No Show' },
    },
    {
      id: 'revenue',
      label: isBn ? 'মোট বিউটি আয়' : 'Total Beauty Revenue',
      value: `৳${analytics.totalRevenue.toLocaleString()}`,
      icon: Wallet,
      tone: 'text-emerald-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Paid' },
    },
    {
      id: 'advance',
      label: isBn ? 'পরিশোধিত / অ্যাডভান্স' : 'Advance Payments',
      value: `৳${analytics.advancePayments.toLocaleString()}`,
      icon: CreditCard,
      tone: 'text-sky-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Partially Paid' },
    },
    {
      id: 'outstanding',
      label: isBn ? 'বকেয়া পেমেন্ট' : 'Outstanding Payments',
      value: `৳${analytics.outstandingPayments.toLocaleString()}`,
      icon: Wallet,
      tone: 'text-amber-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'Pending Payment' },
    },
    {
      id: 'customers',
      label: isBn ? 'মোট কাস্টমার' : 'Total Customers',
      value: String(analytics.totalCustomers),
      icon: Users,
      tone: 'text-[var(--admin-text)]',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'all' },
    },
    {
      id: 'returning',
      label: isBn ? 'রিটার্নিং কাস্টমার' : 'Returning Beauty Customers',
      value: String(analytics.returningCustomers),
      sub: `${analytics.retentionRate}% ${isBn ? 'রিটেনশন' : 'retention'}`,
      icon: UserCheck,
      tone: 'text-violet-500',
      pageId: 'beauty_bookings',
      filter: { bookingTab: 'all' },
    },
    {
      id: 'total_services',
      label: isBn ? 'মোট সার্ভিস' : 'Total Services',
      value: String(analytics.totalServices),
      icon: Sparkles,
      tone: 'text-[#831843]',
      pageId: 'beauty_services',
      filter: { serviceTab: 'All' },
    },
    {
      id: 'active_services',
      label: isBn ? 'সক্রিয় সার্ভিস' : 'Active Services',
      value: String(analytics.activeServices),
      icon: CheckCircle2,
      tone: 'text-emerald-500',
      pageId: 'beauty_services',
      filter: { serviceTab: 'Active' },
    },
    {
      id: 'packages',
      label: isBn ? 'সক্রিয় প্যাকেজ' : 'Total Packages',
      value: String(analytics.totalPackages),
      icon: Layers,
      tone: 'text-indigo-500',
      pageId: 'beauty_packages',
      filter: { packageTab: 'Active' },
    },
    {
      id: 'avg_rating',
      label: isBn ? 'গড় রেটিং' : 'Average Rating',
      value: `${analytics.avgRating} ★`,
      icon: Star,
      tone: 'text-amber-500',
      pageId: 'beauty_reviews',
      filter: { reviewTab: 'Approved' },
    },
  ];

  const activeChartSeries =
    chartTab === 'daily'
      ? analytics.dailyBreakdown
      : chartTab === 'weekly'
      ? analytics.weeklyBreakdown
      : analytics.monthlyBreakdown;

  const maxChartCount = Math.max(1, ...activeChartSeries.map((i) => i.count));
  const recentBookings = useMemo(
    () =>
      [...filteredBookings]
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 8),
    [filteredBookings]
  );

  return (
    <div className="space-y-5">
      {/* Header & Date Filter Bar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] flex items-center justify-center text-[#831843]">
              <Sparkles className="w-4 h-4 text-[#EC4899]" />
            </span>
            <h2 className="text-xl font-bold text-[var(--admin-text)]">
              {isBn ? 'বিউটি পার্লার ওভারভিউ' : 'Beauty Parlour Overview'}
            </h2>
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4]">
              {isBn ? 'ইন-পার্লার সেবা' : 'In-Parlour Only'}
            </span>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'অ্যাপয়েন্টমেন্ট, সার্ভিস আয়, শাখা ও স্পেশালিস্ট পারফরম্যান্স (ড্রেস/স্কিনকেয়ার সেলস থেকে সম্পূর্ণ পৃথক)'
              : 'Live appointments, salon service revenue, branch load, and specialist KPIs (strictly separated from product orders)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            {(
              [
                { id: 'today', en: 'Today', bn: 'আজ' },
                { id: 'yesterday', en: 'Yesterday', bn: 'গতকাল' },
                { id: '7d', en: 'Last 7 Days', bn: '৭ দিন' },
                { id: '30d', en: 'Last 30 Days', bn: '৩০ দিন' },
                { id: 'this_month', en: 'This Month', bn: 'চলতি মাস' },
                { id: 'last_month', en: 'Last Month', bn: 'গত মাস' },
                { id: 'all', en: 'All Time', bn: 'সব সময়' },
                { id: 'custom', en: 'Custom', bn: 'কাস্টম' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDatePreset(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                  datePreset === opt.id
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? opt.bn : opt.en}
              </button>
            ))}
          </div>
          {datePreset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              />
              <span className="text-xs text-[var(--admin-text-muted)]">→</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* 17 Clickable Analytics KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateBeauty(card.pageId, card.filter)}
              className="group text-left p-3.5 rounded-2xl bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#F9A8D4] transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--admin-text-muted)] leading-tight">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.tone || 'text-[var(--admin-text-muted)]'}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className={`text-xl font-black font-mono tabular-nums ${card.tone || 'text-[var(--admin-text)]'}`}>
                  {card.value}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#EC4899] transition-opacity shrink-0" />
              </div>
              {card.sub && (
                <div className="text-[10px] text-[var(--admin-text-muted)] mt-1">{card.sub}</div>
              )}
            </button>
          );
        })}
      </div>

      {/* Booking Volume & Growth + Operational Health Rates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#EC4899]" />
                <span>{isBn ? 'বুকিং ও সার্ভিস আয়ের প্রবণতা' : 'Booking Volume & Service Revenue'}</span>
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                {isBn ? 'গত ৭ দিন বনাম পূর্ববর্তী ৭ দিন প্রবৃদ্ধি:' : '7-Day Booking Growth:'}{' '}
                <strong className={analytics.bookingGrowthPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                  {analytics.bookingGrowthPct >= 0 ? '+' : ''}
                  {analytics.bookingGrowthPct}%
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
              {(
                [
                  { id: 'daily', en: 'Daily', bn: 'দৈনিক' },
                  { id: 'weekly', en: 'Weekly', bn: 'সাপ্তাহিক' },
                  { id: 'monthly', en: 'Monthly', bn: 'মাসিক' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChartTab(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    chartTab === t.id
                      ? 'bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4] font-bold'
                      : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {isBn ? t.bn : t.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {activeChartSeries.map((pt) => {
              const pct = Math.max(4, Math.round((pt.count / maxChartCount) * 100));
              return (
                <div key={pt.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <div className="col-span-3 sm:col-span-2 text-[var(--admin-text-muted)] font-mono text-[11px] truncate">
                    {pt.label}
                  </div>
                  <div className="col-span-5 sm:col-span-7 h-5 bg-[var(--admin-surface-alt)] rounded-lg overflow-hidden border border-[var(--admin-border)]">
                    <div
                      className="h-full bg-gradient-to-r from-[#EC4899] to-[#831843] rounded-lg transition-all"
                      style={{ width: `${pt.count === 0 ? 0 : pct}%` }}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3 text-right font-mono text-[11px] text-[var(--admin-text)] font-semibold">
                    {pt.count} · ৳{pt.revenue.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rates, Retention & Rating Distribution */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Percent className="w-4 h-4 text-[#EC4899]" />
            <span>{isBn ? 'অপারেশনাল ও রেটিং সূচক' : 'Retention, Rates & Ratings'}</span>
          </h3>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">
                {isBn ? 'বাতিল হার' : 'Cancel Rate'}
              </div>
              <div className="text-base font-black font-mono text-rose-500 mt-0.5">
                {analytics.cancellationRate}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">
                {isBn ? 'নো-শো হার' : 'No-Show'}
              </div>
              <div className="text-base font-black font-mono text-amber-500 mt-0.5">
                {analytics.noShowRate}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">
                {isBn ? 'রিটেনশন' : 'Retention'}
              </div>
              <div className="text-base font-black font-mono text-emerald-500 mt-0.5">
                {analytics.retentionRate}%
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--admin-text)]">
              <span>{isBn ? 'সার্ভিস রিভিউ রেটিং' : 'Review Ratings'}</span>
              <span className="font-mono text-amber-500">{analytics.avgRating} / 5.0</span>
            </div>
            {analytics.ratingBreakdown.map((rb) => (
              <div key={rb.stars} className="flex items-center gap-2 text-[11px]">
                <span className="w-8 font-mono text-[var(--admin-text-muted)]">{rb.stars}★</span>
                <div className="flex-1 h-2 bg-[var(--admin-surface-alt)] rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${rb.pct}%` }} />
                </div>
                <span className="w-8 text-right font-mono text-[var(--admin-text-muted)]">{rb.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Breakdown Grid: Revenue by Service, Category, Branch & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Popular & Top Revenue Services */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'জনপ্রিয় ও সর্বোচ্চ আয়ের সার্ভিস' : 'Popular & Revenue by Service'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateBeauty('beauty_services')}
              className="text-xs font-semibold text-[#EC4899] hover:underline cursor-pointer"
            >
              {isBn ? 'সব সার্ভিস →' : 'View Services →'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="py-2 pr-2">{isBn ? 'সার্ভিস' : 'Service'}</th>
                  <th className="py-2 px-2 text-right">{isBn ? 'লাইভ বুকিং' : 'Period Bookings'}</th>
                  <th className="py-2 pl-2 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {analytics.revenueByService.slice(0, 6).map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-2 font-medium text-[var(--admin-text)]">{row.name}</td>
                    <td className="py-2 px-2 text-right font-mono text-[var(--admin-text-muted)]">{row.bookings}</td>
                    <td className="py-2 pl-2 text-right font-mono font-bold text-emerald-500">
                      ৳{row.revenue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Revenue by Category */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ক্যাটাগরি ভিত্তিক আয়' : 'Revenue by Category'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateBeauty('beauty_categories')}
              className="text-xs font-semibold text-[#EC4899] hover:underline cursor-pointer"
            >
              {isBn ? 'ক্যাটাগরি →' : 'Manage Categories →'}
            </button>
          </div>
          <div className="space-y-2.5">
            {analytics.revenueByCategory.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
              >
                <div>
                  <div className="font-semibold text-[var(--admin-text)]">{cat.name}</div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">
                    {cat.bookings} {isBn ? 'টি বুকিং' : 'bookings'}
                  </div>
                </div>
                <div className="font-mono font-bold text-[var(--admin-text)]">
                  ৳{cat.revenue.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue by Branch */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#EC4899]" />
              <span>{isBn ? 'শাখা ভিত্তিক আয় ও বুকিং' : 'Revenue by Branch'}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateBeauty('beauty_branches')}
              className="text-xs font-semibold text-[#EC4899] hover:underline cursor-pointer"
            >
              {isBn ? 'শাখা সমূহ →' : 'Branches →'}
            </button>
          </div>
          <div className="space-y-2">
            {analytics.revenueByBranch.map((br) => (
              <button
                key={br.id}
                type="button"
                onClick={() => onNavigateBeauty('beauty_bookings', { branchId: br.id })}
                className="w-full text-left flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#F9A8D4] border border-[var(--admin-border)] text-xs cursor-pointer transition-colors"
              >
                <div>
                  <div className="font-bold text-[var(--admin-text)]">{br.name}</div>
                  <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                    {br.bookings} {isBn ? 'মোট বুকিং' : 'bookings'} · {br.completed} {isBn ? 'সম্পন্ন' : 'completed'}
                  </div>
                </div>
                <div className="font-mono font-black text-emerald-500">৳{br.revenue.toLocaleString()}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Staff Performance */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'স্টাফ / স্পেশালিস্ট পারফরম্যান্স' : 'Staff Performance'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateBeauty('beauty_staff')}
              className="text-xs font-semibold text-[#EC4899] hover:underline cursor-pointer"
            >
              {isBn ? 'সব স্টাফ →' : 'Manage Staff →'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="py-2 pr-2">{isBn ? 'বিশেষজ্ঞ' : 'Specialist'}</th>
                  <th className="py-2 px-2 text-right">{isBn ? 'বুকিং' : 'Bookings'}</th>
                  <th className="py-2 px-2 text-right">{isBn ? 'সম্পন্ন' : 'Done'}</th>
                  <th className="py-2 px-2 text-right">{isBn ? 'রেটিং' : 'Rating'}</th>
                  <th className="py-2 pl-2 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {analytics.staffPerformance.map((sp) => (
                  <tr
                    key={sp.id}
                    onClick={() => onNavigateBeauty('beauty_bookings', { staffId: sp.id })}
                    className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                  >
                    <td className="py-2 pr-2 font-semibold text-[var(--admin-text)]">{sp.name}</td>
                    <td className="py-2 px-2 text-right font-mono">{sp.bookings}</td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-500">{sp.completed}</td>
                    <td className="py-2 px-2 text-right font-mono text-amber-500">{sp.rating}★</td>
                    <td className="py-2 pl-2 text-right font-mono font-bold text-[var(--admin-text)]">
                      ৳{sp.revenue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সাম্প্রতিক বুকিংসমূহ' : 'Recent Bookings'}
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'বিস্তারিত দেখতে যেকোনো সারিতে ক্লিক করুন' : 'Click any booking row to inspect details or take action'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateBeauty('beauty_bookings', { bookingTab: 'all' })}
            className="px-3 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-xs font-bold cursor-pointer"
          >
            {isBn ? 'সব বুকিং দেখুন' : 'All Bookings'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">{isBn ? 'বুকিং আইডি' : 'Booking ID'}</th>
                <th className="p-3">{isBn ? 'কাস্টমার' : 'Customer'}</th>
                <th className="p-3">{isBn ? 'সার্ভিস' : 'Services'}</th>
                <th className="p-3">{isBn ? 'তারিখ' : 'Date'}</th>
                <th className="p-3">{isBn ? 'সময়' : 'Time'}</th>
                <th className="p-3">{isBn ? 'শাখা' : 'Branch'}</th>
                <th className="p-3">{isBn ? 'স্টাফ' : 'Staff'}</th>
                <th className="p-3">{isBn ? 'বুকিং স্ট্যাটাস' : 'Booking Status'}</th>
                <th className="p-3">{isBn ? 'পেমেন্ট স্ট্যাটাস' : 'Payment Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {recentBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'নির্বাচিত সময়সীমায় কোনো বুকিং নেই' : 'No bookings in selected range'}
                  </td>
                </tr>
              ) : (
                recentBookings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => onNavigateBeauty('beauty_bookings', { selectedBookingId: b.id })}
                    className="hover:bg-[var(--admin-surface-alt)] cursor-pointer transition-colors"
                  >
                    <td className="p-3 font-mono font-bold text-[#831843]">{b.bookingNumber}</td>
                    <td className="p-3">
                      <div className="font-semibold text-[var(--admin-text)]">{b.customerName}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">{b.customerPhone}</div>
                    </td>
                    <td className="p-3 max-w-[200px] truncate text-[var(--admin-soft-text)]">
                      {b.packageNameEn || (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ')}
                    </td>
                    <td className="p-3 font-mono">{b.date}</td>
                    <td className="p-3 font-mono">
                      {b.startTime}–{b.endTime}
                    </td>
                    <td className="p-3 text-[var(--admin-soft-text)]">{b.branchNameEn}</td>
                    <td className="p-3 text-[var(--admin-soft-text)]">
                      {b.assignedStaffNameEn || (isBn ? 'স্বয়ংক্রিয়' : 'Auto')}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyPaymentBadgeClass(
                          b.paymentStatus
                        )}`}
                      >
                        {b.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
