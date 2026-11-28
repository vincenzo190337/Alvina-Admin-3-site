import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceAddon,
  BeautyServiceCategory,
  BeautySpecialist,
  CrmCustomer,
} from '../../../types';
import { computeAvailableSlots, getTodayIsoDate } from '../../../services/beauty/slotEngine';
import { beautyPaymentBadgeClass, beautyStatusBadgeClass } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import { exportRowsToCsv, exportRowsToXlsx } from '../../customers/utils/crmUtils';
import { BeautyBookingDetailModal } from './BeautyBookingDetailModal';
import {
  ClipboardList,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  X,
} from 'lucide-react';

interface BeautyBookingsViewProps {
  bookings: BeautyBooking[];
  branches: BeautyBranch[];
  services: BeautyService[];
  categories: BeautyServiceCategory[];
  packages: BeautyPackage[];
  addons: BeautyServiceAddon[];
  specialists: BeautySpecialist[];
  customers: CrmCustomer[];
  initialTab?: string;
  initialSelectedBookingId?: string;
  initialBranchId?: string;
  initialStaffId?: string;
  initialNewBookingPrefill?: { date?: string; startTime?: string; branchId?: string } | null;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onCreateBooking: (payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onBookingAction: (bookingId: string, payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const BOOKING_TABS = [
  { id: 'all', label: 'All Bookings' },
  { id: 'Requested', label: 'New Requests' },
  { id: 'Pending', label: 'Pending' },
  { id: 'Confirmed', label: 'Confirmed' },
  { id: 'Rescheduled', label: 'Rescheduled' },
  { id: 'Checked In', label: 'Checked In' },
  { id: 'In Progress', label: 'In Progress' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Cancelled', label: 'Cancelled' },
  { id: 'No Show', label: 'No Show' },
  { id: 'Pending Payment', label: 'Pending Payment' },
  { id: 'Paid', label: 'Paid' },
  { id: 'Partially Paid', label: 'Partially Paid' },
  { id: 'Refunded', label: 'Refunded' },
];

export const BeautyBookingsView: React.FC<BeautyBookingsViewProps> = ({
  bookings,
  branches,
  services,
  categories,
  packages,
  addons,
  specialists,
  customers,
  initialTab,
  initialSelectedBookingId,
  initialBranchId,
  initialStaffId,
  initialNewBookingPrefill,
  userRole,
  staffGrantedPermissions,
  lang,
  onCreateBooking,
  onBookingAction,
  onNavigate,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'beauty.bookings.create', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState(initialTab || 'all');
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(initialBranchId || 'all');
  const [staffFilter, setStaffFilter] = useState(initialStaffId || 'all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(initialSelectedBookingId || null);
  const [showCreateModal, setShowCreateModal] = useState(Boolean(initialNewBookingPrefill));

  // New Booking Modal state (Strictly In-Parlour)
  const [nbType, setNbType] = useState<'service' | 'package'>('service');
  const [nbBranchId, setNbBranchId] = useState(initialNewBookingPrefill?.branchId || branches[0]?.id || 'branch-banani');
  const [nbServiceIds, setNbServiceIds] = useState<string[]>(services[0] ? [services[0].id] : []);
  const [nbPackageId, setNbPackageId] = useState(packages[0]?.id || '');
  const [nbAddonIds, setNbAddonIds] = useState<string[]>([]);
  const [nbStaffId, setNbStaffId] = useState('any');
  const [nbDate, setNbDate] = useState(initialNewBookingPrefill?.date || getTodayIsoDate());
  const [nbStartTime, setNbStartTime] = useState(initialNewBookingPrefill?.startTime || '');
  const [nbName, setNbName] = useState('');
  const [nbPhone, setNbPhone] = useState('');
  const [nbEmail, setNbEmail] = useState('');
  const [nbSource, setNbSource] = useState<'Admin' | 'Phone' | 'Walk-in'>('Walk-in');
  const [nbPayOption, setNbPayOption] = useState<'pay_at_parlour' | 'advance' | 'full'>('pay_at_parlour');
  const [nbPayMethod, setNbPayMethod] = useState<'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank'>('Cash');
  const [nbPaidAmount, setNbPaidAmount] = useState<number>(0);
  const [nbNote, setNbNote] = useState('');
  const [creating, setCreating] = useState(false);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...bookings]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .filter((b) => {
        if (activeTab !== 'all') {
          if (activeTab === 'Pending') {
            if (b.status !== 'Requested') return false;
          } else if (['Pending Payment', 'Paid', 'Partially Paid', 'Refunded'].includes(activeTab)) {
            if (b.paymentStatus !== activeTab) return false;
          } else if (b.status !== activeTab) {
            return false;
          }
        }
        if (branchFilter !== 'all' && b.branchId !== branchFilter) return false;
        if (staffFilter !== 'all' && b.assignedStaffId !== staffFilter) return false;
        if (serviceFilter !== 'all' && !(b.serviceIds || []).includes(serviceFilter)) return false;
        if (categoryFilter !== 'all') {
          const matchesCat = (b.serviceIds || []).some(
            (sid) => services.find((s) => s.id === sid)?.categoryId === categoryFilter
          );
          if (!matchesCat) return false;
        }
        if (sourceFilter !== 'all' && (b.source || 'Website') !== sourceFilter) return false;
        if (dateFilter && b.date !== dateFilter) return false;
        if (q) {
          return (
            b.bookingNumber.toLowerCase().includes(q) ||
            b.customerName.toLowerCase().includes(q) ||
            b.customerPhone.toLowerCase().includes(q) ||
            (b.serviceSnapshots || []).some((s) => s.nameEn.toLowerCase().includes(q))
          );
        }
        return true;
      });
  }, [
    bookings,
    activeTab,
    branchFilter,
    staffFilter,
    serviceFilter,
    categoryFilter,
    sourceFilter,
    dateFilter,
    search,
    services,
  ]);

  // Compute slots for New Booking Modal
  const nbDurationAndPrice = useMemo(() => {
    let baseDuration = 60;
    let basePrice = 0;
    if (nbType === 'package') {
      const pkg = packages.find((p) => p.id === nbPackageId);
      baseDuration = pkg?.totalDurationMinutes || 90;
      basePrice = pkg?.packagePrice || 0;
    } else {
      const chosen = services.filter((s) => nbServiceIds.includes(s.id));
      baseDuration = chosen.reduce((s, x) => s + x.durationMinutes, 0) || 60;
      basePrice = chosen.reduce((s, x) => s + x.price, 0);
    }
    const addonObjs = addons.filter((a) => nbAddonIds.includes(a.id));
    const addonTotal = addonObjs.reduce((s, a) => s + a.price, 0);
    const addonMin = addonObjs.reduce((s, a) => s + a.durationMinutes, 0);
    return {
      totalDuration: baseDuration + addonMin,
      totalPrice: basePrice + addonTotal,
    };
  }, [nbType, nbPackageId, nbServiceIds, nbAddonIds, packages, services, addons]);

  const nbSlotResult = useMemo(() => {
    const br = branches.find((b) => b.id === nbBranchId);
    if (!br || !nbDate) return null;
    return computeAvailableSlots({
      branch: br,
      specialists,
      existingBookings: bookings,
      date: nbDate,
      totalDurationMinutes: nbDurationAndPrice.totalDuration,
      preferredStaffId: nbStaffId === 'any' ? undefined : nbStaffId,
    });
  }, [branches, nbBranchId, specialists, bookings, nbDate, nbDurationAndPrice.totalDuration, nbStaffId]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nbName.trim() || !nbPhone.trim() || !nbStartTime) {
      onNotify?.('error', 'Customer name, phone, and an available time slot are required.');
      return;
    }
    setCreating(true);
    try {
      const res = await onCreateBooking({
        bookingType: nbType,
        serviceLocation: 'in_parlour',
        branchId: nbBranchId,
        serviceIds: nbType === 'service' ? nbServiceIds : undefined,
        packageId: nbType === 'package' ? nbPackageId : undefined,
        addonIds: nbAddonIds,
        staffSelectionType: nbStaffId === 'any' ? 'any_available' : 'preferred',
        preferredStaffId: nbStaffId === 'any' ? undefined : nbStaffId,
        date: nbDate,
        startTime: nbStartTime,
        customerName: nbName.trim(),
        customerPhone: nbPhone.trim(),
        customerEmail: nbEmail.trim() || undefined,
        source: nbSource,
        specialNotes: nbNote.trim() || undefined,
        paymentOption: nbPayOption,
        paymentMethod: nbPayOption === 'pay_at_parlour' ? 'Pay at Parlour' : nbPayMethod,
        paidAmount: nbPayOption === 'full' ? nbDurationAndPrice.totalPrice : nbPayOption === 'advance' ? nbPaidAmount : 0,
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNbName('');
        setNbPhone('');
        setNbNote('');
      }
    } finally {
      setCreating(false);
    }
  };

  const exportColumns = [
    { key: 'bookingNumber', label: 'Booking ID' },
    { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time' },
    { key: 'customer', label: 'Customer' },
    { key: 'phone', label: 'Phone' },
    { key: 'services', label: 'Services' },
    { key: 'branch', label: 'Branch' },
    { key: 'staff', label: 'Staff' },
    { key: 'status', label: 'Status' },
    { key: 'payment', label: 'Payment Status' },
    { key: 'total', label: 'Total (BDT)', align: 'right' as const },
  ];

  const exportRows = filteredBookings.map((b) => ({
    bookingNumber: b.bookingNumber,
    date: b.date,
    time: `${b.startTime}-${b.endTime}`,
    customer: b.customerName,
    phone: b.customerPhone,
    services: b.packageNameEn || (b.serviceSnapshots || []).map((s) => s.nameEn).join(', '),
    branch: b.branchNameEn,
    staff: b.assignedStaffNameEn || 'Auto',
    status: b.status,
    payment: b.paymentStatus,
    total: b.totalAmount,
  }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি পার্লার বুকিং ম্যানেজমেন্ট' : 'Beauty Parlour Bookings'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ইন-পার্লার অ্যাপয়েন্টমেন্ট অনুমোদন, চেক-ইন, রিশিডিউল, স্টাফ অ্যাসাইন ও পেমেন্ট সংগ্রহ'
              : 'Manage in-parlour appointment requests, check-ins, live rescheduling, staff assignments, and deposits'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportRowsToCsv(`beauty_bookings_${getTodayIsoDate()}.csv`, exportColumns, exportRows)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportRowsToXlsx(`beauty_bookings_${getTodayIsoDate()}.xlsx`, 'Beauty Bookings', exportColumns, exportRows)
            }
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            <span>Excel</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন ইন-পার্লার বুকিং' : 'New In-Parlour Booking'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 14 Tabs + Filters */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {BOOKING_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2 text-xs">
          <div className="relative xl:col-span-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'বুকিং আইডি, নাম, ফোন...' : 'Booking ID, customer, phone...'}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nameEn}
              </option>
            ))}
          </select>
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="all">All Staff</option>
            {specialists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameEn}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn}
              </option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="all">All Sources</option>
            <option value="Website">Website</option>
            <option value="Admin">Admin</option>
            <option value="Phone">Phone</option>
            <option value="Walk-in">Walk-in</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Booking ID</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Services / Package</th>
                <th className="p-3">Schedule</th>
                <th className="p-3">Branch & Staff</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Payment</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                    No bookings found for current filter.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => setSelectedBookingId(b.id)}
                    className="hover:bg-[var(--admin-surface-alt)] cursor-pointer transition-colors"
                  >
                    <td className="p-3">
                      <div className="font-mono font-bold text-[#831843]">{b.bookingNumber}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{b.source || 'Website'}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[var(--admin-text)]">{b.customerName}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{b.customerPhone}</div>
                    </td>
                    <td className="p-3 max-w-[200px] truncate">
                      {b.packageNameEn || (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ')}
                    </td>
                    <td className="p-3 font-mono">
                      <div>{b.date}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {b.startTime}–{b.endTime}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-[var(--admin-text)]">{b.branchNameEn}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {b.assignedStaffNameEn || 'Auto Specialist'}
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono">
                      <div className="font-bold">৳{b.totalAmount.toLocaleString()}</div>
                      {b.remainingAmount > 0 && (
                        <div className="text-[10px] text-rose-500">Due ৳{b.remainingAmount.toLocaleString()}</div>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(b.status)}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyPaymentBadgeClass(b.paymentStatus)}`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBookingId(b.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <BeautyBookingDetailModal
          booking={selectedBooking}
          allBookings={bookings}
          branches={branches}
          specialists={specialists}
          customers={customers}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
          onClose={() => setSelectedBookingId(null)}
          onAction={onBookingAction}
          onNavigateCrmCustomer={() => onNavigate?.('all_customers')}
        />
      )}

      {/* New In-Parlour Booking Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[90vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  Create In-Parlour Appointment
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Walk-in, Phone, or Admin Desk booking · Strictly In-Parlour
                </p>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold">Customer Name *</label>
                <input
                  required
                  value={nbName}
                  onChange={(e) => setNbName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Customer Phone *</label>
                <input
                  required
                  value={nbPhone}
                  onChange={(e) => setNbPhone(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Booking Source</label>
                <select
                  value={nbSource}
                  onChange={(e) => setNbSource(e.target.value as 'Admin' | 'Phone' | 'Walk-in')}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Phone">Phone</option>
                  <option value="Admin">Admin Desk</option>
                </select>
              </div>
              <div>
                <label className="font-semibold">Parlour Branch</label>
                <select
                  value={nbBranchId}
                  onChange={(e) => setNbBranchId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold">Booking Type</label>
                <select
                  value={nbType}
                  onChange={(e) => setNbType(e.target.value as 'service' | 'package')}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="service">Individual Services</option>
                  <option value="package">Beauty Package</option>
                </select>
              </div>

              <div>
                <label className="font-semibold">Preferred Specialist</label>
                <select
                  value={nbStaffId}
                  onChange={(e) => setNbStaffId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="any">Any Available Specialist</option>
                  {specialists
                    .filter((s) => s.branchIds.includes(nbBranchId))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameEn}
                      </option>
                    ))}
                </select>
              </div>

              <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                {nbType === 'package' ? (
                  <select
                    value={nbPackageId}
                    onChange={(e) => setNbPackageId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameEn} — ৳{p.packagePrice.toLocaleString()} ({p.totalDurationMinutes}m)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {services.map((srv) => {
                      const checked = nbServiceIds.includes(srv.id);
                      return (
                        <label key={srv.id} className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
                          <span className="flex items-center gap-1.5 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setNbServiceIds(
                                  checked ? nbServiceIds.filter((id) => id !== srv.id) : [...nbServiceIds, srv.id]
                                )
                              }
                            />
                            <span className="truncate">{srv.nameEn}</span>
                          </span>
                          <span className="font-mono text-[10px] shrink-0">৳{srv.price}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold">Date *</label>
                <input
                  type="date"
                  required
                  value={nbDate}
                  onChange={(e) => setNbDate(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Available Slot *</label>
                <select
                  required
                  value={nbStartTime}
                  onChange={(e) => setNbStartTime(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="">
                    {nbSlotResult?.dateStatus !== 'open'
                      ? nbSlotResult?.reason || 'No slots'
                      : 'Select available time...'}
                  </option>
                  {(nbSlotResult?.slots || [])
                    .filter((sl) => sl.available)
                    .map((sl) => (
                      <option key={sl.time} value={sl.time}>
                        {sl.time} – {sl.endTime} ({sl.availableStaffIds.length} free)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="font-semibold">Payment Option</label>
                <select
                  value={nbPayOption}
                  onChange={(e) =>
                    setNbPayOption(e.target.value as 'pay_at_parlour' | 'advance' | 'full')
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="pay_at_parlour">Pay at Parlour</option>
                  <option value="advance">Advance Deposit</option>
                  <option value="full">Full Payment Collected</option>
                </select>
              </div>

              {nbPayOption !== 'pay_at_parlour' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold">Method</label>
                    <select
                      value={nbPayMethod}
                      onChange={(e) =>
                        setNbPayMethod(e.target.value as 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank')
                      }
                      className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      <option value="Cash">Cash</option>
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Rocket">Rocket</option>
                      <option value="Bank">Bank</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold">Paid (৳)</label>
                    <input
                      type="number"
                      value={nbPayOption === 'full' ? nbDurationAndPrice.totalPrice : nbPaidAmount}
                      disabled={nbPayOption === 'full'}
                      onChange={(e) => setNbPaidAmount(Number(e.target.value || 0))}
                      className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    />
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="font-semibold">Special Notes</label>
                <input
                  value={nbNote}
                  onChange={(e) => setNbNote(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between">
              <div className="font-mono font-bold text-[#831843]">
                Total: ৳{nbDurationAndPrice.totalPrice.toLocaleString()} · {nbDurationAndPrice.totalDuration} min
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Confirm In-Parlour Booking'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
