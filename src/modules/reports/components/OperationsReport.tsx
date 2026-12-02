import React, { useEffect, useMemo, useState } from 'react';
import {
  AttendanceEntry,
  BeautyBooking,
  BeautySpecialist,
  CodSettlement,
  CourierService,
  Order,
  Product,
  StaffMember,
} from '../../../types';
import {
  getOrderScopedRevenue,
  normalizeDateOnly,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  formatMoney,
  formatPct,
  IsolatedDivision,
  matchesReportDate,
  ReportDateRange,
  ReportExportPayload,
} from '../utils/reportHelpers';
import {
  KpiCardItem,
  ReportBarChart,
  ReportDataTable,
  ReportKpiGrid,
  ReportSubPageTabs,
} from './ReportPrimitives';
import { Clock, Truck, UsersRound } from 'lucide-react';

export type OperationsSubPage = 'courier_report' | 'staff_performance';

interface OperationsReportProps {
  initialSubPage?: OperationsSubPage;
  orders: Order[];
  products: Product[];
  couriers: CourierService[];
  settlements: CodSettlement[];
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  beautyBookings: BeautyBooking[];
  beautySpecialists: BeautySpecialist[];
  division: IsolatedDivision;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const OperationsReport: React.FC<OperationsReportProps> = ({
  initialSubPage = 'courier_report',
  orders,
  products,
  settlements,
  staff,
  attendanceRecords,
  beautyBookings,
  beautySpecialists,
  division,
  dateRange,
  customFrom,
  customTo,
  isBn,
  onExportStateChange,
}) => {
  const [subPage, setSubPage] = useState<OperationsSubPage>(initialSubPage);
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

    const windowBeauty =
      division === 'Beauty Parlour'
        ? beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo))
        : [];

    // Courier Report (only retail divisions Dress / Skincare have courier parcels; Beauty Parlour shows 0 parcels cleanly)
    const courierMap = new Map<
      string,
      {
        courier: string;
        total: number;
        pending: number;
        delivered: number;
        returned: number;
        cancelled: number;
        codCollected: number;
        codPending: number;
        charges: number;
        deliveryHoursSum: number;
        deliveryHoursCount: number;
      }
    >();

    let dhakaDaysSum = 0;
    let dhakaCount = 0;
    let outsideDaysSum = 0;
    let outsideCount = 0;
    let lateDeliveryCount = 0;

    windowOrders.forEach((o) => {
      const name = o.courierService || (o.deliveryMethod === 'Pickup' ? 'Showroom Pickup' : 'Unassigned / Personal');
      const cur = courierMap.get(name) || {
        courier: name,
        total: 0,
        pending: 0,
        delivered: 0,
        returned: 0,
        cancelled: 0,
        codCollected: 0,
        codPending: 0,
        charges: 0,
        deliveryHoursSum: 0,
        deliveryHoursCount: 0,
      };
      cur.total += 1;
      cur.charges += Number(o.charge || 0);

      const isDelivered = o.status === 'Delivered' || o.courierStatus === 'Delivered';
      const isReturned = ['Returned', 'Pending Return', 'Return', 'Return Request', 'Return RCL'].includes(o.status);
      const isCancelled = ['Cancelled', 'Pending Cancel', 'Approved Cancel', 'Cancelled Delivery'].includes(o.status);

      if (isDelivered) cur.delivered += 1;
      else if (isReturned) cur.returned += 1;
      else if (isCancelled) cur.cancelled += 1;
      else cur.pending += 1;

      const codRemaining = Math.max(0, getOrderScopedRevenue(o, products, division) - Number(o.advance || 0));
      if (o.paymentMethod === 'Cash on Delivery') {
        if (isDelivered) cur.codCollected += codRemaining;
        else if (!isCancelled && !isReturned) cur.codPending += codRemaining;
      }

      // Compute real delivery duration if delivered & timestamps exist
      const startIso = o.courierSentAt || o.createdAt || o.date;
      const deliveredHist = (o.statusHistory || []).find((h) => h.toStatus === 'Delivered');
      const endIso = deliveredHist?.timestamp || o.updatedAt;
      if (isDelivered && startIso && endIso) {
        const startMs = new Date(startIso).getTime();
        const endMs = new Date(endIso).getTime();
        if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
          const days = Math.max(0.25, (endMs - startMs) / 86400000);
          cur.deliveryHoursSum += days;
          cur.deliveryHoursCount += 1;
          const isDhaka = o.area === 'dhaka' || /dhaka/i.test(o.district || o.deliveryZone || '');
          if (isDhaka) {
            dhakaDaysSum += days;
            dhakaCount += 1;
            if (days > 2) lateDeliveryCount += 1;
          } else {
            outsideDaysSum += days;
            outsideCount += 1;
            if (days > 4) lateDeliveryCount += 1;
          }
        }
      } else if (o.expectedDeliveryDate && !isDelivered && !isCancelled && !isReturned) {
        const todayIso = new Date().toISOString().slice(0, 10);
        if (normalizeDateOnly(o.expectedDeliveryDate) < todayIso) {
          lateDeliveryCount += 1;
        }
      }

      courierMap.set(name, cur);
    });

    const courierList = Array.from(courierMap.values()).sort((a, b) => b.total - a.total);
    const totalParcels = windowOrders.length;
    const totalPending = courierList.reduce((s, c) => s + c.pending, 0);
    const totalDelivered = courierList.reduce((s, c) => s + c.delivered, 0);
    const totalReturned = courierList.reduce((s, c) => s + c.returned, 0);
    const totalCancelled = courierList.reduce((s, c) => s + c.cancelled, 0);
    const courierChargesTotal =
      courierList.reduce((s, c) => s + c.charges, 0) +
      settlements
        .filter((s) => matchesReportDate(s.settlementDate, dateRange, customFrom, customTo))
        .reduce((sum, s) => sum + Number(s.deliveryCharges || 0) + Number(s.returnCharges || 0), 0);

    const codCollectedTotal = courierList.reduce((s, c) => s + c.codCollected, 0);
    const codPendingTotal = courierList.reduce((s, c) => s + c.codPending, 0);
    const successRate = totalParcels > 0 ? (totalDelivered / totalParcels) * 100 : 0;
    const returnRate = totalParcels > 0 ? (totalReturned / totalParcels) * 100 : 0;
    const avgDhakaDays = dhakaCount > 0 ? `${(dhakaDaysSum / dhakaCount).toFixed(1)}d` : '—';
    const avgOutsideDays = outsideCount > 0 ? `${(outsideDaysSum / outsideCount).toFixed(1)}d` : '—';

    // Staff Performance Report (real order handling / POS / beauty specialist bookings + real attendance)
    const scopedAttendance = attendanceRecords.filter((a) =>
      matchesReportDate(a.date, dateRange, customFrom, customTo)
    );

    const staffRows =
      division === 'Beauty Parlour'
        ? beautySpecialists.map((sp) => {
            const matchedBookings = windowBeauty.filter(
              (b) => b.assignedStaffId === sp.id || b.assignedStaffNameEn === sp.nameEn
            );
            const validB = matchedBookings.filter((b) => !['Cancelled', 'Rejected'].includes(b.status));
            const completed = matchedBookings.filter((b) => b.status === 'Completed').length;
            const rev = validB.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
            const uniqueCust = new Set(matchedBookings.map((b) => b.customerPhone || b.customerName)).size;
            const convRate = matchedBookings.length > 0 ? (completed / matchedBookings.length) * 100 : 0;
            const attLogs = scopedAttendance.filter((a) => a.staffName === sp.nameEn);
            const presentDays = attLogs.filter((a) => a.status === 'Present' || a.status === 'Late').length;
            return {
              name: sp.nameEn,
              role: sp.designationEn || sp.specializationsEn?.[0] || 'Beauty Specialist',
              orders: matchedBookings.length,
              delivered: completed,
              customers: uniqueCust,
              conversion: convRate,
              attendance: attLogs.length > 0 ? `${presentDays}/${attLogs.length} days` : '—',
              revenue: rev,
            };
          })
        : staff
            .filter((st) => !st.businessCategory || st.businessCategory === 'All' || st.businessCategory === division)
            .map((st) => {
              const matched = windowOrders.filter(
                (o) => o.enteredBy === st.name || o.approvedBy === st.name || o.deliveryManName === st.name
              );
              const validM = matched.filter((o) => !['Cancelled', 'Returned'].includes(o.status));
              const delivered = matched.filter((o) => o.status === 'Delivered').length;
              const rev = validM.reduce((s, o) => s + getOrderScopedRevenue(o, products, division), 0);
              const uniqueCust = new Set(matched.map((o) => o.phone || o.customer)).size;
              const convRate = matched.length > 0 ? (delivered / matched.length) * 100 : 0;
              const attLogs = scopedAttendance.filter(
                (a) => Number(a.staffId) === Number(st.id) || a.staffName === st.name
              );
              const presentDays = attLogs.filter((a) => a.status === 'Present' || a.status === 'Late').length;
              return {
                name: st.name,
                role: st.role,
                orders: matched.length,
                delivered,
                customers: uniqueCust,
                conversion: convRate,
                attendance: attLogs.length > 0 ? `${presentDays}/${attLogs.length} days` : '—',
                revenue: rev,
              };
            });

    return {
      courierList,
      totalParcels,
      totalPending,
      totalDelivered,
      totalReturned,
      totalCancelled,
      successRate,
      returnRate,
      codCollectedTotal,
      codPendingTotal,
      courierChargesTotal,
      avgDhakaDays,
      avgOutsideDays,
      lateDeliveryCount,
      staffRows: [...staffRows].sort((a, b) => b.revenue - a.revenue),
      activeStaffCount:
        division === 'Beauty Parlour'
          ? beautySpecialists.filter((s) => s.isActive).length
          : staff.filter((s) => s.status === 'Active').length,
      totalStaffCount: division === 'Beauty Parlour' ? beautySpecialists.length : staff.length,
    };
  }, [
    orders,
    products,
    settlements,
    staff,
    attendanceRecords,
    beautyBookings,
    beautySpecialists,
    division,
    dateRange,
    customFrom,
    customTo,
  ]);

  const viewSpec = useMemo(() => {
    if (subPage === 'courier_report') {
      const kpis: KpiCardItem[] = [
        {
          label: isBn ? 'মোট / পেন্ডিং শিপমেন্ট' : 'Total / Pending Shipments',
          value: `${data.totalParcels} / ${data.totalPending}`,
          tone: 'sky',
        },
        {
          label: isBn ? 'ডেলিভার্ড / রিটার্ন / বাতিল' : 'Delivered / Returned / Cancelled',
          value: `${data.totalDelivered} / ${data.totalReturned} / ${data.totalCancelled}`,
          sublabel: `${isBn ? 'সফলতা:' : 'Success:'} ${formatPct(data.successRate)} · ${isBn ? 'রিটার্ন:' : 'Return:'} ${formatPct(
            data.returnRate
          )}`,
          tone: 'emerald',
        },
        {
          label: isBn ? 'COD সংগ্রহ / বকেয়া' : 'COD Collected / Pending',
          value: `${formatMoney(data.codCollectedTotal)} / ${formatMoney(data.codPendingTotal)}`,
          sublabel: `${isBn ? 'কুরিয়ার চার্জ:' : 'Charges:'} ${formatMoney(data.courierChargesTotal)}`,
          tone: 'pink',
        },
        {
          label: isBn ? 'গড় ডেলিভারি ও লেট' : 'Avg Delivery Time & Late',
          value: `${data.avgDhakaDays} / ${data.avgOutsideDays}`,
          sublabel: `Dhaka / Outside · ${isBn ? 'লেট:' : 'Late:'} ${data.lateDeliveryCount}`,
          tone: 'amber',
        },
      ];
      const columns = [
        { key: 'courier', label: isBn ? 'কুরিয়ার' : 'Courier' },
        { key: 'total', label: isBn ? 'মোট' : 'Shipments', align: 'right' as const },
        { key: 'delivered', label: isBn ? 'ডেলিভার্ড' : 'Delivered', align: 'right' as const },
        { key: 'returned', label: isBn ? 'রিটার্ন' : 'Returned', align: 'right' as const },
        { key: 'cancelled', label: isBn ? 'বাতিল' : 'Cancelled', align: 'right' as const },
        { key: 'successRate', label: isBn ? 'সফলতা %' : 'Success %', align: 'right' as const },
        { key: 'avgTime', label: isBn ? 'গড় সময়' : 'Avg Time', align: 'right' as const },
        { key: 'codCollected', label: isBn ? 'COD সংগ্রহ' : 'COD Coll.', align: 'right' as const },
        { key: 'charges', label: isBn ? 'চার্জ' : 'Charges', align: 'right' as const },
      ];
      const rows = data.courierList.map((c) => ({
        courier: c.courier,
        total: c.total,
        delivered: c.delivered,
        returned: c.returned,
        cancelled: c.cancelled,
        successRate: formatPct(c.total > 0 ? (c.delivered / c.total) * 100 : 0),
        avgTime: c.deliveryHoursCount > 0 ? `${(c.deliveryHoursSum / c.deliveryHoursCount).toFixed(1)}d` : '—',
        codCollected: formatMoney(c.codCollected),
        charges: formatMoney(c.charges),
      }));
      return {
        titleEn: `Courier & Delivery Time Report (${division})`,
        titleBn: `কুরিয়ার ও ডেলিভারি সময় রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    const totalOrdersHandled = data.staffRows.reduce((s, r) => s + r.orders, 0);
    const totalRevHandled = data.staffRows.reduce((s, r) => s + r.revenue, 0);
    const kpis: KpiCardItem[] = [
      {
        label: isBn ? 'মোট / সক্রিয় স্টাফ' : 'Total / Active Staff',
        value: `${data.totalStaffCount} / ${data.activeStaffCount}`,
      },
      {
        label: isBn ? 'স্টাফ হ্যান্ডেলড অর্ডার' : 'Handled Orders / Bookings',
        value: String(totalOrdersHandled),
        tone: 'sky',
      },
      {
        label: isBn ? 'স্টাফ মোট বিক্রয়' : 'Staff Handled Revenue',
        value: formatMoney(totalRevHandled),
        tone: 'emerald',
      },
      {
        label: isBn ? 'শীর্ষ পারফরমার' : 'Top Performer',
        value: data.staffRows[0]?.name || '—',
        sublabel: data.staffRows[0] ? `${formatMoney(data.staffRows[0].revenue)} · ${data.staffRows[0].orders} orders` : undefined,
        tone: 'pink',
      },
    ];
    const columns = [
      { key: 'name', label: isBn ? 'স্টাফের নাম' : 'Staff Name' },
      { key: 'role', label: isBn ? 'পদবি' : 'Role / Specialty' },
      { key: 'orders', label: isBn ? 'অর্ডার/বুকিং' : 'Orders', align: 'right' as const },
      { key: 'delivered', label: isBn ? 'সম্পন্ন' : 'Completed', align: 'right' as const },
      { key: 'customers', label: isBn ? 'কাস্টমার' : 'Customers', align: 'right' as const },
      { key: 'conversion', label: isBn ? 'কনভার্শন %' : 'Conversion %', align: 'right' as const },
      { key: 'attendance', label: isBn ? 'উপস্থিতি' : 'Attendance', align: 'right' as const },
      { key: 'revenue', label: isBn ? 'মোট বিক্রয়' : 'Revenue', align: 'right' as const },
    ];
    const rows = data.staffRows.map((st) => ({
      name: st.name,
      role: st.role,
      orders: st.orders,
      delivered: st.delivered,
      customers: st.customers,
      conversion: formatPct(st.conversion),
      attendance: st.attendance,
      revenue: formatMoney(st.revenue),
    }));
    return {
      titleEn: `Staff Performance Report (${division})`,
      titleBn: `স্টাফ পারফরম্যান্স রিপোর্ট (${division})`,
      kpis,
      columns,
      rows,
    };
  }, [subPage, data, division, isBn]);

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
          { id: 'courier_report', labelEn: 'Courier Report', labelBn: 'কুরিয়ার রিপোর্ট', icon: Truck },
          { id: 'staff_performance', labelEn: 'Staff Performance Report', labelBn: 'স্টাফ পারফরম্যান্স রিপোর্ট', icon: UsersRound },
        ]}
        activeTab={subPage}
        onChange={setSubPage}
        isBn={isBn}
      />

      <ReportKpiGrid items={viewSpec.kpis} cols={4} />

      {subPage === 'courier_report' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportBarChart
            title={isBn ? 'কুরিয়ার পারফরম্যান্স তুলনা (ডেলিভার্ড বনাম রিটার্ন)' : 'Courier Performance (Delivered vs Returned)'}
            items={data.courierList.map((c) => ({
              label: c.courier.slice(0, 14),
              value: c.delivered,
              secondaryValue: c.returned + c.cancelled,
            }))}
            primaryLabel={isBn ? 'ডেলিভার্ড' : 'Delivered'}
            secondaryLabel={isBn ? 'রিটার্ন/বাতিল' : 'Returned/Cancelled'}
            valuePrefix=""
            primaryColor="#0F766E"
            secondaryColor="#DC2626"
          />
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#9D174D]" />
              <span>{isBn ? 'ডেলিভারি সময় বিশ্লেষণ (ঢাকা বনাম ঢাকার বাইরে)' : 'Delivery Time Analysis (Dhaka vs Outside Dhaka)'}</span>
            </h3>
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'ঢাকা গড় সময়' : 'Dhaka Avg Time'}
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--admin-text)] mt-1">
                  {data.avgDhakaDays}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'ঢাকার বাইরে গড় সময়' : 'Outside Dhaka Avg'}
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--admin-text)] mt-1">
                  {data.avgOutsideDays}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'লেট ডেলিভারি' : 'Late Deliveries'}
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                  {data.lateDeliveryCount}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn
                ? 'কুরিয়ার শিপমেন্টের প্রকৃত প্রেরণ ও ডেলিভারি টাইমস্ট্যাম্প থেকে গড় ডেলিভারি সময় হিসাব করা হয়েছে।'
                : 'Calculated from live parcel dispatch-to-delivery timestamps and expected delivery dates.'}
            </p>
          </div>
        </div>
      ) : (
        <ReportBarChart
          title={isBn ? `স্টাফ পারফরম্যান্স তুলনা (${division})` : `Staff Performance Comparison (${division})`}
          items={data.staffRows.slice(0, 10).map((s) => ({ label: s.name.slice(0, 14), value: s.revenue }))}
          primaryLabel={isBn ? 'মোট বিক্রয় (৳)' : 'Revenue Handled'}
          primaryColor="#9D174D"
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
