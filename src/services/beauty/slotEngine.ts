import type {
  BeautyBooking,
  BeautyBookingStatus,
  BeautyBranch,
  BeautySpecialist,
  BeautyWeeklyShift,
} from '../../types.ts';

export const ACTIVE_BOOKING_STATUSES: BeautyBookingStatus[] = [
  'Requested',
  'Confirmed',
  'Checked In',
  'In Progress',
];

export const BOOKING_TRANSITIONS: Record<BeautyBookingStatus, BeautyBookingStatus[]> = {
  Requested: ['Confirmed', 'Rejected', 'Cancelled', 'Rescheduled'],
  Confirmed: ['Checked In', 'In Progress', 'Cancelled', 'Rescheduled', 'No Show'],
  'Checked In': ['In Progress', 'Cancelled', 'No Show'],
  'In Progress': ['Completed', 'Cancelled'],
  Rescheduled: ['Confirmed', 'Requested', 'Cancelled'],
  Completed: [],
  Rejected: [],
  Cancelled: [],
  'No Show': [],
};

export function isValidStatusTransition(
  prev: BeautyBookingStatus,
  next: BeautyBookingStatus,
): boolean {
  if (prev === next) return true;
  return (BOOKING_TRANSITIONS[prev] || []).includes(next);
}

export function timeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return -1;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return -1;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return -1;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return dt.getUTCDay();
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getBranchHoursForDate(
  branch: BeautyBranch,
  date: string,
): { closed: boolean; reason?: string; open: string; close: string; breakStart?: string; breakEnd?: string } {
  if (!branch.isActive) {
    return { closed: true, reason: 'Branch inactive', open: '00:00', close: '00:00' };
  }
  if ((branch.holidays || []).includes(date)) {
    return { closed: true, reason: 'Parlour holiday', open: '00:00', close: '00:00' };
  }
  const special = (branch.specialHours || []).find((entry) => entry.date === date);
  if (special) {
    if (special.closed) {
      return {
        closed: true,
        reason: special.noteEn || 'Special closure',
        open: '00:00',
        close: '00:00',
      };
    }
    return {
      closed: false,
      open: special.open || '10:00',
      close: special.close || '21:00',
    };
  }

  const dow = getDayOfWeekFromDateStr(date);
  if (dow < 0) {
    return { closed: true, reason: 'Invalid date', open: '00:00', close: '00:00' };
  }
  const shift: BeautyWeeklyShift | undefined = (branch.openingHours || []).find((h) => h.day === dow);
  if (!shift || shift.off) {
    return { closed: true, reason: 'Weekly off day', open: '00:00', close: '00:00' };
  }
  return {
    closed: false,
    open: shift.open,
    close: shift.close,
    breakStart: shift.breakStart,
    breakEnd: shift.breakEnd,
  };
}

export interface SlotCandidate {
  time: string;
  endTime: string;
  available: boolean;
  reason?: string;
  availableStaffIds: string[];
  period: 'morning' | 'afternoon' | 'evening';
}

export interface SlotComputationResult {
  dateStatus: 'open' | 'holiday' | 'closed' | 'past' | 'no_staff';
  reason?: string;
  openTime?: string;
  closeTime?: string;
  slots: SlotCandidate[];
}

export function isSpecialistFreeAtWindow(params: {
  specialist: BeautySpecialist;
  branchId: string;
  date: string;
  dow: number;
  startMin: number;
  endMinWithBuffer: number;
  branchBlockedSlots: BeautyBranch['blockedSlots'];
  dayActiveBookings: BeautyBooking[];
}): { free: boolean; reason?: string } {
  const {
    specialist,
    branchId,
    date,
    dow,
    startMin,
    endMinWithBuffer,
    branchBlockedSlots,
    dayActiveBookings,
  } = params;

  if (!specialist.isActive || !(specialist.branchIds || []).includes(branchId)) {
    return { free: false, reason: 'Not at this branch' };
  }
  if ((specialist.unavailableDates || []).includes(date)) {
    return { free: false, reason: 'Specialist unavailable' };
  }

  const shift = (specialist.workingHours || []).find((s) => s.day === dow);
  if (!shift || shift.off) {
    return { free: false, reason: 'Specialist off day' };
  }
  const shiftOpen = timeToMinutes(shift.open);
  const shiftClose = timeToMinutes(shift.close);
  if (startMin < shiftOpen || endMinWithBuffer > shiftClose) {
    return { free: false, reason: 'Outside specialist shift' };
  }

  if (shift.breakStart && shift.breakEnd) {
    const brStart = timeToMinutes(shift.breakStart);
    const brEnd = timeToMinutes(shift.breakEnd);
    if (brStart >= 0 && brEnd > brStart && intervalsOverlap(startMin, endMinWithBuffer, brStart, brEnd)) {
      return { free: false, reason: 'Specialist break' };
    }
  }

  // Branch/staff specific blocked slots
  for (const blocked of branchBlockedSlots || []) {
    if (blocked.date !== date) continue;
    if (blocked.staffId && blocked.staffId !== specialist.id) continue;
    const blStart = timeToMinutes(blocked.startTime);
    const blEnd = timeToMinutes(blocked.endTime);
    if (blStart >= 0 && blEnd > blStart && intervalsOverlap(startMin, endMinWithBuffer, blStart, blEnd)) {
      return { free: false, reason: blocked.reason || 'Blocked slot' };
    }
  }

  // Existing active bookings assigned to this specialist
  for (const booking of dayActiveBookings) {
    if (booking.assignedStaffId !== specialist.id) continue;
    const bStart = timeToMinutes(booking.startTime);
    const bEndWithBuf = timeToMinutes(booking.endTime) + Number(booking.bufferMinutes || 0);
    if (bStart >= 0 && bEndWithBuf > bStart && intervalsOverlap(startMin, endMinWithBuffer, bStart, bEndWithBuf)) {
      return { free: false, reason: 'Already booked' };
    }
  }

  return { free: true };
}

export function computeAvailableSlots(params: {
  branch: BeautyBranch;
  specialists: BeautySpecialist[];
  existingBookings: BeautyBooking[];
  date: string;
  totalDurationMinutes: number;
  bufferMinutes?: number;
  eligibleStaffIds?: string[];
  preferredStaffId?: string;
  excludeBookingId?: string;
  now?: Date;
}): SlotComputationResult {
  const {
    branch,
    specialists,
    existingBookings,
    date,
    totalDurationMinutes,
    bufferMinutes = 0,
    eligibleStaffIds,
    preferredStaffId,
    excludeBookingId,
    now = new Date(),
  } = params;

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { dateStatus: 'closed', reason: 'Invalid date', slots: [] };
  }
  if (date < todayIso) {
    return { dateStatus: 'past', reason: 'Past dates cannot be booked', slots: [] };
  }

  const branchHours = getBranchHoursForDate(branch, date);
  if (branchHours.closed) {
    return {
      dateStatus: (branch.holidays || []).includes(date) ? 'holiday' : 'closed',
      reason: branchHours.reason,
      slots: [],
    };
  }

  const dow = getDayOfWeekFromDateStr(date);
  const openMin = timeToMinutes(branchHours.open);
  const closeMin = timeToMinutes(branchHours.close);
  if (openMin < 0 || closeMin <= openMin) {
    return { dateStatus: 'closed', reason: 'Invalid branch hours', slots: [] };
  }

  const duration = Math.max(15, Number(totalDurationMinutes || 30));
  const buffer = Math.max(0, Number(bufferMinutes || 0));

  // Filter specialists able to perform at this branch & service
  let candidateSpecialists = (specialists || []).filter(
    (sp) => sp.isActive && (sp.branchIds || []).includes(branch.id),
  );
  if (eligibleStaffIds && eligibleStaffIds.length > 0) {
    candidateSpecialists = candidateSpecialists.filter((sp) => eligibleStaffIds.includes(sp.id));
  }
  if (preferredStaffId && preferredStaffId !== 'any') {
    candidateSpecialists = candidateSpecialists.filter((sp) => sp.id === preferredStaffId);
  }

  if (candidateSpecialists.length === 0) {
    return {
      dateStatus: 'no_staff',
      reason: 'No eligible specialists available at this branch',
      openTime: branchHours.open,
      closeTime: branchHours.close,
      slots: [],
    };
  }

  const dayActiveBookings = (existingBookings || []).filter(
    (b) =>
      b.branchId === branch.id &&
      b.date === date &&
      b.id !== excludeBookingId &&
      ACTIVE_BOOKING_STATUSES.includes(b.status),
  );

  const isToday = date === todayIso;
  const currentNowMinutes = now.getHours() * 60 + now.getMinutes();
  const minAdvanceCutoff = isToday ? currentNowMinutes + 30 : -1;

  const slots: SlotCandidate[] = [];
  const step = 30; // 30-minute appointment grid

  for (let startMin = openMin; startMin + duration <= closeMin; startMin += step) {
    const serviceEndMin = startMin + duration;
    const endWithBuffer = Math.min(closeMin, serviceEndMin + buffer);
    const timeStr = minutesToTime(startMin);
    const endStr = minutesToTime(serviceEndMin);

    const period: SlotCandidate['period'] =
      startMin < 12 * 60 ? 'morning' : startMin < 17 * 60 ? 'afternoon' : 'evening';

    if (isToday && startMin <= minAdvanceCutoff) {
      slots.push({
        time: timeStr,
        endTime: endStr,
        available: false,
        reason: 'Time passed',
        availableStaffIds: [],
        period,
      });
      continue;
    }

    // Check branch-wide blocked slots (staffId unset)
    const branchBlocked = (branch.blockedSlots || []).find((bl) => {
      if (bl.date !== date || bl.staffId) return false;
      const blStart = timeToMinutes(bl.startTime);
      const blEnd = timeToMinutes(bl.endTime);
      return blStart >= 0 && blEnd > blStart && intervalsOverlap(startMin, endWithBuffer, blStart, blEnd);
    });
    if (branchBlocked) {
      slots.push({
        time: timeStr,
        endTime: endStr,
        available: false,
        reason: branchBlocked.reason || 'Branch slot blocked',
        availableStaffIds: [],
        period,
      });
      continue;
    }

    // Check branch max concurrent capacity across all bookings at this window
    const concurrentCount = dayActiveBookings.filter((b) => {
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime) + Number(b.bufferMinutes || 0);
      return bStart >= 0 && bEnd > bStart && intervalsOverlap(startMin, endWithBuffer, bStart, bEnd);
    }).length;

    if (concurrentCount >= Math.max(1, Number(branch.maxConcurrentBookings || 1))) {
      slots.push({
        time: timeStr,
        endTime: endStr,
        available: false,
        reason: 'Branch capacity full',
        availableStaffIds: [],
        period,
      });
      continue;
    }

    // Check which candidate specialists are free
    const freeStaffIds: string[] = [];
    let lastReason = 'Specialist busy';
    for (const sp of candidateSpecialists) {
      const check = isSpecialistFreeAtWindow({
        specialist: sp,
        branchId: branch.id,
        date,
        dow,
        startMin,
        endMinWithBuffer: endWithBuffer,
        branchBlockedSlots: branch.blockedSlots,
        dayActiveBookings,
      });
      if (check.free) {
        freeStaffIds.push(sp.id);
      } else if (check.reason) {
        lastReason = check.reason;
      }
    }

    slots.push({
      time: timeStr,
      endTime: endStr,
      available: freeStaffIds.length > 0,
      reason: freeStaffIds.length > 0 ? undefined : lastReason,
      availableStaffIds: freeStaffIds,
      period,
    });
  }

  return {
    dateStatus: 'open',
    openTime: branchHours.open,
    closeTime: branchHours.close,
    slots,
  };
}

export function pickAssignedSpecialist(params: {
  availableStaffIds: string[];
  specialists: BeautySpecialist[];
  existingBookings: BeautyBooking[];
  date: string;
  preferredStaffId?: string;
}): BeautySpecialist | undefined {
  const { availableStaffIds, specialists, existingBookings, date, preferredStaffId } = params;
  if (!availableStaffIds || availableStaffIds.length === 0) return undefined;

  if (preferredStaffId && availableStaffIds.includes(preferredStaffId)) {
    const exact = specialists.find((s) => s.id === preferredStaffId);
    if (exact) return exact;
  }

  const dayBookings = existingBookings.filter(
    (b) => b.date === date && ACTIVE_BOOKING_STATUSES.includes(b.status),
  );

  // Pick free specialist with lightest load that day, then highest rating
  const ranked = specialists
    .filter((s) => availableStaffIds.includes(s.id))
    .sort((a, b) => {
      const loadA = dayBookings.filter((bk) => bk.assignedStaffId === a.id).length;
      const loadB = dayBookings.filter((bk) => bk.assignedStaffId === b.id).length;
      if (loadA !== loadB) return loadA - loadB;
      return (b.rating || 0) - (a.rating || 0);
    });

  return ranked[0];
}
