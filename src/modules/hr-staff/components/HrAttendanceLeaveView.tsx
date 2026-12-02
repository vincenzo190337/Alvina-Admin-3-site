import React, { useMemo, useState } from 'react';
import {
  AttendanceEntry,
  Language,
  LeaveRequestRecord,
  StaffMember,
} from '../../../types';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import { printHtmlViaIframe, readFileAsDataUrl } from '../../payments/utils/financeHelpers';
import {
  Calendar,
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Settings,
  X,
  XCircle,
} from 'lucide-react';

interface HrAttendanceLeaveViewProps {
  initialTab?: 'attendance' | 'leave';
  openShiftRosterInitially?: boolean;
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  onSaveAttendance?: (next: AttendanceEntry[]) => void;
  onSaveLeaves?: (next: LeaveRequestRecord[]) => void;
  onSaveStaff?: (member: StaffMember) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

interface ShiftConfig {
  shiftName: string;
  startTime: string;
  endTime: string;
  dutyDays: string;
  overtimeRule: string;
}

interface LeaveQuotas {
  casual: number;
  sick: number;
  annual: number;
  emergency: number;
}

const SHIFT_CONFIG_KEY = 'alvina_hr_shift_roster_v1';
const LEAVE_QUOTA_KEY = 'alvina_hr_leave_quotas_v1';

const computeHoursLabel = (timeIn: string, timeOut?: string): { minutes: number; label: string } => {
  if (!timeIn || !timeOut) return { minutes: 0, label: '—' };
  const [h1, m1] = timeIn.split(':').map(Number);
  const [h2, m2] = timeOut.split(':').map(Number);
  if ([h1, m1, h2, m2].some(Number.isNaN)) return { minutes: 0, label: '—' };
  let diff = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diff < 0) diff += 24 * 60;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return { minutes: diff, label: `${hrs}h ${mins}m` };
};

const computeLateMinutes = (timeIn: string, shiftStart = '10:00'): number => {
  const [h1, m1] = timeIn.split(':').map(Number);
  const [h2, m2] = shiftStart.split(':').map(Number);
  if ([h1, m1, h2, m2].some(Number.isNaN)) return 0;
  return Math.max(0, h1 * 60 + m1 - (h2 * 60 + m2));
};

export const HrAttendanceLeaveView: React.FC<HrAttendanceLeaveViewProps> = ({
  initialTab = 'attendance',
  openShiftRosterInitially = false,
  staff,
  attendanceRecords,
  leaveRequests,
  onSaveAttendance,
  onSaveLeaves,
  onSaveStaff,
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const canManageHr =
    ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Manager'].includes(userRole) ||
    staffGrantedPermissions.includes('staff.manage');

  const [activeTab, setActiveTab] = useState<'attendance' | 'leave'>(initialTab);
  const [attSubView, setAttSubView] = useState<'daily' | 'monthly' | 'roster' | 'department'>(
    openShiftRosterInitially ? 'roster' : 'daily'
  );
  const [leaveSubView, setLeaveSubView] = useState<'requests' | 'balances' | 'calendar' | 'summary'>(
    'requests'
  );

  // Attendance Filters
  const [attSearch, setAttSearch] = useState('');
  const [attDateFrom, setAttDateFrom] = useState('');
  const [attDateTo, setAttDateTo] = useState('');
  const [attDeptFilter, setAttDeptFilter] = useState('All');
  const [attStatusFilter, setAttStatusFilter] = useState('All');
  const [attPage, setAttPage] = useState(1);

  // Manual Attendance Modal/Form
  const [showManualAtt, setShowManualAtt] = useState(false);
  const [manStaffId, setManStaffId] = useState<number>(staff[0]?.id || 0);
  const [manDate, setManDate] = useState(todayStr);
  const [manTimeIn, setManTimeIn] = useState('10:00');
  const [manTimeOut, setManTimeOut] = useState('20:00');
  const [manStatus, setManStatus] = useState<AttendanceEntry['status']>('Present');
  const [manNote, setManNote] = useState('');

  // Attendance Correction Modal
  const [correctingAtt, setCorrectingAtt] = useState<AttendanceEntry | null>(null);
  const [corrTimeIn, setCorrTimeIn] = useState('');
  const [corrTimeOut, setCorrTimeOut] = useState('');
  const [corrStatus, setCorrStatus] = useState<AttendanceEntry['status']>('Present');
  const [corrNote, setCorrNote] = useState('');

  // Shift Roster state (persisted per staffId)
  const [shiftMap, setShiftMap] = useState<Record<number, ShiftConfig>>(() => {
    try {
      const saved = localStorage.getItem(SHIFT_CONFIG_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Leave Filters & Form
  const [leaveSearch, setLeaveSearch] = useState('');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('All');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('All');
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveStaffId, setLeaveStaffId] = useState<number>(staff[0]?.id || 0);
  const [leaveType, setLeaveType] = useState<LeaveRequestRecord['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveRejoin, setLeaveRejoin] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveAttachName, setLeaveAttachName] = useState('');
  const [leaveAttachUrl, setLeaveAttachUrl] = useState('');

  // Leave Yearly Quota Settings
  const [quotas, setQuotas] = useState<LeaveQuotas>(() => {
    try {
      const saved = localStorage.getItem(LEAVE_QUOTA_KEY);
      return saved ? JSON.parse(saved) : { casual: 10, sick: 14, annual: 15, emergency: 5 };
    } catch {
      return { casual: 10, sick: 14, annual: 15, emergency: 5 };
    }
  });
  const [showQuotaModal, setShowQuotaModal] = useState(false);

  const departments = useMemo(() => {
    const s = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((m) => m.department && s.add(m.department));
    return Array.from(s);
  }, [staff]);

  const filteredAttendance = useMemo(() => {
    const q = attSearch.trim().toLowerCase();
    return attendanceRecords.filter((a) => {
      if (attDeptFilter !== 'All' && (a.department || 'Operations') !== attDeptFilter) return false;
      if (attStatusFilter !== 'All' && a.status !== attStatusFilter) return false;
      if (attDateFrom && a.date < attDateFrom) return false;
      if (attDateTo && a.date > attDateTo) return false;
      if (
        q &&
        !a.staffName.toLowerCase().includes(q) &&
        !(a.employeeId || '').toLowerCase().includes(q) &&
        !a.role.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [attendanceRecords, attSearch, attDeptFilter, attStatusFilter, attDateFrom, attDateTo]);

  const attPageSize = 15;
  const attTotalPages = Math.max(1, Math.ceil(filteredAttendance.length / attPageSize));
  const pagedAttendance = filteredAttendance.slice(
    (attPage - 1) * attPageSize,
    attPage * attPageSize
  );

  const todayAttKpis = useMemo(() => {
    const rows = attendanceRecords.filter((a) => a.date === todayStr);
    const activeCount = staff.filter((s) => s.status === 'Active').length;
    const present = rows.filter((r) => r.status === 'Present' || r.status === 'Half Day').length;
    const late = rows.filter((r) => r.status === 'Late').length;
    const onLeave = rows.filter((r) => r.status === 'Leave' || r.status === 'On Leave').length;
    const absent = Math.max(0, activeCount - present - late - onLeave);
    const earlyLeave = rows.filter((r) => (r.totalMinutes || 0) > 0 && (r.totalMinutes || 0) < 420).length;
    return { total: activeCount, present: present + late, late, onLeave, absent, earlyLeave };
  }, [attendanceRecords, staff, todayStr]);

  const handleSaveManualAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveAttendance) return;
    const member = staff.find((s) => s.id === manStaffId) || staff[0];
    if (!member) return;
    const shift = shiftMap[member.id];
    const dur = computeHoursLabel(manTimeIn, manTimeOut);
    const lateMins = computeLateMinutes(manTimeIn, shift?.startTime || member.shiftStartTime || '10:00');
    const resolvedStatus: AttendanceEntry['status'] =
      manStatus === 'Present' && lateMins > 15 ? 'Late' : manStatus;

    const entry: AttendanceEntry = {
      id: `ATT-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      employeeId: member.employeeId || `EMP-${member.id}`,
      staffName: member.name,
      department: member.department || 'Operations',
      role: member.customRoleName || member.role,
      date: manDate,
      timeIn: manTimeIn,
      timeOut: manTimeOut || undefined,
      totalMinutes: dur.minutes,
      totalDurationLabel: dur.label,
      lateMinutes: lateMins,
      shiftName: shift?.shiftName || member.shiftName || 'Regular Shift',
      status: resolvedStatus,
      note: manNote.trim() || undefined,
      approvedBy: userName,
    };
    onSaveAttendance([entry, ...attendanceRecords]);
    setShowManualAtt(false);
    setManNote('');
    onNotify?.('success', `Attendance logged for ${member.name}`);
  };

  const handleSaveCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctingAtt || !onSaveAttendance) return;
    const dur = computeHoursLabel(corrTimeIn, corrTimeOut);
    const lateMins = computeLateMinutes(corrTimeIn);
    const next = attendanceRecords.map((a) =>
      a.id === correctingAtt.id
        ? {
            ...a,
            timeIn: corrTimeIn,
            timeOut: corrTimeOut || undefined,
            totalMinutes: dur.minutes,
            totalDurationLabel: dur.label,
            lateMinutes: lateMins,
            status: corrStatus,
            correctionNote: corrNote.trim() || 'Corrected by HR',
            approvedBy: userName,
          }
        : a
    );
    onSaveAttendance(next);
    setCorrectingAtt(null);
    onNotify?.('success', `Attendance corrected & approved for ${correctingAtt.staffName}`);
  };

  const handleUpdateShift = (member: StaffMember, patch: Partial<ShiftConfig>) => {
    const prev = shiftMap[member.id] || {
      shiftName: member.shiftName || 'Morning / Regular',
      startTime: member.shiftStartTime || '10:00',
      endTime: member.shiftEndTime || '20:00',
      dutyDays: 'Sat - Thu',
      overtimeRule: 'Standard 1.5x',
    };
    const updated = { ...prev, ...patch };
    const nextMap = { ...shiftMap, [member.id]: updated };
    setShiftMap(nextMap);
    try {
      localStorage.setItem(SHIFT_CONFIG_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore
    }
    if (onSaveStaff) {
      onSaveStaff({
        ...member,
        shiftName: updated.shiftName,
        shiftStartTime: updated.startTime,
        shiftEndTime: updated.endTime,
      });
    }
    onNotify?.('info', `Updated shift schedule for ${member.name}`);
  };

  const handleLeaveAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { name, dataUrl } = await readFileAsDataUrl(file);
      setLeaveAttachName(name);
      setLeaveAttachUrl(dataUrl);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'File upload failed');
    }
  };

  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveLeaves) return;
    const member = staff.find((s) => s.id === leaveStaffId) || staff[0];
    if (!member) return;
    const startMs = new Date(leaveStart).getTime();
    const endMs = new Date(leaveEnd).getTime();
    const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1);
    const req: LeaveRequestRecord = {
      id: `LV-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      staffPosition: member.designation || member.role,
      department: member.department || 'Operations',
      role: member.customRoleName || member.role,
      leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      rejoiningDate: leaveRejoin || undefined,
      days,
      reason: leaveReason.trim() || 'Personal',
      attachmentName: leaveAttachName || undefined,
      attachmentDataUrl: leaveAttachUrl || undefined,
      status: 'Pending',
      updatedAt: new Date().toISOString(),
    };
    onSaveLeaves([req, ...leaveRequests]);
    setShowLeaveForm(false);
    setLeaveReason('');
    setLeaveAttachName('');
    setLeaveAttachUrl('');
    onNotify?.('success', `Leave request submitted for ${member.name}`);
  };

  const handleLeaveAction = (id: string, status: 'Approved' | 'Rejected' | 'Cancelled') => {
    if (!onSaveLeaves) return;
    if ((status === 'Approved' || status === 'Rejected') && !canManageHr) {
      onNotify?.('error', 'Only HR / Management can approve or reject leaves.');
      return;
    }
    const next = leaveRequests.map((l) =>
      l.id === id
        ? { ...l, status, approvedBy: userName, updatedAt: new Date().toISOString() }
        : l
    );
    onSaveLeaves(next);
    onNotify?.('success', `Leave request ${status}`);
  };

  const filteredLeaves = useMemo(() => {
    const q = leaveSearch.trim().toLowerCase();
    return leaveRequests.filter((l) => {
      if (leaveStatusFilter !== 'All' && l.status !== leaveStatusFilter) return false;
      if (leaveTypeFilter !== 'All' && l.leaveType !== leaveTypeFilter) return false;
      if (q && !l.staffName.toLowerCase().includes(q) && !l.reason.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [leaveRequests, leaveSearch, leaveStatusFilter, leaveTypeFilter]);

  const leaveBalanceRows = useMemo(() => {
    const yearPrefix = todayStr.slice(0, 4);
    return staff.map((s) => {
      const approved = leaveRequests.filter(
        (l) =>
          l.status === 'Approved' &&
          l.startDate.startsWith(yearPrefix) &&
          (l.staffId === s.id || l.staffName.toLowerCase() === s.name.toLowerCase())
      );
      const sumType = (tp: LeaveRequestRecord['leaveType']) =>
        approved.filter((l) => l.leaveType === tp).reduce((sum, l) => sum + Number(l.days || 1), 0);
      const casualUsed = sumType('Casual Leave');
      const sickUsed = sumType('Sick Leave');
      const annualUsed = sumType('Annual');
      const emergencyUsed = sumType('Emergency');
      return {
        staff: s,
        casualLeft: Math.max(0, quotas.casual - casualUsed),
        sickLeft: Math.max(0, quotas.sick - sickUsed),
        annualLeft: Math.max(0, quotas.annual - annualUsed),
        emergencyLeft: Math.max(0, quotas.emergency - emergencyUsed),
        totalUsed: casualUsed + sickUsed + annualUsed + emergencyUsed + sumType('Unpaid') + sumType('Other'),
      };
    });
  }, [staff, leaveRequests, quotas, todayStr]);

  const deptAttendanceSummary = useMemo(() => {
    return departments.map((dept) => {
      const deptStaff = staff.filter((s) => (s.department || 'Operations') === dept);
      const rows = attendanceRecords.filter((a) => (a.department || 'Operations') === dept);
      const present = rows.filter((r) => r.status === 'Present').length;
      const late = rows.filter((r) => r.status === 'Late').length;
      const absent = rows.filter((r) => r.status === 'Absent').length;
      return { dept, staffCount: deptStaff.length, present, late, absent, totalLogs: rows.length };
    });
  }, [departments, staff, attendanceRecords]);

  const handleExportAttendance = (fmt: 'csv' | 'xlsx') => {
    const headers = ['Employee ID', 'Staff Name', 'Department', 'Date', 'Check In', 'Check Out', 'Working Hours', 'Late (m)', 'Status', 'Notes'];
    const rows = filteredAttendance.map((a) => [
      a.employeeId || a.staffId || '',
      a.staffName,
      a.department || 'Operations',
      a.date,
      a.timeIn,
      a.timeOut || '',
      a.totalDurationLabel || '',
      a.lateMinutes ?? 0,
      a.status,
      a.note || a.correctionNote || '',
    ]);
    if (fmt === 'csv') exportRowsToCsv(`attendance-${todayStr}`, headers, rows);
    else exportRowsToExcel(`attendance-${todayStr}`, 'Attendance', headers, rows);
  };

  const handlePrintAttendance = () => {
    const rowsHtml = filteredAttendance
      .slice(0, 60)
      .map(
        (a) =>
          `<tr><td>${a.date}</td><td>${a.staffName}</td><td>${a.department || 'Operations'}</td><td class="mono">${a.timeIn}</td><td class="mono">${a.timeOut || '—'}</td><td>${a.totalDurationLabel || '—'}</td><td>${a.status}</td></tr>`
      )
      .join('');
    printHtmlViaIframe(
      'Attendance & Shift Report',
      `<table><thead><tr><th>Date</th><th>Staff</th><th>Department</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table>`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Top 2-Tab Bar */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'উপস্থিতি ও ছুটি ব্যবস্থাপনা' : 'Attendance & Leave Management'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Daily attendance tracking, shift rosters, correction approvals, leave requests, and yearly quotas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`px-4 py-2 rounded-xl cursor-pointer ${
              activeTab === 'attendance'
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            Attendance ({attendanceRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leave')}
            className={`px-4 py-2 rounded-xl cursor-pointer ${
              activeTab === 'leave'
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            Leave ({leaveRequests.filter((l) => l.status === 'Pending').length} Pending)
          </button>
        </div>
      </div>

      {/* TAB 1: ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-4 text-xs">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Active Staff', value: todayAttKpis.total },
              { label: 'Present Today', value: todayAttKpis.present, cls: 'text-emerald-500' },
              { label: 'Absent Today', value: todayAttKpis.absent, cls: 'text-rose-500' },
              { label: 'Late Check-ins', value: todayAttKpis.late, cls: 'text-amber-500' },
              { label: 'On Leave', value: todayAttKpis.onLeave, cls: 'text-sky-500' },
              { label: 'Early Leave', value: todayAttKpis.earlyLeave },
            ].map((k) => (
              <div
                key={k.label}
                className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <div className="text-[11px] text-[var(--admin-text-muted)]">{k.label}</div>
                <div className={`text-xl font-black font-mono tabular-nums mt-1 ${k.cls || ''}`}>
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          {/* Sub-View Switcher + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'daily', label: 'Daily Logs' },
                  { id: 'monthly', label: 'Monthly Summary' },
                  { id: 'department', label: 'Department-wise' },
                  { id: 'roster', label: 'Shift & Duty Roster' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setAttSubView(v.id)}
                  className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                    attSubView === v.id
                      ? 'keep-white bg-[#831843] text-white font-bold'
                      : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {canManageHr && (
                <button
                  type="button"
                  onClick={() => setShowManualAtt((v) => !v)}
                  className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Log Attendance
                </button>
              )}
              <button
                type="button"
                onClick={() => handleExportAttendance('csv')}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportAttendance('xlsx')}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={handlePrintAttendance}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>

          {showManualAtt && (
            <form
              onSubmit={handleSaveManualAttendance}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 items-end"
            >
              <div>
                <label className="block text-[10px] font-bold mb-1">Staff</label>
                <select
                  value={manStaffId}
                  onChange={(e) => setManStaffId(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Date</label>
                <input
                  type="date"
                  value={manDate}
                  onChange={(e) => setManDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Check In</label>
                <input
                  type="time"
                  value={manTimeIn}
                  onChange={(e) => setManTimeIn(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Check Out</label>
                <input
                  type="time"
                  value={manTimeOut}
                  onChange={(e) => setManTimeOut(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Status</label>
                <select
                  value={manStatus}
                  onChange={(e) => setManStatus(e.target.value as AttendanceEntry['status'])}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {['Present', 'Late', 'Half Day', 'Absent', 'On Leave', 'Holiday'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Optional note"
                  value={manNote}
                  onChange={(e) => setManNote(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Entry
              </button>
            </form>
          )}

          {attSubView === 'daily' && (
            <>
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
                  <input
                    type="text"
                    placeholder="Search employee or ID..."
                    value={attSearch}
                    onChange={(e) => {
                      setAttSearch(e.target.value);
                      setAttPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <input
                  type="date"
                  value={attDateFrom}
                  onChange={(e) => setAttDateFrom(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="date"
                  value={attDateTo}
                  onChange={(e) => setAttDateTo(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <select
                  value={attDeptFilter}
                  onChange={(e) => setAttDeptFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="All">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={attStatusFilter}
                  onChange={(e) => setAttStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="All">All Statuses</option>
                  {['Present', 'Late', 'Half Day', 'Absent', 'On Leave', 'Leave', 'Holiday'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                      <th className="p-3">Employee</th>
                      <th className="p-3">Dept</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">In / Out</th>
                      <th className="p-3">Hours</th>
                      <th className="p-3">Late</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Notes</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedAttendance.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                          No attendance logs found. Use &quot;Log Attendance&quot; or staff self check-in.
                        </td>
                      </tr>
                    ) : (
                      pagedAttendance.map((a) => (
                        <tr key={a.id} className="border-b border-[var(--admin-border)]/60">
                          <td className="p-3">
                            <div className="font-bold">{a.staffName}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                              {a.employeeId || `#${a.staffId || ''}`}
                            </div>
                          </td>
                          <td className="p-3">{a.department || 'Operations'}</td>
                          <td className="p-3 font-mono">{a.date}</td>
                          <td className="p-3 font-mono">
                            {a.timeIn} → {a.timeOut || '--'}
                          </td>
                          <td className="p-3 font-mono">{a.totalDurationLabel || '—'}</td>
                          <td className="p-3 font-mono">
                            {(a.lateMinutes || 0) > 0 ? `${a.lateMinutes}m` : '0m'}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                a.status === 'Present'
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : a.status === 'Late'
                                  ? 'bg-amber-500/15 text-amber-500'
                                  : a.status === 'Absent'
                                  ? 'bg-rose-500/15 text-rose-500'
                                  : 'bg-sky-500/15 text-sky-500'
                              }`}
                            >
                              {a.status}
                            </span>
                          </td>
                          <td className="p-3 text-[var(--admin-text-muted)]">
                            {a.correctionNote || a.note || '—'}
                          </td>
                          <td className="p-3 text-right">
                            {canManageHr && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCorrectingAtt(a);
                                  setCorrTimeIn(a.timeIn);
                                  setCorrTimeOut(a.timeOut || '');
                                  setCorrStatus(a.status);
                                  setCorrNote(a.correctionNote || a.note || '');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" /> Correct
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {attTotalPages > 1 && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--admin-text-muted)]">
                    Page {attPage} of {attTotalPages}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={attPage <= 1}
                      onClick={() => setAttPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={attPage >= attTotalPages}
                      onClick={() => setAttPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {attSubView === 'monthly' && (
            <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Present</th>
                    <th className="p-3">Late</th>
                    <th className="p-3">Half Day</th>
                    <th className="p-3">Absent</th>
                    <th className="p-3">Total Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => {
                    const logs = filteredAttendance.filter(
                      (a) => a.staffId === s.id || a.staffName.toLowerCase() === s.name.toLowerCase()
                    );
                    const totalMins = logs.reduce((sum, l) => sum + (l.totalMinutes || 0), 0);
                    return (
                      <tr key={s.id} className="border-b border-[var(--admin-border)]/60">
                        <td className="p-3 font-bold">{s.name}</td>
                        <td className="p-3">{s.department || 'Operations'}</td>
                        <td className="p-3 font-mono text-emerald-500">
                          {logs.filter((l) => l.status === 'Present').length}
                        </td>
                        <td className="p-3 font-mono text-amber-500">
                          {logs.filter((l) => l.status === 'Late').length}
                        </td>
                        <td className="p-3 font-mono">
                          {logs.filter((l) => l.status === 'Half Day').length}
                        </td>
                        <td className="p-3 font-mono text-rose-500">
                          {logs.filter((l) => l.status === 'Absent').length}
                        </td>
                        <td className="p-3 font-mono font-bold">
                          {Math.floor(totalMins / 60)}h {totalMins % 60}m
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {attSubView === 'department' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {deptAttendanceSummary.map((d) => (
                <div
                  key={d.dept}
                  className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2"
                >
                  <div className="flex justify-between font-bold text-sm">
                    <span>{d.dept}</span>
                    <span className="font-mono text-[#831843]">{d.staffCount} Staff</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Present</div>
                      <div className="font-mono font-bold text-emerald-500">{d.present}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Late</div>
                      <div className="font-mono font-bold text-amber-500">{d.late}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Absent</div>
                      <div className="font-mono font-bold text-rose-500">{d.absent}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {attSubView === 'roster' && (
            <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Shift Name</th>
                    <th className="p-3">Start Time</th>
                    <th className="p-3">End Time</th>
                    <th className="p-3">Duty Days</th>
                    <th className="p-3">Overtime Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => {
                    const cfg = shiftMap[s.id] || {
                      shiftName: s.shiftName || 'Regular Shift',
                      startTime: s.shiftStartTime || '10:00',
                      endTime: s.shiftEndTime || '20:00',
                      dutyDays: 'Sat - Thu',
                      overtimeRule: 'Standard 1.5x',
                    };
                    return (
                      <tr key={s.id} className="border-b border-[var(--admin-border)]/60">
                        <td className="p-3">
                          <div className="font-bold">{s.name}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">
                            {s.department || 'Operations'}
                          </div>
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={cfg.shiftName}
                            onChange={(e) => handleUpdateShift(s, { shiftName: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="time"
                            value={cfg.startTime}
                            onChange={(e) => handleUpdateShift(s, { startTime: e.target.value })}
                            className="px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="time"
                            value={cfg.endTime}
                            onChange={(e) => handleUpdateShift(s, { endTime: e.target.value })}
                            className="px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={cfg.dutyDays}
                            onChange={(e) => handleUpdateShift(s, { dutyDays: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={cfg.overtimeRule}
                            onChange={(e) => handleUpdateShift(s, { overtimeRule: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LEAVE */}
      {activeTab === 'leave' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'requests', label: 'Leave Requests' },
                  { id: 'balances', label: 'Leave Balance (Employee)' },
                  { id: 'calendar', label: 'Leave Calendar' },
                  { id: 'summary', label: 'Department Summary' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setLeaveSubView(v.id)}
                  className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                    leaveSubView === v.id
                      ? 'keep-white bg-[#831843] text-white font-bold'
                      : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {canManageHr && (
                <button
                  type="button"
                  onClick={() => setShowQuotaModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" /> Yearly Quotas
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowLeaveForm((v) => !v)}
                className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Apply Leave
              </button>
            </div>
          </div>

          {showLeaveForm && (
            <form
              onSubmit={handleCreateLeave}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[10px] font-bold mb-1">Staff Member</label>
                <select
                  value={leaveStaffId}
                  onChange={(e) => setLeaveStaffId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.department || 'Operations'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveRequestRecord['leaveType'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {['Casual Leave', 'Sick Leave', 'Annual', 'Emergency', 'Unpaid', 'Other'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Start Date</label>
                <input
                  type="date"
                  value={leaveStart}
                  onChange={(e) => setLeaveStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">End Date</label>
                <input
                  type="date"
                  value={leaveEnd}
                  onChange={(e) => setLeaveEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Rejoining Date</label>
                <input
                  type="date"
                  value={leaveRejoin}
                  onChange={(e) => setLeaveRejoin(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Reason</label>
                <input
                  type="text"
                  required
                  placeholder="Reason for leave"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold mb-1">Supporting Document</label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleLeaveAttach}
                  className="w-full text-[11px]"
                />
              </div>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Submit Leave
              </button>
            </form>
          )}

          {leaveSubView === 'requests' && (
            <>
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Search staff or reason..."
                  value={leaveSearch}
                  onChange={(e) => setLeaveSearch(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <select
                  value={leaveTypeFilter}
                  onChange={(e) => setLeaveTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="All">All Leave Types</option>
                  {['Casual Leave', 'Sick Leave', 'Annual', 'Emergency', 'Unpaid', 'Other'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={leaveStatusFilter}
                  onChange={(e) => setLeaveStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="All">All Statuses</option>
                  {['Pending', 'Approved', 'Rejected', 'Cancelled'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                      <th className="p-3">Staff</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Dates (Rejoin)</th>
                      <th className="p-3">Days</th>
                      <th className="p-3">Reason &amp; File</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                          No leave requests found.
                        </td>
                      </tr>
                    ) : (
                      filteredLeaves.map((l) => (
                        <tr key={l.id} className="border-b border-[var(--admin-border)]/60">
                          <td className="p-3">
                            <div className="font-bold">{l.staffName}</div>
                            <div className="text-[10px] text-[var(--admin-text-muted)]">
                              {l.department || 'Operations'} · {l.role}
                            </div>
                          </td>
                          <td className="p-3 font-semibold">{l.leaveType}</td>
                          <td className="p-3 font-mono">
                            <div>
                              {l.startDate} → {l.endDate}
                            </div>
                            {l.rejoiningDate && (
                              <div className="text-[10px] text-[var(--admin-text-muted)]">
                                Rejoin: {l.rejoiningDate}
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold">{l.days}d</td>
                          <td className="p-3">
                            <div>{l.reason}</div>
                            {l.attachmentName && (
                              <span className="text-[10px] text-[#831843] font-semibold">
                                📎 {l.attachmentName}
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                l.status === 'Approved'
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : l.status === 'Rejected' || l.status === 'Cancelled'
                                  ? 'bg-rose-500/15 text-rose-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}
                            >
                              {l.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="inline-flex gap-1.5">
                              {l.status === 'Pending' && canManageHr && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleLeaveAction(l.id, 'Approved')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleLeaveAction(l.id, 'Rejected')}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <XCircle className="w-3 h-3" /> Reject
                                  </button>
                                </>
                              )}
                              {l.status === 'Pending' && (
                                <button
                                  type="button"
                                  onClick={() => handleLeaveAction(l.id, 'Cancelled')}
                                  className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-semibold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {leaveSubView === 'balances' && (
            <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="p-3">Employee</th>
                    <th className="p-3">Casual Remaining</th>
                    <th className="p-3">Sick Remaining</th>
                    <th className="p-3">Annual Remaining</th>
                    <th className="p-3">Emergency Remaining</th>
                    <th className="p-3">Total Used (YTD)</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveBalanceRows.map((r) => (
                    <tr key={r.staff.id} className="border-b border-[var(--admin-border)]/60">
                      <td className="p-3 font-bold">{r.staff.name}</td>
                      <td className="p-3 font-mono">
                        {r.casualLeft} / {quotas.casual}
                      </td>
                      <td className="p-3 font-mono">
                        {r.sickLeft} / {quotas.sick}
                      </td>
                      <td className="p-3 font-mono">
                        {r.annualLeft} / {quotas.annual}
                      </td>
                      <td className="p-3 font-mono">
                        {r.emergencyLeft} / {quotas.emergency}
                      </td>
                      <td className="p-3 font-mono font-bold text-[#831843]">{r.totalUsed}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {leaveSubView === 'calendar' && (
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#831843]" />
                <span>Approved &amp; Pending Leave Calendar</span>
              </div>
              {leaveRequests.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">
                  No scheduled leave dates.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {leaveRequests
                    .filter((l) => l.status !== 'Rejected' && l.status !== 'Cancelled')
                    .map((l) => (
                      <div
                        key={l.id}
                        className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1"
                      >
                        <div className="flex justify-between font-bold">
                          <span>{l.staffName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--admin-surface)]">
                            {l.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#831843]">
                          {l.startDate} → {l.endDate} ({l.days}d)
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">
                          {l.leaveType}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {leaveSubView === 'summary' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {departments.map((d) => {
                const deptLeaves = leaveRequests.filter(
                  (l) => (l.department || 'Operations') === d
                );
                const days = deptLeaves
                  .filter((l) => l.status === 'Approved')
                  .reduce((s, l) => s + Number(l.days || 0), 0);
                return (
                  <div
                    key={d}
                    className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5"
                  >
                    <div className="font-bold text-sm">{d}</div>
                    <div className="text-[var(--admin-text-muted)]">
                      Requests: <b className="font-mono">{deptLeaves.length}</b> · Approved Days:{' '}
                      <b className="font-mono text-[#831843]">{days}d</b>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Attendance Correction Modal */}
      {correctingAtt && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setCorrectingAtt(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCorrection}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base">
                Attendance Correction — {correctingAtt.staffName}
              </h4>
              <button type="button" onClick={() => setCorrectingAtt(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Check In</label>
                <input
                  type="time"
                  value={corrTimeIn}
                  onChange={(e) => setCorrTimeIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Check Out</label>
                <input
                  type="time"
                  value={corrTimeOut}
                  onChange={(e) => setCorrTimeOut(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold mb-1">Corrected Status</label>
                <select
                  value={corrStatus}
                  onChange={(e) => setCorrStatus(e.target.value as AttendanceEntry['status'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {['Present', 'Late', 'Half Day', 'Absent', 'On Leave', 'Holiday'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-semibold mb-1">Correction Note *</label>
                <input
                  type="text"
                  required
                  value={corrNote}
                  onChange={(e) => setCorrNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectingAtt(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Approve &amp; Save Correction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Leave Quota Modal */}
      {showQuotaModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowQuotaModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <h4 className="font-bold text-base">Yearly Leave Quota Setup</h4>
            {(
              [
                ['casual', 'Casual Leave Days'],
                ['sick', 'Sick Leave Days'],
                ['annual', 'Annual Leave Days'],
                ['emergency', 'Emergency Leave Days'],
              ] as const
            ).map(([k, lbl]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <label className="font-semibold">{lbl}</label>
                <input
                  type="number"
                  min={0}
                  value={quotas[k]}
                  onChange={(e) =>
                    setQuotas((q) => ({ ...q, [k]: Math.max(0, Number(e.target.value)) }))
                  }
                  className="w-24 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-right"
                />
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuotaModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem(LEAVE_QUOTA_KEY, JSON.stringify(quotas));
                  } catch {
                    // ignore
                  }
                  setShowQuotaModal(false);
                  onNotify?.('success', 'Yearly leave quotas updated');
                }}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Quotas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
