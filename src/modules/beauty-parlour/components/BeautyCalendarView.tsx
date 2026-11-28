import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBranch,
  BeautySpecialist,
  CrmCustomer,
} from '../../../types';
import {
  computeAvailableSlots,
  getBranchHoursForDate,
  getTodayIsoDate,
  ACTIVE_BOOKING_STATUSES,
} from '../../../services/beauty/slotEngine';
import { formatIsoDateLocal, beautyStatusBadgeClass } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import { BeautyBookingDetailModal } from './BeautyBookingDetailModal';
import {
  Ban,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LockOpen,
  Plus,
  X,
} from 'lucide-react';

interface BeautyCalendarViewProps {
  bookings: BeautyBooking[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  customers: CrmCustomer[];
  initialBranchId?: string;
  initialDate?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onToggleBlockedSlot: (payload: Record<string, any>) => Promise<{ ok: boolean; error?: string }>;
  onBookingAction: (bookingId: string, payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onOpenNewBookingAtSlot: (prefill: { date: string; startTime: string; branchId: string }) => void;
  onNavigate?: (pageId: string) => void;
}

type CalendarMode = 'daily' | 'weekly' | 'monthly' | 'staff' | 'branch';

export const BeautyCalendarView: React.FC<BeautyCalendarViewProps> = ({
  bookings,
  branches,
  specialists,
  customers,
  initialBranchId,
  initialDate,
  userRole,
  staffGrantedPermissions,
  lang,
  onToggleBlockedSlot,
  onBookingAction,
  onOpenNewBookingAtSlot,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const canManageSlots = permissionService.hasPermission(
    userRole,
    'beauty.calendar.manage_slots',
    staffGrantedPermissions
  );

  const [mode, setMode] = useState<CalendarMode>('daily');
  const [selectedDate, setSelectedDate] = useState(initialDate || getTodayIsoDate());
  const [branchId, setBranchId] = useState(initialBranchId || branches[0]?.id || 'branch-banani');
  const [staffId, setStaffId] = useState<string>('all');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [blockModal, setBlockModal] = useState<{
    date: string;
    startTime: string;
    endTime: string;
    staffId: string;
    reason: string;
  } | null>(null);

  const branch = branches.find((b) => b.id === branchId) || branches[0];
  const branchHours = branch ? getBranchHoursForDate(branch, selectedDate) : { closed: true, open: '10:00', close: '21:00' };

  const slotComputation = useMemo(() => {
    if (!branch) return null;
    return computeAvailableSlots({
      branch,
      specialists,
      existingBookings: bookings,
      date: selectedDate,
      totalDurationMinutes: 60,
      preferredStaffId: staffId === 'all' ? undefined : staffId,
    });
  }, [branch, specialists, bookings, selectedDate, staffId]);

  const dayBookings = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.date === selectedDate &&
            (mode === 'branch' || b.branchId === branchId) &&
            (staffId === 'all' || b.assignedStaffId === staffId)
        )
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [bookings, selectedDate, branchId, staffId, mode]
  );

  const activeDayBookings = dayBookings.filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));

  const shiftDate = (days: number) => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    dt.setDate(dt.getDate() + days);
    setSelectedDate(formatIsoDateLocal(dt));
  };

  // Weekly 7 days starting at selectedDate's week (Sunday-Saturday)
  const weekDates = useMemo(() => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    const day = dt.getDay();
    const start = new Date(dt.getTime() - day * 86400000);
    return Array.from({ length: 7 }, (_, i) => formatIsoDateLocal(new Date(start.getTime() + i * 86400000)));
  }, [selectedDate]);

  // Monthly grid for selectedDate's month
  const monthGrid = useMemo(() => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const first = new Date(y, m, 1);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: (string | null)[] = Array(first.getDay()).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [selectedDate]);

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) || null;
  const branchStaff = specialists.filter((sp) => sp.branchIds.includes(branchId));

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি পার্লার বুকিং ক্যালেন্ডার' : 'Beauty Booking Calendar & Slots'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'দৈনিক/সাপ্তাহিক/মাসিক স্লট, স্টাফ শিফট, শাখা ক্যাপাসিটি এবং স্লট ব্লক/আনব্লক'
              : 'Live Daily, Weekly, Monthly, Staff & Branch calendars with real-time slot blocking'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'staff', label: 'Staff Calendar' },
                { id: 'branch', label: 'Branch Calendar' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  mode === m.id
                    ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold'
                    : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nameEn}
              </option>
            ))}
          </select>

          <select
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="all">All Branch Staff</option>
            {branchStaff.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Date Navigation & Branch Day Status */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftDate(-1)}
            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold"
          />
          <button
            type="button"
            onClick={() => shiftDate(1)}
            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(getTodayIsoDate())}
            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {branchHours.closed ? (
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 border border-rose-500/30 font-bold">
              Closed: {branchHours.reason}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 font-bold font-mono">
              Open {branchHours.open}–{branchHours.close} · Max Capacity {branch?.maxConcurrentBookings || 1}/slot · Active {activeDayBookings.length}
            </span>
          )}
          {canManageSlots && (
            <button
              type="button"
              onClick={() =>
                setBlockModal({
                  date: selectedDate,
                  startTime: '14:00',
                  endTime: '15:00',
                  staffId: staffId === 'all' ? '' : staffId,
                  reason: 'Maintenance / Break',
                })
              }
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Block Slot</span>
            </button>
          )}
        </div>
      </div>

      {/* Blocked Slots List for Selected Date */}
      {(branch?.blockedSlots || []).filter((bl) => bl.date === selectedDate).length > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-rose-600">Blocked Slots ({selectedDate}):</span>
          {(branch?.blockedSlots || [])
            .filter((bl) => bl.date === selectedDate)
            .map((bl) => {
              const spName = bl.staffId
                ? specialists.find((s) => s.id === bl.staffId)?.nameEn || bl.staffId
                : 'Entire Branch';
              return (
                <span
                  key={bl.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-rose-500/30 font-mono text-[11px]"
                >
                  <span>
                    {bl.startTime}–{bl.endTime} ({spName}: {bl.reason || 'Blocked'})
                  </span>
                  {canManageSlots && (
                    <button
                      type="button"
                      onClick={() => onToggleBlockedSlot({ action: 'unblock', branchId, blockId: bl.id })}
                      className="text-emerald-600 hover:underline font-sans font-bold flex items-center gap-0.5 cursor-pointer"
                    >
                      <LockOpen className="w-3 h-3" />
                      Unblock
                    </button>
                  )}
                </span>
              );
            })}
        </div>
      )}

      {/* DAILY VIEW */}
      {mode === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Slot Availability Grid */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-[var(--admin-text)]">
              Time Slots ({selectedDate}) — Click open slot to book
            </div>
            {slotComputation && slotComputation.slots.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 text-xs">
                {slotComputation.slots.map((sl) => (
                  <button
                    key={sl.time}
                    type="button"
                    disabled={!sl.available}
                    onClick={() => onOpenNewBookingAtSlot({ date: selectedDate, startTime: sl.time, branchId })}
                    className={`p-2 rounded-xl border text-left transition-colors ${
                      sl.available
                        ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-[#EC4899] cursor-pointer'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="font-mono font-bold text-[var(--admin-text)]">{sl.time}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                      {sl.available ? `${sl.availableStaffIds.length} staff free` : sl.reason}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                {slotComputation?.reason || 'No open slots on this date.'}
              </div>
            )}
          </div>

          {/* Scheduled Bookings for Day */}
          <div className="lg:col-span-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[var(--admin-text)]">
                Scheduled Appointments ({dayBookings.length})
              </div>
              <button
                type="button"
                onClick={() => onOpenNewBookingAtSlot({ date: selectedDate, startTime: '', branchId })}
                className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Booking</span>
              </button>
            </div>
            <div className="space-y-2">
              {dayBookings.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">
                  No appointments scheduled for {selectedDate}.
                </div>
              ) : (
                dayBookings.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBookingId(b.id)}
                    className="p-3 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#F9A8D4] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#831843]">
                          {b.startTime}–{b.endTime}
                        </span>
                        <span className="font-bold text-[var(--admin-text)]">{b.customerName}</span>
                        <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                          ({b.bookingNumber})
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--admin-soft-text)] mt-0.5">
                        {b.packageNameEn || (b.serviceSnapshots || []).map((s) => s.nameEn).join(', ')} ·{' '}
                        <strong>{b.assignedStaffNameEn || 'Auto'}</strong>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(b.status)}`}>
                      {b.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* WEEKLY VIEW */}
      {mode === 'weekly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs">
          {weekDates.map((dIso) => {
            const list = bookings.filter((b) => b.date === dIso && b.branchId === branchId);
            const hrs = branch ? getBranchHoursForDate(branch, dIso) : { closed: true, reason: '' };
            return (
              <div
                key={dIso}
                onClick={() => {
                  setSelectedDate(dIso);
                  setMode('daily');
                }}
                className={`p-3 rounded-2xl border cursor-pointer space-y-2 ${
                  dIso === selectedDate
                    ? 'bg-[#FDF2F8]/30 border-[#F9A8D4]'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                }`}
              >
                <div className="font-mono font-bold text-[var(--admin-text)]">{dIso}</div>
                <div className="text-[10px] text-[var(--admin-text-muted)]">
                  {hrs.closed ? hrs.reason || 'Closed' : `${list.length} bookings`}
                </div>
                <div className="space-y-1">
                  {list.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBookingId(b.id);
                      }}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] truncate"
                    >
                      <span className="font-mono font-bold text-[#831843]">{b.startTime}</span> {b.customerName}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTHLY VIEW */}
      {mode === 'monthly' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4">
          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2 text-xs">
            {monthGrid.map((dIso, i) => {
              if (!dIso) return <div key={`empty-${i}`} className="h-20" />;
              const count = bookings.filter((b) => b.date === dIso && b.branchId === branchId).length;
              const hrs = branch ? getBranchHoursForDate(branch, dIso) : { closed: false };
              return (
                <button
                  key={dIso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dIso);
                    setMode('daily');
                  }}
                  className={`h-20 p-2 rounded-xl border text-left flex flex-col justify-between cursor-pointer ${
                    dIso === selectedDate
                      ? 'border-[#EC4899] bg-[#FDF2F8]/30'
                      : hrs.closed
                      ? 'border-rose-500/20 bg-rose-500/5'
                      : 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
                  }`}
                >
                  <span className="font-mono font-bold text-[var(--admin-text)]">{Number(dIso.slice(-2))}</span>
                  <span className="text-[10px] font-semibold text-[#831843]">
                    {hrs.closed ? 'Closed' : count > 0 ? `${count} appts` : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STAFF CALENDAR VIEW */}
      {mode === 'staff' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {branchStaff.map((sp) => {
            const dow = new Date(`${selectedDate}T00:00:00`).getDay();
            const shift = sp.workingHours.find((s) => s.day === dow);
            const spBookings = bookings.filter(
              (b) => b.date === selectedDate && b.branchId === branchId && b.assignedStaffId === sp.id
            );
            return (
              <div
                key={sp.id}
                className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{sp.nameEn}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{sp.designationEn}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[10px]">
                    {shift && !shift.off
                      ? `${shift.open}–${shift.close}${shift.breakStart ? ` (Brk ${shift.breakStart})` : ''}`
                      : 'Off Day'}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {spBookings.length === 0 ? (
                    <div className="text-[11px] text-[var(--admin-text-muted)]">No bookings assigned today</div>
                  ) : (
                    spBookings.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBookingId(b.id)}
                        className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between items-center cursor-pointer"
                      >
                        <div>
                          <div className="font-mono font-bold text-[#831843]">
                            {b.startTime}–{b.endTime}
                          </div>
                          <div>{b.customerName}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(b.status)}`}>
                          {b.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BRANCH CALENDAR VIEW */}
      {mode === 'branch' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {branches.map((br) => {
            const hrs = getBranchHoursForDate(br, selectedDate);
            const brBookings = bookings.filter((b) => b.date === selectedDate && b.branchId === br.id);
            return (
              <div
                key={br.id}
                className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-[var(--admin-text)]">{br.nameEn}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {hrs.closed ? `Closed: ${hrs.reason}` : `Hours: ${hrs.open}–${hrs.close} · Max ${br.maxConcurrentBookings}/slot`}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-[#831843]">{brBookings.length} bookings</span>
                </div>
                <div className="space-y-1.5">
                  {brBookings.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => setSelectedBookingId(b.id)}
                      className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between items-center cursor-pointer"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#831843] mr-2">
                          {b.startTime}–{b.endTime}
                        </span>
                        <span className="font-semibold">{b.customerName}</span>
                        <span className="text-[10px] text-[var(--admin-text-muted)] ml-2">
                          ({b.assignedStaffNameEn || 'Auto'})
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(b.status)}`}>
                        {b.status}
                      </span>
                    </div>
                  ))}
                  {brBookings.length === 0 && (
                    <div className="text-[var(--admin-text-muted)] py-4 text-center">No bookings on {selectedDate}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Block Slot Modal */}
      {blockModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">Block Time Slot</h4>
              <button type="button" onClick={() => setBlockModal(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="font-semibold">Date</label>
                <input
                  type="date"
                  value={blockModal.date}
                  onChange={(e) => setBlockModal({ ...blockModal, date: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Start Time</label>
                <input
                  type="time"
                  value={blockModal.startTime}
                  onChange={(e) => setBlockModal({ ...blockModal, startTime: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">End Time</label>
                <input
                  type="time"
                  value={blockModal.endTime}
                  onChange={(e) => setBlockModal({ ...blockModal, endTime: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="col-span-2">
                <label className="font-semibold">Scope (Branch or Specific Staff)</label>
                <select
                  value={blockModal.staffId}
                  onChange={(e) => setBlockModal({ ...blockModal, staffId: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="">Entire Branch ({branch?.nameEn})</option>
                  {branchStaff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="font-semibold">Reason</label>
                <input
                  value={blockModal.reason}
                  onChange={(e) => setBlockModal({ ...blockModal, reason: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockModal(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onToggleBlockedSlot({
                    action: 'block',
                    branchId,
                    date: blockModal.date,
                    startTime: blockModal.startTime,
                    endTime: blockModal.endTime,
                    staffId: blockModal.staffId || undefined,
                    reason: blockModal.reason,
                  });
                  setBlockModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer"
              >
                Block Slot
              </button>
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
};
