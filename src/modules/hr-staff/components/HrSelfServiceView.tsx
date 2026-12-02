import React, { useMemo, useState } from 'react';
import {
  AttendanceEntry,
  HrEmployeeDocument,
  HrHolidayItem,
  HrPerformanceReview,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrTrainingProgram,
  Language,
  LeaveRequestRecord,
  PayrollRecord,
  StaffMember,
} from '../../../types';
import { printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  Award,
  Bell,
  Calendar,
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Folder,
  GraduationCap,
  ListTodo,
  Plus,
  Printer,
  UserRound,
  Wallet,
  XCircle,
} from 'lucide-react';

interface OperationalTaskItem {
  id: string;
  title: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  status: 'Todo' | 'In Progress' | 'Completed';
}

interface HrSelfServiceViewProps {
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  trainings: HrTrainingProgram[];
  hrEmployeeDocuments?: HrEmployeeDocument[];
  performanceReviews?: HrPerformanceReview[];
  profileRequests: HrProfileUpdateRequest[];
  notices: HrStaffNotice[];
  holidays: HrHolidayItem[];
  onSaveAttendance?: (next: AttendanceEntry[]) => void;
  onSaveLeaves?: (next: LeaveRequestRecord[]) => void;
  onSaveTrainings?: (next: HrTrainingProgram[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onSaveProfileRequests: (next: HrProfileUpdateRequest[]) => void;
  onSaveNotices: (next: HrStaffNotice[]) => void;
  onSaveHolidays: (next: HrHolidayItem[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

const TASKS_STORAGE_KEY = 'alvina_operational_tasks_v1';

export const HrSelfServiceView: React.FC<HrSelfServiceViewProps> = ({
  staff,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  trainings,
  hrEmployeeDocuments = [],
  performanceReviews = [],
  profileRequests,
  notices,
  holidays,
  onSaveAttendance,
  onSaveLeaves,
  onSaveTrainings,
  onSaveStaff,
  onSaveProfileRequests,
  onSaveNotices,
  onSaveHolidays,
  onNotify,
  userName = '',
  userEmail = '',
  userRole = 'Staff',
  staffGrantedPermissions = [],
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const canManageHr =
    ['Founder', 'Super Admin', 'Admin', 'HR Manager'].includes(userRole) ||
    staffGrantedPermissions.includes('staff.manage');

  // Strict logged-in staff scoping; never fallback to another employee's record for non-HR users
  const loggedInStaff = useMemo(() => {
    const emailLower = userEmail.trim().toLowerCase();
    const nameLower = userName.trim().toLowerCase();
    const matched =
      staff.find((s) => emailLower && s.email.toLowerCase() === emailLower) ||
      staff.find((s) => nameLower && s.name.toLowerCase() === nameLower);
    if (matched) return matched;
    return canManageHr ? staff[0] : undefined;
  }, [staff, userEmail, userName, canManageHr]);

  const [previewStaffId, setPreviewStaffId] = useState<number>(loggedInStaff?.id || 0);
  const activeStaff = canManageHr
    ? staff.find((s) => s.id === previewStaffId) || loggedInStaff
    : loggedInStaff;

  const [tab, setTab] = useState<
    | 'profile'
    | 'attendance'
    | 'leave'
    | 'salary'
    | 'documents'
    | 'performance'
    | 'training'
    | 'tasks'
    | 'notices'
  >('profile');

  // Personal info update request
  const [reqField, setReqField] = useState<HrProfileUpdateRequest['field']>('phone');
  const [reqValue, setReqValue] = useState('');
  const [reqReason, setReqReason] = useState('');

  // Leave submission
  const [leaveType, setLeaveType] = useState<LeaveRequestRecord['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');

  // HR Notices & Holidays
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [noticePriority, setNoticePriority] = useState<HrStaffNotice['priority']>('Normal');
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayDate, setHolidayDate] = useState(todayStr);

  // Tasks read/toggle
  const [tasks, setTasks] = useState<OperationalTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const myAttendance = useMemo(() => {
    if (!activeStaff) return [];
    return attendanceRecords.filter(
      (a) => a.staffId === activeStaff.id || a.staffName.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [attendanceRecords, activeStaff]);

  const todayMyRecord = useMemo(
    () => myAttendance.find((a) => a.date === todayStr),
    [myAttendance, todayStr]
  );

  const myLeaves = useMemo(() => {
    if (!activeStaff) return [];
    return leaveRequests.filter(
      (l) => l.staffId === activeStaff.id || l.staffName.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [leaveRequests, activeStaff]);

  const myPayroll = useMemo(() => {
    if (!activeStaff) return [];
    return payrollRecords.filter(
      (p) => p.staffId === activeStaff.id || p.staffName.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [payrollRecords, activeStaff]);

  const myDocuments = useMemo(() => {
    if (!activeStaff) return [];
    return hrEmployeeDocuments.filter(
      (d) =>
        d.staffId === activeStaff.id &&
        (d.visibility !== 'HR Only' || canManageHr)
    );
  }, [hrEmployeeDocuments, activeStaff, canManageHr]);

  const myPerformance = useMemo(() => {
    if (!activeStaff) return [];
    return performanceReviews.filter((r) => r.staffId === activeStaff.id);
  }, [performanceReviews, activeStaff]);

  const myTrainings = useMemo(() => {
    if (!activeStaff) return [];
    return trainings.filter((t) => t.enrollments.some((e) => e.staffId === activeStaff.id));
  }, [trainings, activeStaff]);

  const myTasks = useMemo(() => {
    if (!activeStaff) return [];
    return tasks.filter(
      (t) => t.assignedTo.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [tasks, activeStaff]);

  const myProfileRequests = useMemo(() => {
    if (!activeStaff) return [];
    return canManageHr
      ? profileRequests
      : profileRequests.filter((r) => r.staffId === activeStaff.id);
  }, [profileRequests, activeStaff, canManageHr]);

  const leaveBalanceSummary = useMemo(() => {
    const year = todayStr.slice(0, 4);
    const approved = myLeaves.filter(
      (l) => l.status === 'Approved' && l.startDate.startsWith(year)
    );
    const used = approved.reduce((sum, l) => sum + Number(l.days || 1), 0);
    return { approvedDays: used, remainingEstimate: Math.max(0, 34 - used) };
  }, [myLeaves, todayStr]);

  const handleSelfCheckInOut = () => {
    if (!activeStaff || !onSaveAttendance) return;
    const nowTime = new Date().toTimeString().slice(0, 5);
    if (!todayMyRecord) {
      const entry: AttendanceEntry = {
        id: `ATT-${Date.now().toString().slice(-6)}`,
        staffId: activeStaff.id,
        employeeId: activeStaff.employeeId,
        staffName: activeStaff.name,
        department: activeStaff.department || 'Operations',
        role: activeStaff.customRoleName || activeStaff.role,
        date: todayStr,
        timeIn: nowTime,
        status: nowTime > (activeStaff.shiftStartTime || '10:15') ? 'Late' : 'Present',
        note: 'Self Check-In (ESS)',
      };
      onSaveAttendance([entry, ...attendanceRecords]);
      onNotify?.('success', `Checked in at ${nowTime}`);
    } else if (!todayMyRecord.timeOut) {
      const [h1, m1] = todayMyRecord.timeIn.split(':').map(Number);
      const [h2, m2] = nowTime.split(':').map(Number);
      const mins = Math.max(0, h2 * 60 + m2 - (h1 * 60 + m1));
      const label = `${Math.floor(mins / 60)}h ${mins % 60}m`;
      const next = attendanceRecords.map((a) =>
        a.id === todayMyRecord.id
          ? { ...a, timeOut: nowTime, totalMinutes: mins, totalDurationLabel: label }
          : a
      );
      onSaveAttendance(next);
      onNotify?.('success', `Checked out at ${nowTime} (${label})`);
    }
  };

  const handleSubmitProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaff || !reqValue.trim()) return;
    const currentValue =
      reqField === 'phone'
        ? activeStaff.phone || '—'
        : reqField === 'email'
        ? activeStaff.email
        : reqField === 'name'
        ? activeStaff.name
        : '—';
    const item: HrProfileUpdateRequest = {
      id: `PREQ-${Date.now().toString().slice(-6)}`,
      staffId: activeStaff.id,
      staffName: activeStaff.name,
      field: reqField,
      currentValue,
      requestedValue: reqValue.trim(),
      reason: reqReason.trim() || undefined,
      status: 'Pending',
      createdAt: todayStr,
    };
    onSaveProfileRequests([item, ...profileRequests]);
    setReqValue('');
    setReqReason('');
    onNotify?.('success', 'Profile update request submitted for HR approval');
  };

  const handleReviewProfileRequest = (
    req: HrProfileUpdateRequest,
    decision: 'Approved' | 'Rejected'
  ) => {
    if (!canManageHr) return;
    const next = profileRequests.map((r) =>
      r.id === req.id
        ? { ...r, status: decision, reviewedBy: userName || 'HR', reviewedAt: todayStr }
        : r
    );
    onSaveProfileRequests(next);
    if (decision === 'Approved') {
      const target = staff.find((s) => s.id === req.staffId);
      if (target) {
        const updated: StaffMember = { ...target };
        if (req.field === 'phone') updated.phone = req.requestedValue;
        if (req.field === 'email') updated.email = req.requestedValue;
        if (req.field === 'name') updated.name = req.requestedValue;
        onSaveStaff(updated);
      }
    }
    onNotify?.('success', `Request ${decision}`);
  };

  const handleSubmitMyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaff || !leaveReason.trim()) return;
    const startMs = new Date(leaveStart).getTime();
    const endMs = new Date(leaveEnd).getTime();
    const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1);
    const rec: LeaveRequestRecord = {
      id: `LV-${Date.now().toString().slice(-6)}`,
      staffId: activeStaff.id,
      staffName: activeStaff.name,
      staffPosition: activeStaff.role,
      department: activeStaff.department || 'Operations',
      role: activeStaff.role,
      leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      days,
      reason: leaveReason.trim(),
      status: 'Pending',
      updatedAt: new Date().toISOString(),
    };
    onSaveLeaves?.([rec, ...leaveRequests]);
    setLeaveReason('');
    onNotify?.('success', 'Leave request submitted');
  };

  const handleSelfTrainingProgress = (programId: string, pct: number) => {
    if (!activeStaff || !onSaveTrainings) return;
    const next = trainings.map((p) => {
      if (p.id !== programId) return p;
      const enrollments = p.enrollments.map((en) => {
        if (en.staffId !== activeStaff.id) return en;
        const completionStatus =
          pct >= 100 ? ('Completed' as const) : pct > 0 ? ('In Progress' as const) : ('Assigned' as const);
        return {
          ...en,
          progressPercent: pct,
          completionStatus,
          completedAt: pct >= 100 ? todayStr : undefined,
        };
      });
      return { ...p, enrollments, updatedAt: new Date().toISOString() };
    });
    onSaveTrainings(next);
  };

  const handleToggleTask = (id: string) => {
    const next = tasks.map((t) => {
      if (t.id !== id) return t;
      const status: OperationalTaskItem['status'] =
        t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Completed' : 'Todo';
      return { ...t, status };
    });
    setTasks(next);
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageHr || !noticeTitle.trim() || !noticeMsg.trim()) return;
    const item: HrStaffNotice = {
      id: `NTC-${Date.now().toString().slice(-6)}`,
      title: noticeTitle.trim(),
      message: noticeMsg.trim(),
      priority: noticePriority,
      audience: 'All Staff',
      publishedBy: userName || 'Management',
      publishedAt: todayStr,
    };
    onSaveNotices([item, ...notices]);
    setNoticeTitle('');
    setNoticeMsg('');
    onNotify?.('success', 'Staff notice published');
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageHr || !holidayTitle.trim()) return;
    const item: HrHolidayItem = {
      id: `HLD-${Date.now().toString().slice(-6)}`,
      title: holidayTitle.trim(),
      date: holidayDate,
      type: 'Public Holiday',
    };
    onSaveHolidays([item, ...holidays]);
    setHolidayTitle('');
    onNotify?.('success', 'Holiday added to calendar');
  };

  const handlePrintPayslip = (p: PayrollRecord) => {
    printHtmlViaIframe(
      `Payslip - ${p.staffName} (${p.month})`,
      `
        <div class="summary-box">
          <div><strong>Employee:</strong> ${p.staffName}</div>
          <div><strong>Month:</strong> ${p.month} · <strong>Status:</strong> ${p.status}</div>
        </div>
        <table>
          <tr><td>Base Salary</td><td class="right mono">৳${p.baseSalary.toLocaleString()}</td></tr>
          <tr><td>Allowances</td><td class="right mono">৳${(p.allowances || 0).toLocaleString()}</td></tr>
          <tr><td>Bonus</td><td class="right mono">৳${p.bonus.toLocaleString()}</td></tr>
          <tr><td>Deductions</td><td class="right mono">-৳${p.deduction.toLocaleString()}</td></tr>
          <tr class="total-row"><td>Net Payable</td><td class="right mono">৳${p.netPayable.toLocaleString()}</td></tr>
        </table>
      `
    );
  };

  if (!activeStaff) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center space-y-2">
        <UserRound className="w-8 h-8 mx-auto text-[#831843]" />
        <h3 className="text-base font-bold">Staff profile not linked</h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Your login email or name does not match any linked staff directory record. Contact HR Admin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserRound className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কর্মী সেলফ সার্ভিস পোর্টাল' : 'Employee Self Service (ESS)'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Personal profile, self attendance, leave balance &amp; applications, payslips, documents, performance, training, tasks, and notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSaveAttendance && (
            <button
              type="button"
              onClick={handleSelfCheckInOut}
              disabled={Boolean(todayMyRecord?.timeOut)}
              className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {!todayMyRecord
                  ? 'Self Check In'
                  : !todayMyRecord.timeOut
                  ? 'Self Check Out'
                  : `Checked Out (${todayMyRecord.totalDurationLabel || 'Done'})`}
              </span>
            </button>
          )}
          {canManageHr && staff.length > 0 && (
            <select
              value={activeStaff.id}
              onChange={(e) => setPreviewStaffId(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  Portal: {s.name} ({s.role})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'profile', label: 'My Profile' },
            { id: 'attendance', label: 'My Attendance' },
            { id: 'leave', label: 'My Leave' },
            { id: 'salary', label: 'My Payroll & Slips' },
            { id: 'documents', label: `My Documents (${myDocuments.length})` },
            { id: 'performance', label: `My Performance (${myPerformance.length})` },
            { id: 'training', label: `My Training (${myTrainings.length})` },
            { id: 'tasks', label: `My Tasks (${myTasks.length})` },
            { id: 'notices', label: `Notices & Holidays (${notices.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-xl cursor-pointer ${
              tab === t.id
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* PROFILE */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold">Employee Profile</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[var(--admin-text-muted)]">Full Name</div>
                <div className="font-bold">{activeStaff.name}</div>
              </div>
              <div>
                <div className="text-[var(--admin-text-muted)]">Role &amp; Dept</div>
                <div className="font-bold text-[#831843]">
                  {activeStaff.customRoleName || activeStaff.role} ·{' '}
                  {activeStaff.department || 'Operations'}
                </div>
              </div>
              <div>
                <div className="text-[var(--admin-text-muted)]">Email</div>
                <div className="font-mono">{activeStaff.email}</div>
              </div>
              <div>
                <div className="text-[var(--admin-text-muted)]">Phone</div>
                <div className="font-mono">{activeStaff.phone || '—'}</div>
              </div>
              <div>
                <div className="text-[var(--admin-text-muted)]">Shift</div>
                <div>
                  {activeStaff.shiftName || 'Regular'} ({activeStaff.shiftStartTime || '10:00'} -{' '}
                  {activeStaff.shiftEndTime || '20:00'})
                </div>
              </div>
              <div>
                <div className="text-[var(--admin-text-muted)]">Monthly Base Salary</div>
                <div className="font-mono font-bold text-emerald-500">
                  ৳{(activeStaff.salaryAmount || 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmitProfileUpdate}
            className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
          >
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-[#831843]" />
              <span>Request Personal Info Update</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={reqField}
                onChange={(e) => setReqField(e.target.value as HrProfileUpdateRequest['field'])}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="phone">Phone Number</option>
                <option value="email">Email Address</option>
                <option value="name">Display Name</option>
                <option value="other">Other Details</option>
              </select>
              <input
                type="text"
                required
                placeholder="New Requested Value"
                value={reqValue}
                onChange={(e) => setReqValue(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                type="text"
                placeholder="Reason (Optional)"
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              Submit Update Request
            </button>
          </form>

          {myProfileRequests.length > 0 && (
            <div className="lg:col-span-2 bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] font-bold">
                Personal Info Update Requests
              </div>
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="p-3">Staff</th>
                    <th className="p-3">Field</th>
                    <th className="p-3">Change</th>
                    <th className="p-3">Status</th>
                    {canManageHr && <th className="p-3 text-right">HR Review</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {myProfileRequests.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-semibold">{r.staffName}</td>
                      <td className="p-3 uppercase text-[var(--admin-text-muted)]">{r.field}</td>
                      <td className="p-3">
                        {r.currentValue} → <strong>{r.requestedValue}</strong>
                      </td>
                      <td className="p-3">{r.status}</td>
                      {canManageHr && (
                        <td className="p-3 text-right">
                          {r.status === 'Pending' && (
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleReviewProfileRequest(r, 'Approved')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-500 font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReviewProfileRequest(r, 'Rejected')}
                                className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-500 font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-[#831843]" />
              <span>{activeStaff.name} — Attendance History</span>
            </span>
            <span className="font-mono text-[var(--admin-text-muted)]">
              {myAttendance.length} records
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Time In</th>
                  <th className="p-3.5">Time Out</th>
                  <th className="p-3.5">Duration</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {myAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No attendance records found. Use &quot;Self Check In&quot; above.
                    </td>
                  </tr>
                ) : (
                  myAttendance.map((a) => (
                    <tr key={a.id}>
                      <td className="p-3.5 font-mono">{a.date}</td>
                      <td className="p-3.5 font-mono text-emerald-500">{a.timeIn}</td>
                      <td className="p-3.5 font-mono">{a.timeOut || '—'}</td>
                      <td className="p-3.5">{a.totalDurationLabel || '—'}</td>
                      <td className="p-3.5 font-bold">{a.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LEAVE */}
      {tab === 'leave' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Approved Leave Days (YTD)</div>
              <div className="text-xl font-black font-mono mt-1">
                {leaveBalanceSummary.approvedDays}d
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Estimated Remaining Quota</div>
              <div className="text-xl font-black font-mono text-emerald-500 mt-1">
                {leaveBalanceSummary.remainingEstimate}d
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Pending Requests</div>
              <div className="text-xl font-black font-mono text-amber-500 mt-1">
                {myLeaves.filter((l) => l.status === 'Pending').length}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmitMyLeave}
            className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Leave Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveRequestRecord['leaveType'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Emergency">Emergency</option>
                <option value="Annual">Annual</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">From</label>
              <input
                type="date"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">To</label>
              <input
                type="date"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Reason *</label>
              <input
                type="text"
                required
                placeholder="Reason"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <CalendarX className="w-3.5 h-3.5" /> Apply Leave
            </button>
          </form>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Dates</th>
                  <th className="p-3.5">Days</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {myLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No leave applications submitted yet.
                    </td>
                  </tr>
                ) : (
                  myLeaves.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 font-semibold">{l.leaveType}</td>
                      <td className="p-3.5 font-mono">
                        {l.startDate} → {l.endDate}
                      </td>
                      <td className="p-3.5 font-mono">{l.days}d</td>
                      <td className="p-3.5 text-[var(--admin-text-muted)]">{l.reason}</td>
                      <td className="p-3.5 font-bold">{l.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SALARY SLIPS */}
      {tab === 'salary' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] font-bold flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#831843]" />
            <span>{activeStaff.name} — Salary Slips</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3.5">Month</th>
                  <th className="p-3.5 text-right">Base Salary</th>
                  <th className="p-3.5 text-right">Bonus</th>
                  <th className="p-3.5 text-right">Deduction</th>
                  <th className="p-3.5 text-right">Net Payable</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {myPayroll.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No salary slips generated for {activeStaff.name} yet.
                    </td>
                  </tr>
                ) : (
                  myPayroll.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-mono font-bold">{p.month}</td>
                      <td className="p-3.5 text-right font-mono">৳{p.baseSalary.toLocaleString()}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-500">
                        +৳{p.bonus.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right font-mono text-rose-500">
                        -৳{p.deduction.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right font-mono font-black">
                        ৳{p.netPayable.toLocaleString()}
                      </td>
                      <td className="p-3.5 font-bold">{p.status}</td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handlePrintPayslip(p)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" /> Print Slip
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MY DOCUMENTS */}
      {tab === 'documents' && (
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Folder className="w-4 h-4 text-[#831843]" />
            <span>My Documents ({myDocuments.length})</span>
          </div>
          {myDocuments.length === 0 ? (
            <div className="p-6 text-center text-[var(--admin-text-muted)]">
              No employee-visible documents uploaded for you yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {myDocuments.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between items-center gap-2"
                >
                  <div>
                    <div className="font-bold">{d.title}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {d.category} · Uploaded {d.uploadedAt}
                    </div>
                  </div>
                  {d.fileDataUrl && (
                    <a
                      href={d.fileDataUrl}
                      download={d.fileName || d.title}
                      className="keep-white px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Download
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MY PERFORMANCE */}
      {tab === 'performance' && (
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#831843]" />
            <span>My Performance Appraisals</span>
          </div>
          {myPerformance.length === 0 ? (
            <div className="p-6 text-center text-[var(--admin-text-muted)]">
              No performance appraisals recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {myPerformance.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5"
                >
                  <div className="flex justify-between font-bold">
                    <span>
                      {r.periodType} ({r.periodLabel}) · {r.ratingLabel}
                    </span>
                    <span className="font-mono text-[#831843]">{r.overallScore}%</span>
                  </div>
                  <div className="text-[var(--admin-text-muted)]">{r.goalsSummary}</div>
                  <div>
                    <strong>Manager Feedback:</strong> {r.managerFeedback}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MY TRAINING */}
      {tab === 'training' && (
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[#831843]" />
            <span>My Assigned Training Programs</span>
          </div>
          {myTrainings.length === 0 ? (
            <div className="p-6 text-center text-[var(--admin-text-muted)]">
              No training sessions assigned to {activeStaff.name}.
            </div>
          ) : (
            <div className="space-y-3">
              {myTrainings.map((t) => {
                const mine = t.enrollments.find((e) => e.staffId === activeStaff.id);
                return (
                  <div
                    key={t.id}
                    className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2"
                  >
                    <div className="flex justify-between font-bold">
                      <span>{t.title}</span>
                      <span className="text-[#831843]">{mine?.completionStatus}</span>
                    </div>
                    <div className="text-[var(--admin-text-muted)]">
                      {t.scheduleDate} {t.scheduleTime} · {t.mode} · Trainer: {t.trainer}
                    </div>
                    {mine && onSaveTrainings && (
                      <div className="flex items-center gap-3">
                        <span className="text-[11px]">My Progress:</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={10}
                          value={mine.progressPercent}
                          onChange={(e) =>
                            handleSelfTrainingProgress(t.id, Number(e.target.value))
                          }
                          className="w-40"
                        />
                        <span className="font-mono font-bold">{mine.progressPercent}%</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY TASKS */}
      {tab === 'tasks' && (
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <ListTodo className="w-4 h-4 text-[#831843]" />
            <span>My Assigned Operational Tasks</span>
          </div>
          {myTasks.length === 0 ? (
            <div className="p-6 text-center text-[var(--admin-text-muted)]">
              No operational tasks assigned to {activeStaff.name}.
            </div>
          ) : (
            <div className="space-y-2">
              {myTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between items-center"
                >
                  <div>
                    <div className="font-bold">{t.title}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      Priority: {t.priority} · Due: {t.deadline}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleTask(t.id)}
                    className="keep-white px-3 py-1 rounded-lg bg-[#831843] text-white font-bold cursor-pointer"
                  >
                    {t.status}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTICES & HOLIDAYS */}
      {tab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-4">
            {canManageHr && (
              <form
                onSubmit={handlePublishNotice}
                className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
              >
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#831843]" /> Publish Staff Notice
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Notice Title *"
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    className="md:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                  <select
                    value={noticePriority}
                    onChange={(e) => setNoticePriority(e.target.value as HrStaffNotice['priority'])}
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Notice Message *"
                    value={noticeMsg}
                    onChange={(e) => setNoticeMsg(e.target.value)}
                    className="md:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <button
                  type="submit"
                  className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
                >
                  Publish Notice
                </button>
              </form>
            )}
            <div className="space-y-2.5">
              {notices.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  No notices published yet.
                </div>
              ) : (
                notices.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-[#831843]" /> {n.title}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)]">
                        {n.priority}
                      </span>
                    </div>
                    <p className="text-[var(--admin-text-muted)]">{n.message}</p>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {n.publishedBy} · {n.publishedAt}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#831843]" /> Company Holiday Calendar
            </h4>
            {canManageHr && (
              <form onSubmit={handleAddHoliday} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Holiday name"
                  value={holidayTitle}
                  onChange={(e) => setHolidayTitle(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <button
                  type="submit"
                  className="keep-white px-3 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}
            <div className="space-y-2">
              {holidays.length === 0 ? (
                <div className="py-4 text-[var(--admin-text-muted)]">No holidays listed yet.</div>
              ) : (
                holidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)]"
                  >
                    <div>
                      <div className="font-bold">{h.title}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{h.type}</div>
                    </div>
                    <span className="font-mono text-[#831843] font-bold">{h.date}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
