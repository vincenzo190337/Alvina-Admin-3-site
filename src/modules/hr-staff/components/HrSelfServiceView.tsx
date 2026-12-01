import React, { useState, useMemo } from 'react';
import {
  StaffMember,
  AttendanceEntry,
  LeaveRequestRecord,
  PayrollRecord,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrHolidayItem,
  HrTrainingProgram,
  Language,
} from '../../../types';
import {
  UserRound,
  CalendarCheck,
  CalendarX,
  Wallet,
  Bell,
  Calendar,
  Edit3,
  CheckCircle2,
  XCircle,
  Plus,
} from 'lucide-react';

interface HrSelfServiceViewProps {
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  trainings: HrTrainingProgram[];
  profileRequests: HrProfileUpdateRequest[];
  notices: HrStaffNotice[];
  holidays: HrHolidayItem[];
  onSaveLeaves?: (next: LeaveRequestRecord[]) => void;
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

export const HrSelfServiceView: React.FC<HrSelfServiceViewProps> = ({
  staff,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  trainings,
  profileRequests,
  notices,
  holidays,
  onSaveLeaves,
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
    userRole === 'Founder' ||
    userRole === 'Super Admin' ||
    userRole === 'Admin' ||
    userRole === 'HR Manager' ||
    staffGrantedPermissions.includes('staff.manage');

  // Identify logged-in employee strictly; never leak another employee's record via staff[0] fallback for non-HR users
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

  const [tab, setTab] = useState<'profile' | 'attendance' | 'leave' | 'salary' | 'schedule' | 'notices'>('profile');

  // Personal info update request state
  const [reqField, setReqField] = useState<HrProfileUpdateRequest['field']>('phone');
  const [reqValue, setReqValue] = useState('');
  const [reqReason, setReqReason] = useState('');

  // Leave request submission state
  const [leaveType, setLeaveType] = useState<LeaveRequestRecord['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');

  // Notice & Holiday creation (HR only)
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [noticePriority, setNoticePriority] = useState<HrStaffNotice['priority']>('Normal');
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayDate, setHolidayDate] = useState(todayStr);
  const [holidayType, setHolidayType] = useState<HrHolidayItem['type']>('Public Holiday');

  const myAttendance = useMemo(() => {
    if (!activeStaff) return [];
    return attendanceRecords.filter(
      (a) => a.staffId === activeStaff.id || a.staffName.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [attendanceRecords, activeStaff]);

  const myLeaves = useMemo(() => {
    if (!activeStaff) return [];
    return leaveRequests.filter((l) => l.staffName.toLowerCase() === activeStaff.name.toLowerCase());
  }, [leaveRequests, activeStaff]);

  const myPayroll = useMemo(() => {
    if (!activeStaff) return [];
    return payrollRecords.filter(
      (p) => p.staffId === activeStaff.id || p.staffName.toLowerCase() === activeStaff.name.toLowerCase()
    );
  }, [payrollRecords, activeStaff]);

  const myTrainings = useMemo(() => {
    if (!activeStaff) return [];
    return trainings.filter((t) => t.enrollments.some((e) => e.staffId === activeStaff.id));
  }, [trainings, activeStaff]);

  const myProfileRequests = useMemo(() => {
    if (!activeStaff) return [];
    return canManageHr
      ? profileRequests
      : profileRequests.filter((r) => r.staffId === activeStaff.id);
  }, [profileRequests, activeStaff, canManageHr]);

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
    onNotify?.('success', isBn ? 'প্রোফাইল পরিবর্তনের আবেদন পাঠানো হয়েছে' : 'Profile update request submitted for HR approval');
  };

  const handleReviewProfileRequest = (req: HrProfileUpdateRequest, decision: 'Approved' | 'Rejected') => {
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
      staffName: activeStaff.name,
      staffPosition: activeStaff.role,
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
    onNotify?.('success', isBn ? 'ছুটির আবেদন জমা হয়েছে' : 'Leave request submitted');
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
    onNotify?.('success', isBn ? 'স্টাফ নোটিশ প্রকাশিত হয়েছে' : 'Staff notice published');
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageHr || !holidayTitle.trim()) return;
    const item: HrHolidayItem = {
      id: `HLD-${Date.now().toString().slice(-6)}`,
      title: holidayTitle.trim(),
      date: holidayDate,
      type: holidayType,
    };
    onSaveHolidays([item, ...holidays]);
    setHolidayTitle('');
    onNotify?.('success', isBn ? 'ছুটির দিন যোগ করা হয়েছে' : 'Holiday added to calendar');
  };

  if (!activeStaff) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-2">
        <UserRound className="w-8 h-8 mx-auto text-[#2563EB]" />
        <h3 className="text-base font-bold text-[var(--admin-text)]">
          {isBn ? 'স্টাফ প্রোফাইল লিংক করা নেই' : 'Staff profile not linked'}
        </h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          {isBn
            ? 'আপনার লগইন অ্যাকাউন্টের ইমেইল বা নাম কোনো সক্রিয় স্টাফ রেকর্ডের সাথে মেলেনি।'
            : 'Your login email or name does not match any linked staff directory record. Contact HR Admin.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserRound className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'কর্মী সেলফ সার্ভিস পোর্টাল' : 'Employee Self Service (ESS)'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'নিজস্ব প্রোফাইল, উপস্থিতি, ছুটির আবেদন, বেতন স্লিপ, ছুটির তালিকা ও অফিসিয়াল নোটিশ দেখুন'
              : 'Access your personal profile, attendance history, leave applications, salary slips, holidays, and HR notices'}
          </p>
        </div>

        {canManageHr && staff.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--admin-text-muted)]">{isBn ? 'স্টাফ প্রিভিউ:' : 'View Portal As:'}</span>
            <select
              value={activeStaff?.id || 0}
              onChange={(e) => setPreviewStaffId(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'profile' as const, label: isBn ? 'আমার প্রোফাইল' : 'My Profile' },
          { id: 'attendance' as const, label: isBn ? 'আমার উপস্থিতি' : 'My Attendance' },
          { id: 'leave' as const, label: isBn ? 'আমার ছুটি' : 'My Leaves' },
          { id: 'salary' as const, label: isBn ? 'বেতন স্লিপ' : 'Salary Slips' },
          { id: 'schedule' as const, label: isBn ? 'শিডিউল ও ছুটি তালিকা' : 'Schedule & Holidays' },
          { id: 'notices' as const, label: isBn ? 'স্টাফ নোটিশ' : `Notices (${notices.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              tab === t.id
                ? 'keep-white bg-[#2563EB] text-white'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Profile & Personal Info Update */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">{isBn ? 'ব্যক্তিগত তথ্য' : 'Employee Profile'}</h4>
            {activeStaff ? (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[var(--admin-text-muted)]">Full Name</div>
                  <div className="font-bold text-[var(--admin-text)]">{activeStaff.name}</div>
                </div>
                <div>
                  <div className="text-[var(--admin-text-muted)]">Role</div>
                  <div className="font-bold text-[#2563EB]">{activeStaff.role}</div>
                </div>
                <div>
                  <div className="text-[var(--admin-text-muted)]">Email</div>
                  <div className="font-semibold text-[var(--admin-text)]">{activeStaff.email}</div>
                </div>
                <div>
                  <div className="text-[var(--admin-text-muted)]">Phone</div>
                  <div className="font-semibold text-[var(--admin-text)]">{activeStaff.phone || '—'}</div>
                </div>
                <div>
                  <div className="text-[var(--admin-text-muted)]">Status</div>
                  <div className="font-bold text-emerald-400">{activeStaff.status}</div>
                </div>
                <div>
                  <div className="text-[var(--admin-text-muted)]">Monthly Base Salary</div>
                  <div className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                    ৳{(activeStaff.salaryAmount || 0).toLocaleString()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[var(--admin-text-muted)]">No matching staff profile found.</div>
            )}
          </div>

          <form onSubmit={handleSubmitProfileUpdate} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
            <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'তথ্য পরিবর্তনের আবেদন' : 'Request Personal Info Update'}</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select value={reqField} onChange={(e) => setReqField(e.target.value as HrProfileUpdateRequest['field'])} className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <option value="phone">Phone Number</option>
                <option value="email">Email Address</option>
                <option value="name">Display Name</option>
                <option value="other">Other Details</option>
              </select>
              <input type="text" required placeholder="New Requested Value" value={reqValue} onChange={(e) => setReqValue(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              <input type="text" placeholder="Reason (Optional)" value={reqReason} onChange={(e) => setReqReason(e.target.value)} className="md:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            </div>
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
              {isBn ? 'আবেদন পাঠান' : 'Submit Update Request'}
            </button>
          </form>

          {myProfileRequests.length > 0 && (
            <div className="lg:col-span-2 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'প্রোফাইল আপডেট আবেদনসমূহ' : 'Personal Info Update Requests'}
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[10px] uppercase text-[var(--admin-text-muted)]">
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
                      <td className="p-3 font-semibold text-[var(--admin-text)]">{r.staffName}</td>
                      <td className="p-3 uppercase text-[var(--admin-text-muted)]">{r.field}</td>
                      <td className="p-3 text-[var(--admin-text)]">{r.currentValue} → <strong>{r.requestedValue}</strong></td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300' : r.status === 'Rejected' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                          {r.status}
                        </span>
                      </td>
                      {canManageHr && (
                        <td className="p-3 text-right">
                          {r.status === 'Pending' && (
                            <div className="inline-flex gap-1.5">
                              <button type="button" onClick={() => handleReviewProfileRequest(r, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Approve</button>
                              <button type="button" onClick={() => handleReviewProfileRequest(r, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-semibold cursor-pointer inline-flex items-center gap-1"><XCircle className="w-3 h-3" />Reject</button>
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

      {/* My Attendance */}
      {tab === 'attendance' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-emerald-400" />
              <span>{activeStaff?.name} — {isBn ? 'উপস্থিতি রেকর্ড' : 'Attendance History'}</span>
            </span>
            <span className="font-mono text-[var(--admin-text-muted)] tabular-nums">{myAttendance.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[10px] uppercase text-[var(--admin-text-muted)]">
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
                  <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">No attendance records found.</td></tr>
                ) : (
                  myAttendance.map((a) => (
                    <tr key={a.id}>
                      <td className="p-3.5 font-mono text-[var(--admin-text)]">{a.date}</td>
                      <td className="p-3.5 font-mono text-emerald-400">{a.timeIn}</td>
                      <td className="p-3.5 font-mono text-[var(--admin-text)]">{a.timeOut || '—'}</td>
                      <td className="p-3.5 text-[var(--admin-text-muted)]">{a.totalDurationLabel || '—'}</td>
                      <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-text)]">{a.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* My Leaves */}
      {tab === 'leave' && (
        <div className="space-y-4">
          <form onSubmit={handleSubmitMyLeave} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-5 gap-3 text-xs items-end">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Leave Type</label>
              <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRequestRecord['leaveType'])} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Emergency">Emergency</option>
                <option value="Annual">Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">From</label>
              <input type="date" value={leaveStart} onChange={(e) => setLeaveStart(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">To</label>
              <input type="date" value={leaveEnd} onChange={(e) => setLeaveEnd(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Reason *</label>
              <input type="text" required placeholder="Reason for leave" value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            </div>
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center justify-center gap-1 cursor-pointer">
              <CalendarX className="w-3.5 h-3.5" />
              <span>{isBn ? 'ছুটির আবেদন' : 'Apply Leave'}</span>
            </button>
          </form>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[10px] uppercase text-[var(--admin-text-muted)]">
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
                  <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">No leave applications submitted yet.</td></tr>
                ) : (
                  myLeaves.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 font-semibold text-[var(--admin-text)]">{l.leaveType}</td>
                      <td className="p-3.5 font-mono text-[var(--admin-text)]">{l.startDate} → {l.endDate}</td>
                      <td className="p-3.5 font-mono tabular-nums">{l.days}d</td>
                      <td className="p-3.5 text-[var(--admin-text-muted)]">{l.reason}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300' : l.status === 'Rejected' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Salary Slips */}
      {tab === 'salary' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>{activeStaff?.name} — {isBn ? 'বেতন ও পে-স্লিপ' : 'Salary Slips'}</span>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3.5">Month</th>
                  <th className="p-3.5 text-right">Base Salary</th>
                  <th className="p-3.5 text-right">Bonus</th>
                  <th className="p-3.5 text-right">Deduction</th>
                  <th className="p-3.5 text-right">Net Payable</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {myPayroll.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No salary slips generated for {activeStaff?.name} yet.</td></tr>
                ) : (
                  myPayroll.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{p.month}</td>
                      <td className="p-3.5 text-right font-mono tabular-nums">৳{p.baseSalary.toLocaleString()}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-400 tabular-nums">+৳{p.bonus.toLocaleString()}</td>
                      <td className="p-3.5 text-right font-mono text-rose-400 tabular-nums">-৳{p.deduction.toLocaleString()}</td>
                      <td className="p-3.5 text-right font-mono font-black text-[var(--admin-text)] tabular-nums">৳{p.netPayable.toLocaleString()}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'Paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                          {p.status} {p.paidAt ? `(${p.paidAt})` : ''}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule & Holidays */}
      {tab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'ছুটির ক্যালেন্ডার (Holiday List)' : 'Company Holiday List'}</span>
            </h4>
            {canManageHr && (
              <form onSubmit={handleAddHoliday} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <input type="text" required placeholder="Holiday name" value={holidayTitle} onChange={(e) => setHolidayTitle(e.target.value)} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
                <input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
                <button type="submit" className="keep-white px-3 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Add Holiday</button>
              </form>
            )}
            <div className="space-y-2 text-xs">
              {holidays.length === 0 ? (
                <div className="text-[var(--admin-text-muted)] py-4">No holidays listed yet.</div>
              ) : (
                holidays.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{h.title}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{h.type}</div>
                    </div>
                    <span className="font-mono text-[#2563EB] font-bold">{h.date}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'আমার ট্রেনিং ও কাজের শিডিউল' : 'My Assigned Training & Schedule'}
            </h4>
            {myTrainings.length === 0 ? (
              <div className="text-xs text-[var(--admin-text-muted)] py-4">No training sessions scheduled for {activeStaff?.name}.</div>
            ) : (
              <div className="space-y-2 text-xs">
                {myTrainings.map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="font-bold text-[var(--admin-text)]">{t.title}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{t.scheduleDate} {t.scheduleTime} • {t.mode} • Trainer: {t.trainer}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Staff Notices */}
      {tab === 'notices' && (
        <div className="space-y-4">
          {canManageHr && (
            <form onSubmit={handlePublishNotice} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
              <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'নতুন স্টাফ নোটিশ প্রকাশ' : 'Publish Staff Notice'}</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input type="text" required placeholder="Notice Title *" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} className="md:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
                <select value={noticePriority} onChange={(e) => setNoticePriority(e.target.value as HrStaffNotice['priority'])} className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
                <input type="text" required placeholder="Notice Message *" value={noticeMsg} onChange={(e) => setNoticeMsg(e.target.value)} className="md:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
              <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Publish Notice</button>
            </form>
          )}

          <div className="space-y-3">
            {notices.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
                No notices published yet.
              </div>
            ) : (
              notices.map((n) => (
                <div key={n.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#2563EB]" />
                      <h5 className="text-sm font-bold text-[var(--admin-text)]">{n.title}</h5>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.priority === 'Urgent' ? 'bg-rose-500/20 text-rose-300' : n.priority === 'Important' ? 'bg-amber-500/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'}`}>
                      {n.priority}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--admin-text-muted)]">{n.message}</p>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Published by {n.publishedBy} on {n.publishedAt}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
