import type {
  BeautyBooking,
  BeautyBookingStatus,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceCategory,
  BeautySpecialist,
  CustomerReview,
} from '../../../types';

export type BeautyDateRangePreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | 'custom'
  | 'all';

export function formatIsoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDateIso(): string {
  return formatIsoDateLocal(new Date());
}

export function getDateRangeBounds(
  preset: BeautyDateRangePreset,
  customStart?: string,
  customEnd?: string,
): { start: string | null; end: string | null } {
  const now = new Date();
  const today = formatIsoDateLocal(now);

  if (preset === 'all') return { start: null, end: null };
  if (preset === 'today') return { start: today, end: today };
  if (preset === 'yesterday') {
    const yest = new Date(now.getTime() - 86400000);
    const yIso = formatIsoDateLocal(yest);
    return { start: yIso, end: yIso };
  }
  if (preset === '7d') {
    const s = new Date(now.getTime() - 6 * 86400000);
    return { start: formatIsoDateLocal(s), end: today };
  }
  if (preset === '30d') {
    const s = new Date(now.getTime() - 29 * 86400000);
    return { start: formatIsoDateLocal(s), end: today };
  }
  if (preset === 'this_month') {
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    const e = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: formatIsoDateLocal(s), end: formatIsoDateLocal(e) };
  }
  if (preset === 'last_month') {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0);
    return { start: formatIsoDateLocal(s), end: formatIsoDateLocal(e) };
  }
  return {
    start: customStart || null,
    end: customEnd || null,
  };
}

export function filterBookingsByRange(
  bookings: BeautyBooking[],
  preset: BeautyDateRangePreset,
  customStart?: string,
  customEnd?: string,
): BeautyBooking[] {
  const { start, end } = getDateRangeBounds(preset, customStart, customEnd);
  if (!start && !end) return bookings;
  return bookings.filter((b) => {
    const d = (b.date || '').slice(0, 10);
    if (!d) return false;
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
  });
}

export interface BeautyAnalyticsSummary {
  totalBookings: number;
  todaysBookings: number;
  upcomingBookings: number;
  pendingRequests: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  noShowBookings: number;
  totalRevenue: number;
  advancePayments: number;
  outstandingPayments: number;
  totalCustomers: number;
  returningCustomers: number;
  retentionRate: number;
  totalServices: number;
  activeServices: number;
  totalPackages: number;
  avgRating: number;
  cancellationRate: number;
  noShowRate: number;
  bookingGrowthPct: number;
  dailyBreakdown: { label: string; count: number; revenue: number }[];
  weeklyBreakdown: { label: string; count: number; revenue: number }[];
  monthlyBreakdown: { label: string; count: number; revenue: number }[];
  revenueByService: { id: string; name: string; bookings: number; revenue: number }[];
  revenueByCategory: { id: string; name: string; bookings: number; revenue: number }[];
  revenueByBranch: { id: string; name: string; bookings: number; revenue: number; completed: number }[];
  staffPerformance: {
    id: string;
    name: string;
    bookings: number;
    completed: number;
    cancelled: number;
    revenue: number;
    rating: number;
  }[];
  popularServices: { id: string; name: string; bookings: number; revenue: number; rating: number }[];
  ratingBreakdown: { stars: number; count: number; pct: number }[];
}

export function computeBeautyOverviewAnalytics(params: {
  allBookings: BeautyBooking[];
  filteredBookings: BeautyBooking[];
  services: BeautyService[];
  categories: BeautyServiceCategory[];
  packages: BeautyPackage[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  reviews: CustomerReview[];
}): BeautyAnalyticsSummary {
  const { allBookings, filteredBookings, services, categories, packages, branches, specialists, reviews } = params;
  const today = getTodayDateIso();

  const nonCancelled = (b: BeautyBooking) => !['Cancelled', 'Rejected'].includes(b.status);
  const validFiltered = filteredBookings.filter(nonCancelled);

  const todaysBookings = allBookings.filter((b) => b.date === today && nonCancelled(b)).length;
  const upcomingBookings = allBookings.filter(
    (b) => b.date > today && ['Requested', 'Confirmed', 'Rescheduled'].includes(b.status),
  ).length;
  const pendingRequests = filteredBookings.filter((b) => b.status === 'Requested').length;
  const confirmedBookings = filteredBookings.filter((b) =>
    ['Confirmed', 'Checked In', 'In Progress', 'Rescheduled'].includes(b.status),
  ).length;
  const completedBookings = filteredBookings.filter((b) => b.status === 'Completed').length;
  const cancelledBookings = filteredBookings.filter((b) => b.status === 'Cancelled' || b.status === 'Rejected').length;
  const noShowBookings = filteredBookings.filter((b) => b.status === 'No Show').length;

  const totalRevenue = validFiltered.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
  const advancePayments = validFiltered.reduce((sum, b) => sum + Number(b.paidAmount || 0), 0);
  const outstandingPayments = validFiltered.reduce((sum, b) => sum + Number(b.remainingAmount || 0), 0);

  // Customer counts & retention across all beauty bookings
  const custMap = new Map<string, number>();
  allBookings.forEach((b) => {
    const key = (b.customerPhone || b.customerId || b.customerName || '').trim();
    if (!key) return;
    custMap.set(key, (custMap.get(key) || 0) + 1);
  });
  const filteredCustSet = new Set<string>();
  filteredBookings.forEach((b) => {
    const key = (b.customerPhone || b.customerId || b.customerName || '').trim();
    if (key) filteredCustSet.add(key);
  });
  const totalCustomers = filteredCustSet.size;
  const returningCustomers = Array.from(filteredCustSet).filter((k) => (custMap.get(k) || 0) > 1).length;
  const retentionRate = totalCustomers > 0 ? Math.round((returningCustomers / totalCustomers) * 100) : 0;

  const totalServices = services.length;
  const activeServices = services.filter((s) => s.isActive && s.status !== 'Draft' && s.status !== 'Disabled').length;
  const totalPackages = packages.filter((p) => p.isActive && p.status !== 'Expired').length;

  const beautyReviews = reviews.filter(
    (r) => (r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour') && r.status !== 'Rejected',
  );
  const avgRating =
    beautyReviews.length > 0
      ? Number(
          (beautyReviews.reduce((s, r) => s + Number(r.rating || 5), 0) / beautyReviews.length).toFixed(2),
        )
      : 4.9;

  const denom = Math.max(1, filteredBookings.length);
  const cancellationRate = Math.round((cancelledBookings / denom) * 1000) / 10;
  const noShowRate = Math.round((noShowBookings / denom) * 1000) / 10;

  // 7-day daily trend & booking growth comparison (last 7 days vs prior 7 days)
  const now = new Date();
  const dailyBreakdown: { label: string; count: number; revenue: number }[] = [];
  let last7Count = 0;
  let prev7Count = 0;
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 86400000);
    const iso = formatIsoDateLocal(dt);
    const dayItems = allBookings.filter((b) => b.date === iso && nonCancelled(b));
    if (i < 7) {
      last7Count += dayItems.length;
      dailyBreakdown.push({
        label: iso.slice(5),
        count: dayItems.length,
        revenue: dayItems.reduce((s, b) => s + Number(b.totalAmount || 0), 0),
      });
    } else {
      prev7Count += dayItems.length;
    }
  }
  const bookingGrowthPct =
    prev7Count > 0 ? Math.round(((last7Count - prev7Count) / prev7Count) * 100) : last7Count > 0 ? 100 : 0;

  // Weekly breakdown (last 4 weeks)
  const weeklyBreakdown: { label: string; count: number; revenue: number }[] = [];
  for (let w = 3; w >= 0; w--) {
    const endDt = new Date(now.getTime() - w * 7 * 86400000);
    const startDt = new Date(endDt.getTime() - 6 * 86400000);
    const sIso = formatIsoDateLocal(startDt);
    const eIso = formatIsoDateLocal(endDt);
    const items = allBookings.filter((b) => b.date >= sIso && b.date <= eIso && nonCancelled(b));
    weeklyBreakdown.push({
      label: `${sIso.slice(5)}..${eIso.slice(5)}`,
      count: items.length,
      revenue: items.reduce((s, b) => s + Number(b.totalAmount || 0), 0),
    });
  }

  // Monthly breakdown (last 6 months)
  const monthlyBreakdown: { label: string; count: number; revenue: number }[] = [];
  for (let m = 5; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const items = allBookings.filter((b) => (b.date || '').startsWith(prefix) && nonCancelled(b));
    monthlyBreakdown.push({
      label: dt.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      count: items.length,
      revenue: items.reduce((s, b) => s + Number(b.totalAmount || 0), 0),
    });
  }

  // Revenue by Service
  const srvMap = new Map<string, { id: string; name: string; bookings: number; revenue: number; rating: number }>();
  services.forEach((s) =>
    srvMap.set(s.id, { id: s.id, name: s.nameEn, bookings: 0, revenue: 0, rating: Number(s.rating || 5) }),
  );
  validFiltered.forEach((b) => {
    const snaps = b.serviceSnapshots || [];
    const totalSnapPrice = snaps.reduce((sum, sn) => sum + Number(sn.price || 0), 0) || 1;
    snaps.forEach((sn) => {
      const entry = srvMap.get(sn.serviceId) || {
        id: sn.serviceId,
        name: sn.nameEn,
        bookings: 0,
        revenue: 0,
        rating: 5,
      };
      entry.bookings += 1;
      const ratio = b.bookingType === 'package' ? Number(sn.price || 0) / totalSnapPrice : 1;
      entry.revenue +=
        b.bookingType === 'package' ? Math.round(Number(b.totalAmount || 0) * ratio) : Number(sn.price || 0);
      srvMap.set(sn.serviceId, entry);
    });
  });
  const revenueByService = Array.from(srvMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // Popular Services (combining seeded popularity + live bookings)
  const popularServices = services
    .map((s) => {
      const live = srvMap.get(s.id);
      return {
        id: s.id,
        name: s.nameEn,
        bookings: (live?.bookings || 0) + Number(s.bookingCount || 0),
        revenue: live?.revenue || Number(s.price || 0) * Number(s.bookingCount || 0),
        rating: Number(s.rating || 5),
      };
    })
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 8);

  // Revenue by Category
  const catMap = new Map<string, { id: string; name: string; bookings: number; revenue: number }>();
  categories.forEach((c) => catMap.set(c.id, { id: c.id, name: c.nameEn, bookings: 0, revenue: 0 }));
  validFiltered.forEach((b) => {
    const seenCats = new Set<string>();
    (b.serviceSnapshots || []).forEach((sn) => {
      const srv = services.find((s) => s.id === sn.serviceId);
      const cid = srv?.categoryId || 'uncategorized';
      const cname = categories.find((c) => c.id === cid)?.nameEn || 'General Beauty';
      const entry = catMap.get(cid) || { id: cid, name: cname, bookings: 0, revenue: 0 };
      if (!seenCats.has(cid)) {
        entry.bookings += 1;
        seenCats.add(cid);
      }
      entry.revenue += Number(sn.price || 0);
      catMap.set(cid, entry);
    });
  });
  const revenueByCategory = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue);

  // Revenue by Branch
  const branchMap = new Map<string, { id: string; name: string; bookings: number; revenue: number; completed: number }>();
  branches.forEach((br) => branchMap.set(br.id, { id: br.id, name: br.nameEn, bookings: 0, revenue: 0, completed: 0 }));
  filteredBookings.forEach((b) => {
    const entry = branchMap.get(b.branchId) || {
      id: b.branchId,
      name: b.branchNameEn,
      bookings: 0,
      revenue: 0,
      completed: 0,
    };
    if (nonCancelled(b)) {
      entry.bookings += 1;
      entry.revenue += Number(b.totalAmount || 0);
    }
    if (b.status === 'Completed') entry.completed += 1;
    branchMap.set(b.branchId, entry);
  });
  const revenueByBranch = Array.from(branchMap.values()).sort((a, b) => b.revenue - a.revenue);

  // Staff Performance
  const staffPerformance = specialists
    .map((sp) => {
      const spBookings = filteredBookings.filter((b) => b.assignedStaffId === sp.id);
      const valid = spBookings.filter(nonCancelled);
      return {
        id: sp.id,
        name: sp.nameEn,
        bookings: valid.length,
        completed: spBookings.filter((b) => b.status === 'Completed').length,
        cancelled: spBookings.filter((b) => b.status === 'Cancelled' || b.status === 'No Show').length,
        revenue: valid.reduce((s, b) => s + Number(b.totalAmount || 0), 0),
        rating: Number(sp.rating || 5),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  // Rating breakdown
  const totalRevs = Math.max(1, beautyReviews.length);
  const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = beautyReviews.filter((r) => Math.round(Number(r.rating || 5)) === stars).length;
    return { stars, count, pct: Math.round((count / totalRevs) * 100) };
  });

  return {
    totalBookings: filteredBookings.length,
    todaysBookings,
    upcomingBookings,
    pendingRequests,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    noShowBookings,
    totalRevenue,
    advancePayments,
    outstandingPayments,
    totalCustomers,
    returningCustomers,
    retentionRate,
    totalServices,
    activeServices,
    totalPackages,
    avgRating,
    cancellationRate,
    noShowRate,
    bookingGrowthPct,
    dailyBreakdown,
    weeklyBreakdown,
    monthlyBreakdown,
    revenueByService,
    revenueByCategory,
    revenueByBranch,
    staffPerformance,
    popularServices,
    ratingBreakdown,
  };
}

export function beautyStatusBadgeClass(status: BeautyBookingStatus): string {
  switch (status) {
    case 'Requested':
      return 'bg-amber-500/15 text-amber-600 border-amber-500/30';
    case 'Confirmed':
      return 'bg-sky-500/15 text-sky-600 border-sky-500/30';
    case 'Rescheduled':
      return 'bg-indigo-500/15 text-indigo-600 border-indigo-500/30';
    case 'Checked In':
      return 'bg-violet-500/15 text-violet-600 border-violet-500/30';
    case 'In Progress':
      return 'bg-pink-500/15 text-pink-600 border-pink-500/30';
    case 'Completed':
      return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
    case 'Cancelled':
    case 'Rejected':
      return 'bg-rose-500/15 text-rose-600 border-rose-500/30';
    case 'No Show':
      return 'bg-slate-500/15 text-slate-600 border-slate-500/30';
    default:
      return 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]';
  }
}

export function beautyPaymentBadgeClass(status: BeautyBooking['paymentStatus']): string {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
    case 'Partially Paid':
      return 'bg-amber-500/15 text-amber-600 border-amber-500/30';
    case 'Refunded':
      return 'bg-purple-500/15 text-purple-600 border-purple-500/30';
    default:
      return 'bg-rose-500/15 text-rose-600 border-rose-500/30';
  }
}

export function slugifyBeauty(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
