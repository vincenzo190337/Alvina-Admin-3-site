import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBookingPaymentRecord,
  BeautyBranch,
  BeautySpecialist,
  CrmCustomer,
} from '../../../types';
import { computeAvailableSlots } from '../../../services/beauty/slotEngine';
import { beautyPaymentBadgeClass, beautyStatusBadgeClass } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  CalendarClock,
  CheckCircle2,
  CreditCard,
  MapPin,
  Printer,
  RotateCcw,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';

interface BeautyBookingDetailModalProps {
  booking: BeautyBooking;
  allBookings: BeautyBooking[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  customers: CrmCustomer[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onClose: () => void;
  onAction: (
    bookingId: string,
    payload: Record<string, any>
  ) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onNavigateCrmCustomer?: () => void;
}

export const BeautyBookingDetailModal: React.FC<BeautyBookingDetailModalProps> = ({
  booking,
  allBookings,
  branches,
  specialists,
  customers,
  userRole,
  staffGrantedPermissions,
  lang,
  onClose,
  onAction,
  onNavigateCrmCustomer,
}) => {
  const isBn = lang === 'bn';
  const canConfirm = permissionService.hasPermission(userRole, 'beauty.bookings.confirm', staffGrantedPermissions);
  const canReject = permissionService.hasPermission(userRole, 'beauty.bookings.reject', staffGrantedPermissions);
  const canCancel = permissionService.hasPermission(userRole, 'beauty.bookings.cancel', staffGrantedPermissions);
  const canCheckIn = permissionService.hasPermission(userRole, 'beauty.bookings.checkin', staffGrantedPermissions);
  const canComplete = permissionService.hasPermission(userRole, 'beauty.bookings.complete', staffGrantedPermissions);
  const canNoShow = permissionService.hasPermission(userRole, 'beauty.bookings.no_show', staffGrantedPermissions);
  const canReschedule = permissionService.hasPermission(userRole, 'beauty.bookings.reschedule', staffGrantedPermissions);
  const canAssignStaff = permissionService.hasPermission(userRole, 'beauty.bookings.assign_staff', staffGrantedPermissions);
  const canPayment = permissionService.hasPermission(userRole, 'beauty.bookings.payment', staffGrantedPermissions);
  const canRefund = permissionService.hasPermission(userRole, 'beauty.bookings.refund', staffGrantedPermissions);

  const [busy, setBusy] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState(booking.assignedStaffId || '');
  const [selectedBranchId, setSelectedBranchId] = useState(booking.branchId);
  const [chairOrRoom, setChairOrRoom] = useState(booking.chairOrRoom || '');
  const [adminNote, setAdminNote] = useState(booking.adminNote || '');
  const [staffNote, setStaffNote] = useState(booking.staffNote || '');

  // Payment / Refund states
  const [payAmount, setPayAmount] = useState<number>(Math.max(0, Number(booking.remainingAmount || 0)));
  const [payMethod, setPayMethod] = useState<BeautyBookingPaymentRecord['method']>('Cash');
  const [payTrxId, setPayTrxId] = useState('');
  const [refundAmount, setRefundAmount] = useState<number>(Number(booking.paidAmount || 0));
  const [reasonText, setReasonText] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);

  // Reschedule panel
  const [showReschedule, setShowReschedule] = useState(false);
  const [reschDate, setReschDate] = useState(booking.date);
  const [reschTime, setReschTime] = useState(booking.startTime);

  const crmCustomer = useMemo(() => {
    const ph = (booking.customerPhone || '').replace(/\D/g, '').slice(-10);
    return customers.find((c) => (c.phone || '').replace(/\D/g, '').slice(-10) === ph);
  }, [customers, booking.customerPhone]);

  const customerHistoryCount = useMemo(
    () => allBookings.filter((b) => b.customerPhone === booking.customerPhone).length,
    [allBookings, booking.customerPhone]
  );

  const reschSlots = useMemo(() => {
    if (!showReschedule) return [];
    const br = branches.find((b) => b.id === booking.branchId);
    if (!br) return [];
    const res = computeAvailableSlots({
      branch: br,
      specialists,
      existingBookings: allBookings,
      date: reschDate,
      totalDurationMinutes: booking.totalDurationMinutes || 60,
      bufferMinutes: booking.bufferMinutes || 0,
      eligibleStaffIds: booking.assignedStaffId ? [booking.assignedStaffId] : undefined,
      excludeBookingId: booking.id,
    });
    return res.slots.filter((s) => s.available);
  }, [showReschedule, branches, specialists, allBookings, booking, reschDate]);

  const runAction = async (payload: Record<string, any>) => {
    setBusy(true);
    try {
      await onAction(booking.id, payload);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-5 my-auto max-h-[92vh] overflow-y-auto text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-black font-mono text-[#831843]">{booking.bookingNumber}</span>
              <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyStatusBadgeClass(booking.status)}`}>
                {booking.status}
              </span>
              <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${beautyPaymentBadgeClass(booking.paymentStatus)}`}>
                {booking.paymentStatus}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                In-Parlour · {booking.source || 'Website'}
              </span>
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {booking.date} · {booking.startTime}–{booking.endTime} ({booking.totalDurationMinutes}m) · {booking.branchNameEn}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isBn ? 'রিসিট প্রিন্ট' : 'Print Receipt'}</span>
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--admin-text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Workflow Buttons */}
        <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          {canConfirm && ['Requested', 'Rescheduled'].includes(booking.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'confirm' })}
              className="px-3 py-1.5 rounded-xl bg-sky-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Booking</span>
            </button>
          )}
          {canCheckIn && booking.status === 'Confirmed' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'checkin' })}
              className="px-3 py-1.5 rounded-xl bg-violet-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Check In</span>
            </button>
          )}
          {canCheckIn && ['Confirmed', 'Checked In'].includes(booking.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'start_service' })}
              className="px-3 py-1.5 rounded-xl bg-pink-600 text-white keep-white font-bold cursor-pointer"
            >
              Start Service
            </button>
          )}
          {canComplete && booking.status === 'In Progress' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'complete' })}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white keep-white font-bold cursor-pointer"
            >
              Mark Completed
            </button>
          )}
          {canReschedule && !['Completed', 'Cancelled', 'Rejected', 'No Show'].includes(booking.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowReschedule(!showReschedule)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5 text-indigo-500" />
              <span>Reschedule</span>
            </button>
          )}
          {canNoShow && ['Confirmed', 'Checked In'].includes(booking.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'no_show', reason: reasonText || 'Customer did not arrive' })}
              className="px-3 py-1.5 rounded-xl border border-slate-500/40 text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              Mark No Show
            </button>
          )}
          {canReject && booking.status === 'Requested' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'reject', reason: reasonText || 'Slot unavailable' })}
              className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-500 font-semibold cursor-pointer"
            >
              Reject
            </button>
          )}
          {canCancel && !['Completed', 'Cancelled', 'Rejected', 'No Show'].includes(booking.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction({ action: 'cancel', reason: reasonText || 'Cancelled by admin' })}
              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Booking</span>
            </button>
          )}
          <input
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder="Reason / action note (optional)"
            className="ml-auto px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs min-w-[200px]"
          />
        </div>

        {/* Inline Reschedule Panel */}
        {showReschedule && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2.5">
            <div className="font-bold text-[var(--admin-text)]">Select New In-Parlour Date & Open Time Slot</div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={reschDate}
                onChange={(e) => setReschDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <select
                value={reschTime}
                onChange={(e) => setReschTime(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <option value="">Select available slot...</option>
                {reschSlots.map((sl) => (
                  <option key={sl.time} value={sl.time}>
                    {sl.time} – {sl.endTime} ({sl.availableStaffIds.length} staff free)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || !reschDate || !reschTime}
                onClick={async () => {
                  await runAction({
                    action: 'reschedule',
                    date: reschDate,
                    startTime: reschTime,
                    reason: reasonText || 'Rescheduled by admin',
                  });
                  setShowReschedule(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        )}

        {/* Grid: Customer & Assignment | Services & Payments */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Customer CRM Link */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--admin-text)]">Customer Information</span>
              {crmCustomer && onNavigateCrmCustomer && (
                <button
                  type="button"
                  onClick={onNavigateCrmCustomer}
                  className="text-[11px] font-bold text-[#EC4899] hover:underline cursor-pointer"
                >
                  CRM #{crmCustomer.customerCode || crmCustomer.id} →
                </button>
              )}
            </div>
            <div className="space-y-1 text-[var(--admin-soft-text)]">
              <div>
                <strong>Name:</strong> {booking.customerName}
              </div>
              <div>
                <strong>Phone:</strong> <span className="font-mono">{booking.customerPhone}</span>
              </div>
              {booking.customerEmail && (
                <div>
                  <strong>Email:</strong> {booking.customerEmail}
                </div>
              )}
              <div>
                <strong>Total Parlour Visits:</strong> {customerHistoryCount} bookings
              </div>
              {booking.specialNotes && (
                <div className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]">
                  <strong>Customer Note:</strong> {booking.specialNotes}
                </div>
              )}
            </div>
          </div>

          {/* Branch, Staff & Chair/Room Assignment */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#EC4899]" />
              <span>Branch, Specialist & Room Assignment</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[var(--admin-text-muted)]">Branch</label>
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-[var(--admin-text-muted)]">Specialist</label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                >
                  <option value="">Unassigned / Auto</option>
                  {specialists.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input
                  value={chairOrRoom}
                  onChange={(e) => setChairOrRoom(e.target.value)}
                  placeholder="Chair / Suite / Room (e.g. Bridal Suite 2)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                />
                {canAssignStaff && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (selectedBranchId !== booking.branchId) {
                        await runAction({ action: 'assign_branch', branchId: selectedBranchId });
                      }
                      if (selectedStaffId) {
                        await runAction({ action: 'assign_staff', staffId: selectedStaffId, chairOrRoom });
                      } else {
                        await runAction({ action: 'update_notes', chairOrRoom, adminNote, staffNote });
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                  >
                    Save Assignment
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Services & Add-ons Breakdown */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">Booked Services & Add-ons</div>
            {booking.packageNameEn && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold">
                Package: {booking.packageNameEn}
              </div>
            )}
            <div className="space-y-1">
              {(booking.serviceSnapshots || []).map((s) => (
                <div key={s.serviceId} className="flex justify-between">
                  <span>
                    {s.nameEn} ({s.durationMinutes}m)
                  </span>
                  <span className="font-mono font-semibold">৳{s.price.toLocaleString()}</span>
                </div>
              ))}
              {(booking.addonSnapshots || []).map((a) => (
                <div key={a.addonId} className="flex justify-between text-[var(--admin-text-muted)]">
                  <span>+ {a.nameEn}</span>
                  <span className="font-mono">৳{a.price.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-[var(--admin-border)] space-y-1 font-mono">
              {booking.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>Discount {booking.couponCode ? `(${booking.couponCode})` : ''}</span>
                  <span>-৳{booking.discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between font-black text-sm text-[var(--admin-text)]">
                <span>Total Amount</span>
                <span>৳{booking.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-emerald-500 font-bold">
                <span>Paid</span>
                <span>৳{booking.paidAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-rose-500 font-bold">
                <span>Remaining Due</span>
                <span>৳{booking.remainingAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Payment Collection & Refund */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#EC4899]" />
              <span>Payment Records & Collection</span>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {(booking.paymentRecords || []).map((pr) => (
                <div key={pr.id} className="flex justify-between text-[11px] px-2 py-1 rounded bg-[var(--admin-surface)]">
                  <span>
                    {pr.method} ({pr.paymentOption}) {pr.referenceTrxId ? `· ${pr.referenceTrxId}` : ''}
                  </span>
                  <span className="font-mono font-bold">৳{Number(pr.amount || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
            {canPayment && booking.remainingAmount > 0 && (
              <div className="grid grid-cols-12 gap-1.5 pt-1">
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value || 0))}
                  className="col-span-3 px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as BeautyBookingPaymentRecord['method'])}
                  className="col-span-4 px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Bank">Bank</option>
                </select>
                <input
                  value={payTrxId}
                  onChange={(e) => setPayTrxId(e.target.value)}
                  placeholder="Trx ID"
                  className="col-span-3 px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                />
                <button
                  type="button"
                  disabled={busy || payAmount <= 0}
                  onClick={() =>
                    runAction({
                      action: 'add_payment',
                      amount: payAmount,
                      method: payMethod,
                      referenceTrxId: payTrxId,
                    })
                  }
                  className="col-span-2 px-2 py-1.5 rounded-lg bg-emerald-600 text-white keep-white font-bold cursor-pointer"
                >
                  Collect
                </button>
              </div>
            )}
            {canRefund && booking.paidAmount > 0 && booking.paymentStatus !== 'Refunded' && (
              <div className="flex items-center gap-2 pt-1 border-t border-[var(--admin-border)]">
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value || 0))}
                  className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
                <button
                  type="button"
                  disabled={busy || refundAmount <= 0}
                  onClick={() =>
                    runAction({
                      action: 'refund',
                      refundAmount,
                      reason: reasonText || 'Admin refund processed',
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-purple-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Refund Deposit</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Admin & Staff Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div>
            <label className="font-semibold text-[var(--admin-text)]">Admin Internal Note</label>
            <textarea
              rows={2}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
          </div>
          <div>
            <label className="font-semibold text-[var(--admin-text)]">Staff / Service Note</label>
            <div className="flex gap-2 mt-1">
              <textarea
                rows={2}
                value={staffNote}
                onChange={(e) => setStaffNote(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction({ action: 'update_notes', adminNote, staffNote, chairOrRoom })}
                className="self-end px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>

        {/* Status History Timeline */}
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)]">Chronological Status History</div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {(booking.statusHistory || []).map((h) => (
              <div key={h.id} className="flex items-start justify-between gap-2 text-[11px] p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div>
                  <span className="font-bold text-[var(--admin-text)]">
                    {h.previousStatus ? `${h.previousStatus} → ` : ''}
                    {h.newStatus}
                  </span>
                  <span className="text-[var(--admin-text-muted)] ml-2">by {h.actor}</span>
                  {(h.reason || h.notes) && (
                    <div className="text-[var(--admin-soft-text)] mt-0.5">{h.reason || h.notes}</div>
                  )}
                </div>
                <span className="font-mono text-[10px] text-[var(--admin-text-muted)] shrink-0">
                  {new Date(h.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Printable Receipt Modal (No window.open) */}
        {showReceipt && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShowReceipt(false)}
          >
            <div
              className="w-full max-w-md bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center border-b pb-3">
                <div className="text-lg font-black tracking-wider">ALVINA BEAUTY PARLOUR</div>
                <div className="text-xs text-slate-500">{booking.branchNameEn}</div>
                <div className="text-xs font-mono font-bold mt-1">{booking.bookingNumber}</div>
              </div>
              <div className="text-xs space-y-1">
                <div>
                  <strong>Guest:</strong> {booking.customerName} ({booking.customerPhone})
                </div>
                <div>
                  <strong>Appointment:</strong> {booking.date} at {booking.startTime}–{booking.endTime}
                </div>
                <div>
                  <strong>Specialist:</strong> {booking.assignedStaffNameEn || 'Assigned at Parlour'}
                </div>
              </div>
              <div className="border-t border-b py-2 text-xs space-y-1">
                {(booking.serviceSnapshots || []).map((s) => (
                  <div key={s.serviceId} className="flex justify-between">
                    <span>{s.nameEn}</span>
                    <span className="font-mono">৳{s.price.toLocaleString()}</span>
                  </div>
                ))}
                {(booking.addonSnapshots || []).map((a) => (
                  <div key={a.addonId} className="flex justify-between text-slate-600">
                    <span>+ {a.nameEn}</span>
                    <span className="font-mono">৳{a.price.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs space-y-1 font-mono">
                <div className="flex justify-between font-bold text-sm">
                  <span>Total</span>
                  <span>৳{booking.totalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid</span>
                  <span>৳{booking.paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Balance Due</span>
                  <span>৳{booking.remainingAmount.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => setShowReceipt(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white text-xs font-bold cursor-pointer"
                >
                  Print Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
