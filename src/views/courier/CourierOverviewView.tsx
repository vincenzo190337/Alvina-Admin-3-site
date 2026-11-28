import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Clock,
  RotateCcw,
  ArrowUpRight,
  UserCheck,
  Search,
} from 'lucide-react';
import {
  CodSettlement,
  CourierService,
  DeliveryExceptionRecord,
  Language,
  Order,
  PersonalDeliveryMan,
  ShipmentRecord,
} from '../../types';
import { CourierBrandIcon } from '../../components/ProviderBadge';
import { CourierApiLog } from '../../integrations/couriers/courierService';

interface CourierOverviewViewProps {
  shipments: ShipmentRecord[];
  orders: Order[];
  couriers: CourierService[];
  settlements: CodSettlement[];
  deliveryMen: PersonalDeliveryMan[];
  exceptions: DeliveryExceptionRecord[];
  apiLogs: CourierApiLog[];
  onNavigate: (pageId: string, context?: { trackingQuery?: string; tab?: string }) => void;
  lang?: Language;
}

export const CourierOverviewView: React.FC<CourierOverviewViewProps> = ({
  shipments,
  orders,
  couriers,
  settlements,
  deliveryMen,
  exceptions,
  apiLogs,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | 'today'>('all');
  const [courierFilter, setCourierFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  const filterByDate = (dateStr?: string) => {
    if (dateRange === 'all' || !dateStr) return true;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return true;
    const now = new Date();
    const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    if (dateRange === 'today') return dateStr.slice(0, 10) === now.toISOString().slice(0, 10);
    if (dateRange === '7d') return diffDays <= 7;
    if (dateRange === '30d') return diffDays <= 30;
    return true;
  };

  const filteredShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shipments.filter((s) => {
      if (!filterByDate(s.shipmentDate || s.createdAt)) return false;
      if (courierFilter !== 'All' && s.courierName !== courierFilter) return false;
      if (statusFilter !== 'All' && s.shipmentStatus !== statusFilter) return false;
      if (locationFilter !== 'All' && (s.district || s.area || 'Other') !== locationFilter) return false;
      if (sourceFilter !== 'All' && (s.orderSource || 'Manual') !== sourceFilter) return false;
      if (
        q &&
        !s.orderNumber.toLowerCase().includes(q) &&
        !s.consignmentId.toLowerCase().includes(q) &&
        !s.customerName.toLowerCase().includes(q) &&
        !s.customerPhone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [shipments, dateRange, courierFilter, statusFilter, locationFilter, sourceFilter, searchQuery]);

  const uniqueCouriers = useMemo(
    () => Array.from(new Set([...couriers.map((c) => c.name), ...shipments.map((s) => s.courierName)])).filter(Boolean),
    [couriers, shipments]
  );
  const uniqueLocations = useMemo(
    () => Array.from(new Set(shipments.map((s) => s.district || s.area).filter(Boolean) as string[])),
    [shipments]
  );
  const uniqueSources = useMemo(
    () => Array.from(new Set(shipments.map((s) => s.orderSource).filter(Boolean) as string[])),
    [shipments]
  );

  // Real-data KPIs derived strictly from filteredShipments, activeOrders & settlements
  const kpis = useMemo(() => {
    const pendingBookCount = activeOrders.filter(
      (o) =>
        (o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'RTS' || o.status === 'Pending') &&
        !o.courierConsignmentId &&
        o.deliveryMethod !== 'Pickup' &&
        !shipments.some((s) => s.orderId === o.id && s.shipmentStatus !== 'Cancelled')
    ).length;

    const totalShipments = filteredShipments.length;
    const booked = filteredShipments.filter((s) => s.shipmentStatus === 'Booked' || s.shipmentStatus === 'Pickup Requested').length;
    const pickedUp = filteredShipments.filter((s) => s.shipmentStatus === 'Picked Up').length;
    const inTransit = filteredShipments.filter((s) => s.shipmentStatus === 'In Transit' || s.shipmentStatus === 'Reached Hub').length;
    const outForDelivery = filteredShipments.filter((s) => s.shipmentStatus === 'Out for Delivery').length;
    const delivered = filteredShipments.filter((s) => s.shipmentStatus === 'Delivered').length;
    const failed = filteredShipments.filter((s) => s.shipmentStatus === 'Delivery Failed').length;
    const returned = filteredShipments.filter((s) => s.shipmentStatus === 'Return Initiated' || s.shipmentStatus === 'Returned to Warehouse').length;

    const totalCod = filteredShipments
      .filter((s) => s.shipmentStatus !== 'Cancelled')
      .reduce((sum, s) => sum + Number(s.codAmount || 0), 0);
    const totalCharges = filteredShipments.reduce((sum, s) => sum + Number(s.deliveryCharge || 0), 0);

    const codReceived = settlements.reduce((sum, s) => sum + Number(s.totalReceived || 0), 0);
    const codPending = settlements.reduce((sum, s) => sum + Number(s.pendingCod || 0), 0);
    const codDueLedger = settlements.reduce((sum, s) => sum + Number(s.totalCodDue || 0), 0);
    const codAdjustments = settlements.reduce((sum, s) => sum + Number(s.otherAdjustments || 0), 0);

    const terminalCount = delivered + failed + returned;
    const successRate = terminalCount > 0 ? Math.round((delivered / terminalCount) * 100) : totalShipments > 0 ? Math.round((delivered / totalShipments) * 100) : 0;
    const returnRate = totalShipments > 0 ? Math.round((returned / totalShipments) * 100) : 0;

    return {
      totalShipments,
      pendingBookCount,
      booked,
      pickedUp,
      inTransit,
      outForDelivery,
      delivered,
      failed,
      returned,
      totalCod,
      codPending,
      codReceived,
      codDueLedger,
      codAdjustments,
      totalCharges,
      successRate,
      returnRate,
    };
  }, [filteredShipments, activeOrders, shipments, settlements]);

  // Section A: Courier Performance Breakdown
  const courierPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        total: number;
        delivered: number;
        failed: number;
        returned: number;
        totalCod: number;
        charges: number;
        avgDaysSum: number;
        avgDaysCount: number;
      }
    >();

    filteredShipments.forEach((s) => {
      const cur = map.get(s.courierName) || {
        name: s.courierName,
        total: 0,
        delivered: 0,
        failed: 0,
        returned: 0,
        totalCod: 0,
        charges: 0,
        avgDaysSum: 0,
        avgDaysCount: 0,
      };
      cur.total += 1;
      if (s.shipmentStatus === 'Delivered') cur.delivered += 1;
      if (s.shipmentStatus === 'Delivery Failed') cur.failed += 1;
      if (s.shipmentStatus === 'Return Initiated' || s.shipmentStatus === 'Returned to Warehouse') cur.returned += 1;
      if (s.shipmentStatus !== 'Cancelled') cur.totalCod += Number(s.codAmount || 0);
      cur.charges += Number(s.deliveryCharge || 0);
      if (s.shipmentDate && s.lastTrackingUpdate) {
        const diffDays = Math.max(
          0.5,
          (new Date(s.lastTrackingUpdate).getTime() - new Date(s.shipmentDate).getTime()) / (1000 * 60 * 60 * 24)
        );
        if (!Number.isNaN(diffDays) && diffDays < 60) {
          cur.avgDaysSum += diffDays;
          cur.avgDaysCount += 1;
        }
      }
      map.set(s.courierName, cur);
    });

    return Array.from(map.values())
      .map((row) => {
        const courierSettlements = settlements.filter((st) => st.courierName === row.name);
        const pendingCod = courierSettlements.reduce((acc, st) => acc + Number(st.pendingCod || 0), 0);
        const rate = row.total > 0 ? Math.round((row.delivered / row.total) * 100) : 0;
        const avgTime = row.avgDaysCount > 0 ? `${(row.avgDaysSum / row.avgDaysCount).toFixed(1)}d` : '—';
        return { ...row, pendingCod, rate, avgTime };
      })
      .sort((a, b) => b.total - a.total);
  }, [filteredShipments, settlements]);

  // Section C: Operational Delivery Exceptions (live aggregation)
  const alertSummary = useMemo(() => {
    const failedApiErrors = apiLogs.filter((l) => l.statusCode >= 400).length;
    const codMismatchCount = settlements.filter(
      (s) => s.reconciliationStatus && s.reconciliationStatus !== 'Matched' && s.reconciliationStatus !== 'Resolved'
    ).length;
    const openExceptions = exceptions.filter((e) => e.resolutionStatus !== 'Resolved');
    return {
      failedApiErrors,
      codMismatchCount,
      openExceptions,
    };
  }, [apiLogs, settlements, exceptions]);

  return (
    <div className="space-y-6">
      {/* Header & Quick Navigation */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'কুরিয়ার ও ডেলিভারি অপারেশনস ওভারভিউ' : 'Courier & Delivery Operations Overview'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'লাইভ শিপমেন্ট পারফরম্যান্স, ডেলিভারি ব্যতিক্রম ও COD সেটেলমেন্টের সারসংক্ষেপ'
              : 'Real-time dispatch pipeline, carrier delivery rates, exceptions, and COD summary'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('courier_shipments')}
            className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isBn ? 'শিপমেন্টস ও বুকিং' : 'Shipments & Booking'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('courier_list')}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'কুরিয়ারসমূহ' : 'Manage Couriers'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('courier_cod')}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'COD সেটেলমেন্ট' : 'COD Settlements'}
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'অর্ডার / CN / ফোন...' : 'Order #, CN, phone...'}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
        >
          <option value="all">{isBn ? 'সব তারিখ' : 'All Dates'}</option>
          <option value="today">{isBn ? 'আজ' : 'Today'}</option>
          <option value="7d">{isBn ? 'গত ৭ দিন' : 'Last 7 Days'}</option>
          <option value="30d">{isBn ? 'গত ৩০ দিন' : 'Last 30 Days'}</option>
        </select>
        <select
          value={courierFilter}
          onChange={(e) => setCourierFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
        >
          <option value="All">{isBn ? 'সব কুরিয়ার' : 'All Couriers'}</option>
          {uniqueCouriers.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
        >
          <option value="All">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
          <option value="Booked">Booked</option>
          <option value="Pickup Requested">Pickup Requested</option>
          <option value="Picked Up">Picked Up</option>
          <option value="In Transit">In Transit</option>
          <option value="Out for Delivery">Out for Delivery</option>
          <option value="Delivered">Delivered</option>
          <option value="Delivery Failed">Delivery Failed</option>
          <option value="Return Initiated">Return Initiated</option>
          <option value="Returned to Warehouse">Returned to Warehouse</option>
        </select>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
        >
          <option value="All">{isBn ? 'সব লোকেশন' : 'All Locations'}</option>
          {uniqueLocations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
        >
          <option value="All">{isBn ? 'সব অর্ডার সোর্স' : 'All Order Sources'}</option>
          {uniqueSources.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>
      </div>

      {/* Primary KPI Grid (15 Operational Metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: isBn ? 'মোট শিপমেন্ট' : 'Total Shipments', val: String(kpis.totalShipments), sub: `${kpis.booked} booked` },
          { label: isBn ? 'বুকিং বাকি' : 'Pending Booking', val: String(kpis.pendingBookCount), sub: isBn ? 'কুরিয়ার অ্যাসাইন বাকি' : 'Confirmed & unbooked' },
          { label: isBn ? 'পিকআপ / ট্রানজিট' : 'Picked Up & Transit', val: String(kpis.pickedUp + kpis.inTransit), sub: `${kpis.outForDelivery} out for delivery` },
          { label: isBn ? 'সফল ডেলিভারি' : 'Delivered Parcels', val: String(kpis.delivered), sub: `${kpis.successRate}% success rate` },
          { label: isBn ? 'ব্যর্থ ও রিটার্ন' : 'Failed / Returned', val: String(kpis.failed + kpis.returned), sub: `${kpis.returnRate}% return rate` },
          { label: isBn ? 'মোট COD মূল্য' : 'Total COD Value', val: `৳${kpis.totalCod.toLocaleString()}`, sub: isBn ? 'সক্রিয় পার্সেল' : 'Active shipments' },
          { label: isBn ? 'COD রিসিভড' : 'COD Received', val: `৳${kpis.codReceived.toLocaleString()}`, sub: isBn ? 'সেটেলমেন্ট লেজার' : 'Disbursed to bank/MFS' },
          { label: isBn ? 'বকেয়া COD' : 'COD Pending', val: `৳${kpis.codPending.toLocaleString()}`, sub: isBn ? 'কুরিয়ারের কাছে পাওনা' : 'Receivable balance' },
          { label: isBn ? 'মোট কুরিয়ার চার্জ' : 'Courier Charges', val: `৳${kpis.totalCharges.toLocaleString()}`, sub: isBn ? 'শিপিং ফি মোট' : 'Across shipments' },
          { label: isBn ? 'সফলতার হার' : 'Delivery Success Rate', val: `${kpis.successRate}%`, sub: `${kpis.pickedUp} picked · ${kpis.booked} booked` },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <div className="text-[11px] font-medium text-[var(--admin-text-muted)] truncate">{card.label}</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">{card.val}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 truncate">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Section A: Courier Performance & Link to Detailed Report */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'কুরিয়ার পারফরম্যান্স ব্রেকডাউন' : 'Courier Performance Breakdown'}
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'প্রতিটি কুরিয়ারের ডেলিভারি রেট, গড় সময় ও COD হিসাব' : 'Per-carrier parcels, delivery rate, average turnaround, and COD balance'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report_courier_performance')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isBn ? 'বিস্তারিত কুরিয়ার রিপোর্ট' : 'Open Detailed Courier Report'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px] font-semibold">
              <tr>
                <th className="py-2.5 px-3.5">{isBn ? 'কুরিয়ার' : 'Courier Name'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'মোট' : 'Total'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'ডেলিভার্ড' : 'Delivered'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'ব্যর্থ' : 'Failed'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'রিটার্ন' : 'Returned'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'সফলতা %' : 'Success Rate'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'গড় সময়' : 'Avg Time'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'মোট COD' : 'Total COD'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'বকেয়া COD' : 'Pending COD'}</th>
                <th className="py-2.5 px-3.5 text-right">{isBn ? 'চার্জ' : 'Charges'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {courierPerformance.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'এই ফিল্টারে কোনো শিপমেন্ট পাওয়া যায়নি' : 'No shipments match the selected filters.'}
                  </td>
                </tr>
              ) : (
                courierPerformance.map((row) => (
                  <tr key={row.name} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-2.5 px-3.5 font-semibold text-[var(--admin-text)]">
                      <div className="flex items-center gap-2">
                        <CourierBrandIcon name={row.name} size="sm" />
                        <span>{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--admin-text)]">{row.total}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-500 font-semibold">{row.delivered}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-500">{row.failed}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-500">{row.returned}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--admin-text)]">{row.rate}%</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">{row.avgTime}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--admin-text)]">৳{row.totalCod.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">৳{row.pendingCod.toLocaleString()}</td>
                    <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">৳{row.charges.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section B & C: Recent Shipments + Delivery Exceptions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সাম্প্রতিক শিপমেন্ট' : 'Recent Shipments'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('courier_shipments')}
              className="text-xs font-semibold text-[var(--admin-text)] hover:underline cursor-pointer"
            >
              {isBn ? 'সব দেখুন' : 'View All Shipments'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px]">
                <tr>
                  <th className="py-2 px-3">{isBn ? 'অর্ডার #' : 'Order #'}</th>
                  <th className="py-2 px-3">{isBn ? 'কুরিয়ার ও CN' : 'Courier & CN'}</th>
                  <th className="py-2 px-3">{isBn ? 'কাস্টমার' : 'Customer'}</th>
                  <th className="py-2 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-2 px-3 text-right">COD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredShipments.slice(0, 6).map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onNavigate('courier_tracking', { trackingQuery: s.consignmentId })}
                    className="hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-[var(--admin-text)]">#{s.orderNumber}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--admin-text)]">{s.courierName}</div>
                      <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{s.consignmentId}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-[var(--admin-text)]">{s.customerName}</div>
                      <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{s.customerPhone}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] font-semibold text-[var(--admin-text)]">
                      {s.shipmentStatus}
                      {s.exchangeDeliveryLocked && (
                        <span className="block text-[10px] text-amber-500">Exchange Lock</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[var(--admin-text)]">
                      ৳{s.codAmount.toLocaleString()}
                    </td>
                  </tr>
                ))}
                {filteredShipments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো সাম্প্রতিক শিপমেন্ট নেই' : 'No recent shipments recorded.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section C & D: Delivery Exceptions & COD Summary */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{isBn ? 'ডেলিভারি অ্যালার্ট ও ব্যতিক্রম' : 'Delivery Exceptions'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('courier_returns', { tab: 'exceptions' })}
                className="text-xs font-semibold text-[var(--admin-text)] hover:underline cursor-pointer"
              >
                {isBn ? 'ম্যানেজ' : 'Manage'}
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'খোলা ব্যতিক্রম কেস' : 'Open Exception Cases'}</span>
                <span className="font-mono font-bold tabular-nums text-[var(--admin-text)]">{alertSummary.openExceptions.length}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'ব্যর্থ ডেলিভারি পার্সেল' : 'Failed Delivery Parcels'}</span>
                <span className="font-mono font-bold tabular-nums text-[var(--admin-text)]">{kpis.failed}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'এপিআই সিঙ্ক এরর' : 'API Failure Logs'}</span>
                <span className="font-mono font-bold tabular-nums text-[var(--admin-text)]">{alertSummary.failedApiErrors}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'COD অমিল / অসামঞ্জস্য' : 'COD Mismatch Cases'}</span>
                <span className="font-mono font-bold tabular-nums text-[var(--admin-text)]">{alertSummary.codMismatchCount}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-[var(--admin-text)]" />
                <span>{isBn ? 'COD সারসংক্ষেপ' : 'COD Financial Summary'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('courier_cod')}
                className="text-xs font-semibold text-[var(--admin-text)] hover:underline cursor-pointer"
              >
                {isBn ? 'বিস্তারিত' : 'Open Ledger'}
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'প্রত্যাশিত COD' : 'Expected COD'}</span>
                <span className="font-mono tabular-nums font-semibold text-[var(--admin-text)]">৳{kpis.codDueLedger.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'প্রাপ্ত টাকা' : 'Received COD'}</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-500">৳{kpis.codReceived.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'বকেয়া পাওনা' : 'Pending COD'}</span>
                <span className="font-mono tabular-nums font-semibold text-amber-500">৳{kpis.codPending.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--admin-text-muted)]">{isBn ? 'কুরিয়ার চার্জ ও সমন্বয়' : 'Charges & Adjustments'}</span>
                <span className="font-mono tabular-nums text-[var(--admin-text-muted)]">
                  ৳{(kpis.totalCharges + kpis.codAdjustments).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {deliveryMen.length > 0 && (
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--admin-text)]">
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>{isBn ? 'পার্সোনাল রাইডার টিম' : 'Personal Delivery Team'}</span>
                </span>
                <span className="font-mono text-[var(--admin-text-muted)]">
                  {deliveryMen.filter((d) => d.status === 'Active').length} Active
                </span>
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {deliveryMen.map((d) => d.name).join(' · ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
