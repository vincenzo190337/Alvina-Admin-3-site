import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceCategory,
  BeautySpecialist,
  CustomerReview,
} from '../../../types';
import { computeBeautyOverviewAnalytics } from '../../beauty-parlour/utils/beautyMetrics';
import {
  buildTrendBuckets,
  formatMoney,
  formatPct,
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
} from './ReportPrimitives';

interface BeautyParlourReportViewProps {
  beautyBookings: BeautyBooking[];
  beautyServices: BeautyService[];
  beautyCategories: BeautyServiceCategory[];
  beautyPackages: BeautyPackage[];
  beautyBranches: BeautyBranch[];
  beautySpecialists: BeautySpecialist[];
  customerReviews: CustomerReview[];
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const BeautyParlourReportView: React.FC<BeautyParlourReportViewProps> = ({
  beautyBookings,
  beautyServices,
  beautyCategories,
  beautyPackages,
  beautyBranches,
  beautySpecialists,
  customerReviews,
  dateRange,
  customFrom,
  customTo,
  isBn,
  onExportStateChange,
}) => {
  const [search, setSearch] = useState('');
  const [tableView, setTableView] = useState<'services' | 'customers' | 'staff' | 'bookings'>('services');

  const analytics = useMemo(() => {
    const filteredBookings = beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo));
    const summary = computeBeautyOverviewAnalytics({
      allBookings: beautyBookings,
      filteredBookings,
      services: beautyServices,
      categories: beautyCategories,
      packages: beautyPackages,
      branches: beautyBranches,
      specialists: beautySpecialists,
      reviews: customerReviews,
    });

    const pendingCount = filteredBookings.filter((b) =>
      ['Pending', 'Confirmed', 'Checked In', 'In Progress'].includes(b.status)
    ).length;
    const appointmentConversion =
      summary.totalBookings > 0 ? (summary.completedBookings / summary.totalBookings) * 100 : 0;

    // Customer-wise service history inside Beauty Parlour
    const custMap = new Map<
      string,
      { name: string; phone: string; bookings: number; completed: number; totalSpent: number; paid: number; lastVisit: string; services: string }
    >();
    filteredBookings.forEach((b) => {
      const key = b.customerPhone || b.customerName;
      const srvNames =
        b.bookingType === 'package' && b.packageNameEn
          ? b.packageNameEn
          : (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ');
      const cur = custMap.get(key) || {
        name: b.customerName,
        phone: b.customerPhone,
        bookings: 0,
        completed: 0,
        totalSpent: 0,
        paid: 0,
        lastVisit: '',
        services: srvNames,
      };
      cur.bookings += 1;
      if (b.status === 'Completed') cur.completed += 1;
      if (!['Cancelled', 'Rejected', 'No Show'].includes(b.status)) {
        cur.totalSpent += Number(b.totalAmount || 0);
        cur.paid += Number(b.paidAmount || 0);
      }
      if (b.date >= cur.lastVisit) {
        cur.lastVisit = b.date;
        if (srvNames) cur.services = srvNames;
      }
      custMap.set(key, cur);
    });
    const customerHistory = Array.from(custMap.values()).sort((a, b) => b.totalSpent - a.totalSpent);

    const trend = buildTrendBuckets({
      range: dateRange,
      orders: [],
      beautyBookings: filteredBookings,
      expenses: [],
      products: [],
      scope: 'Beauty Parlour',
    });

    return {
      filteredBookings,
      summary,
      pendingCount,
      appointmentConversion,
      customerHistory,
      trend,
    };
  }, [
    beautyBookings,
    beautyServices,
    beautyCategories,
    beautyPackages,
    beautyBranches,
    beautySpecialists,
    customerReviews,
    dateRange,
    customFrom,
    customTo,
  ]);

  const kpis: KpiCardItem[] = useMemo(
    () => [
      {
        label: isBn ? 'মোট বুকিং ও অ্যাপয়েন্টমেন্ট' : 'Total Bookings & Appointments',
        value: String(analytics.summary.totalBookings),
        sublabel: `${isBn ? 'কনভার্শন:' : 'Conversion:'} ${formatPct(analytics.appointmentConversion)}`,
      },
      {
        label: isBn ? 'সম্পন্ন / পেন্ডিং' : 'Completed / Pending',
        value: `${analytics.summary.completedBookings} / ${analytics.pendingCount}`,
        tone: 'emerald',
      },
      {
        label: isBn ? 'বাতিল / নো-শো' : 'Cancelled / No-Show',
        value: `${analytics.summary.cancelledBookings} / ${analytics.summary.noShowBookings}`,
        tone: 'rose',
      },
      {
        label: isBn ? 'মোট সার্ভিস রেভিনিউ' : 'Total Service Revenue',
        value: formatMoney(analytics.summary.totalRevenue),
        sublabel: `${isBn ? 'প্রাপ্ত:' : 'Paid:'} ${formatMoney(analytics.summary.advancePayments)} · ${isBn ? 'বকেয়া:' : 'Due:'} ${formatMoney(
          analytics.summary.outstandingPayments
        )}`,
        tone: 'pink',
      },
    ],
    [analytics, isBn]
  );

  const tableSpec = useMemo(() => {
    if (tableView === 'services') {
      return {
        title: isBn ? 'সার্ভিসভিত্তিক আয় ও জনপ্রিয় সার্ভিস' : 'Service-wise Revenue & Popular Services',
        columns: [
          { key: 'name', label: isBn ? 'সার্ভিসের নাম' : 'Beauty Service' },
          { key: 'bookings', label: isBn ? 'বুকিং' : 'Bookings', align: 'right' as const },
          { key: 'revenue', label: isBn ? 'মোট আয় (৳)' : 'Revenue (BDT)', align: 'right' as const },
        ],
        rows: analytics.summary.revenueByService.map((s) => ({
          name: s.name,
          bookings: s.bookings,
          revenue: formatMoney(s.revenue),
        })),
      };
    }

    if (tableView === 'customers') {
      return {
        title: isBn ? 'কাস্টমারভিত্তিক সার্ভিস ইতিহাস' : 'Customer-wise Service History',
        columns: [
          { key: 'name', label: isBn ? 'কাস্টমার' : 'Customer' },
          { key: 'phone', label: isBn ? 'ফোন' : 'Phone' },
          { key: 'services', label: isBn ? 'সর্বশেষ সার্ভিস' : 'Recent Services' },
          { key: 'bookings', label: isBn ? 'বুকিং' : 'Bookings', align: 'right' as const },
          { key: 'spent', label: isBn ? 'মোট ব্যয়' : 'Total Revenue', align: 'right' as const },
          { key: 'lastVisit', label: isBn ? 'শেষ ভিজিট' : 'Last Visit' },
        ],
        rows: analytics.customerHistory.map((c) => ({
          name: c.name,
          phone: c.phone,
          services: c.services || '—',
          bookings: c.bookings,
          spent: formatMoney(c.totalSpent),
          lastVisit: c.lastVisit || '—',
        })),
      };
    }

    if (tableView === 'staff') {
      return {
        title: isBn ? 'পার্লার স্টাফ ও স্পেশালিস্ট পারফরম্যান্স' : 'Parlour Staff Performance',
        columns: [
          { key: 'name', label: isBn ? 'স্পেশালিস্ট' : 'Specialist' },
          { key: 'bookings', label: isBn ? 'মোট বুকিং' : 'Bookings', align: 'right' as const },
          { key: 'completed', label: isBn ? 'সম্পন্ন' : 'Completed', align: 'right' as const },
          { key: 'cancelled', label: isBn ? 'বাতিল/নো-শো' : 'Cancel / No-Show', align: 'right' as const },
          { key: 'rating', label: isBn ? 'রেটিং' : 'Rating', align: 'right' as const },
          { key: 'revenue', label: isBn ? 'মোট আয়' : 'Revenue', align: 'right' as const },
        ],
        rows: analytics.summary.staffPerformance.map((sp) => ({
          name: sp.name,
          bookings: sp.bookings,
          completed: sp.completed,
          cancelled: sp.cancelled,
          rating: `${sp.rating.toFixed(1)} ★`,
          revenue: formatMoney(sp.revenue),
        })),
      };
    }

    return {
      title: isBn ? 'সকল বিউটি বুকিং তালিকা' : 'Beauty Bookings Ledger',
      columns: [
        { key: 'bookingNumber', label: isBn ? 'বুকিং #' : 'Booking #' },
        { key: 'date', label: isBn ? 'তারিখ ও স্লট' : 'Date & Slot' },
        { key: 'customer', label: isBn ? 'কাস্টমার' : 'Customer' },
        { key: 'services', label: isBn ? 'সার্ভিস' : 'Services' },
        { key: 'staff', label: isBn ? 'স্টাফ' : 'Specialist' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        { key: 'amount', label: isBn ? 'আয় (৳)' : 'Amount', align: 'right' as const },
      ],
      rows: analytics.filteredBookings.map((b) => ({
        bookingNumber: b.bookingNumber,
        date: `${b.date} ${b.startTime}`,
        customer: b.customerName,
        services:
          b.bookingType === 'package' && b.packageNameEn
            ? b.packageNameEn
            : (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ') || 'Service',
        staff: b.assignedStaffNameEn || 'Any',
        status: b.status,
        amount: formatMoney(b.totalAmount),
      })),
    };
  }, [tableView, analytics, isBn]);

  useEffect(() => {
    onExportStateChange({
      filenameBase: `alvina_beauty_parlour_report_${tableView}`,
      title: isBn ? 'বিউটি পার্লার রিপোর্ট' : 'Beauty Parlour Report',
      subtitle: isBn
        ? 'বিউটি পার্লার আইসোলেটেড সার্ভিস, বুকিং ও স্টাফ রিপোর্ট'
        : 'Isolated Beauty Parlour Bookings, Service Revenue & Specialist Performance',
      scopeLabel: 'Beauty Parlour',
      dateRangeLabel: dateRange,
      kpis: kpis.map((k) => ({ label: k.label, value: k.value })),
      columns: tableSpec.columns,
      rows: tableSpec.rows,
    });
  }, [tableView, dateRange, kpis, tableSpec, isBn, onExportStateChange]);

  return (
    <div className="space-y-4">
      <ReportKpiGrid items={kpis} cols={4} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ReportBarChart
          title={isBn ? 'সার্ভিস বুকিং ও আয় ট্রেন্ড' : 'Service Booking Trends'}
          subtitle={`${isBn ? 'সম্পন্ন কনভার্শন হার:' : 'Appointment Conversion Rate:'} ${formatPct(
            analytics.appointmentConversion
          )}`}
          items={analytics.trend.map((t) => ({
            label: t.label,
            value: t.revenue,
            secondaryValue: t.orders,
          }))}
          primaryLabel={isBn ? 'সার্ভিস আয়' : 'Revenue'}
          secondaryLabel={isBn ? 'বুকিং সংখ্যা' : 'Bookings'}
          primaryColor="#6D28D9"
          secondaryColor="#9D174D"
        />

        <ReportDonutShareCard
          title={isBn ? 'জনপ্রিয় সার্ভিস ও ক্যাটাগরি শেয়ার' : 'Most Popular Services Revenue Share'}
          segments={analytics.summary.revenueByService.slice(0, 5).map((s, idx) => ({
            label: `${s.name} (${s.bookings})`,
            value: s.revenue,
            color: ['#6D28D9', '#9D174D', '#0F766E', '#D97706', '#2563EB'][idx % 5],
          }))}
        />
      </div>

      {/* View Switcher inside Beauty Parlour Report page */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-xl border border-[var(--admin-border)]">
        {(
          [
            { id: 'services', en: 'Service-wise Revenue', bn: 'সার্ভিস আয়' },
            { id: 'customers', en: 'Customer Service History', bn: 'কাস্টমার সার্ভিস হিস্টোরি' },
            { id: 'staff', en: 'Parlour Staff Performance', bn: 'পার্লার স্টাফ পারফরম্যান্স' },
            { id: 'bookings', en: 'Appointments Log', bn: 'অ্যাপয়েন্টমেন্ট লগ' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTableView(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
              tableView === tab.id
                ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold'
            }`}
          >
            {isBn ? tab.bn : tab.en}
          </button>
        ))}
      </div>

      <ReportDataTable
        title={tableSpec.title}
        columns={tableSpec.columns}
        rows={tableSpec.rows}
        search={search}
        onSearchChange={setSearch}
        scopeBadge="Beauty Parlour"
        isBn={isBn}
      />
    </div>
  );
};
