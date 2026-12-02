import React, { useMemo, useState } from 'react';
import {
  ApprovalRequest,
  AttendanceEntry,
  BusinessCategoryScope,
  HrActivityLog,
  HrCandidate,
  HrEmployeeDocument,
  HrHolidayItem,
  HrJobVacancy,
  HrOffboardingRecord,
  HrOnboardingRecord,
  HrPerformanceReview,
  HrStaffNotice,
  HrTrainingProgram,
  Language,
  LeaveRequestRecord,
  PayrollRecord,
  StaffMember,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  DateFilterPreset,
  matchesDatePreset,
} from '../../../utils/businessCategory';
import { printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Gift,
  ListTodo,
  Plus,
  Printer,
  Trash2,
  Users,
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

interface HrOverviewViewProps {
  staff: StaffMember[];
  approvals: ApprovalRequest[];
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  hrVacancies: HrJobVacancy[];
  hrCandidates: HrCandidate[];
  hrOnboardings: HrOnboardingRecord[];
  hrTrainings: HrTrainingProgram[];
  hrEmployeeDocuments: HrEmployeeDocument[];
  hrNotices: HrStaffNotice[];
  hrHolidays: HrHolidayItem[];
  hrOffboardings: HrOffboardingRecord[];
  hrPerformanceReviews: HrPerformanceReview[];
  hrActivityLogs: HrActivityLog[];
  userRole: string;
  staffGrantedPermissions: string[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const TASKS_STORAGE_KEY = 'alvina_operational_tasks_v1';

export const HrOverviewView: React.FC<HrOverviewViewProps> = ({
  staff,
  approvals,
  onUpdateApproval,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  hrVacancies,
  hrCandidates,
  hrOnboardings,
  hrTrainings,
  hrEmployeeDocuments,
  hrHolidays,
  hrOffboardings,
  hrPerformanceReviews,
  hrActivityLogs,
  userRole,
  staffGrantedPermissions,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  const canViewPayroll =
    ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Accountant', 'Accounts Manager', 'Manager'].includes(
      userRole
    ) ||
    staffGrantedPermissions.includes('staff.manage') ||
    staffGrantedPermissions.includes('payments.manage');

  // Filters
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [empTypeFilter, setEmpTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategoryScope>('All');

  // Operational Tasks (persisted in localStorage)
  const [tasks, setTasks] = useState<OperationalTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState(staff[0]?.name || '');
  const [newTaskPriority, setNewTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [newTaskDeadline, setNewTaskDeadline] = useState(todayStr);

  const departments = useMemo(() => {
    const s = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((m) => m.department && s.add(m.department));
    return Array.from(s);
  }, [staff]);

  const roles = useMemo(() => {
    const s = new Set<string>();
    staff.forEach((m) => s.add(m.customRoleName || m.role));
    return Array.from(s);
  }, [staff]);

  const filteredStaff = useMemo(() => {
    return staff.filter((m) => {
      if (deptFilter !== 'All' && (m.department || 'Operations') !== deptFilter) return false;
      if (roleFilter !== 'All' && (m.customRoleName || m.role) !== roleFilter) return false;
      if (empTypeFilter !== 'All' && (m.employmentType || 'Full Time') !== empTypeFilter)
        return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (
        categoryFilter !== 'All' &&
        (m.businessCategory || 'All') !== 'All' &&
        m.businessCategory !== categoryFilter
      ) {
        return false;
      }
      if (datePreset !== 'all') {
        const refDate = m.joiningDate || m.createdAt?.slice(0, 10);
        if (refDate && !matchesDatePreset(refDate, datePreset, customFrom, customTo)) return false;
      }
      return true;
    });
  }, [
    staff,
    deptFilter,
    roleFilter,
    empTypeFilter,
    statusFilter,
    categoryFilter,
    datePreset,
    customFrom,
    customTo,
  ]);

  const filteredStaffIds = useMemo(() => new Set(filteredStaff.map((s) => s.id)), [filteredStaff]);
  const filteredStaffNames = useMemo(
    () => new Set(filteredStaff.map((s) => s.name.toLowerCase())),
    [filteredStaff]
  );

  // KPI Metrics (100% derived from live state)
  const totalStaff = filteredStaff.length;
  const activeStaff = filteredStaff.filter((s) => s.status === 'Active').length;
  const inactiveStaff = filteredStaff.filter((s) => s.status === 'Inactive').length;
  const newEmployeesThisMonth = filteredStaff.filter(
    (s) => (s.joiningDate || s.createdAt || '').slice(0, 7) === currentMonth
  ).length;

  const openVacancies = hrVacancies.filter((v) => v.status === 'Open').length;
  const activeCandidates = hrCandidates.filter(
    (c) => c.stage !== 'Rejected' && c.stage !== 'Hired'
  ).length;
  const pendingOnboardings = hrOnboardings.filter((o) => o.status !== 'Completed').length;

  const todayAttendance = useMemo(() => {
    const todayRows = attendanceRecords.filter(
      (a) =>
        a.date === todayStr &&
        ((a.staffId && filteredStaffIds.has(a.staffId)) ||
          filteredStaffNames.has(a.staffName.toLowerCase()))
    );
    const present = todayRows.filter((a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day').length;
    const onLeave = todayRows.filter((a) => a.status === 'Leave' || a.status === 'On Leave').length;
    const absent = Math.max(0, activeStaff - present - onLeave);
    return { present, onLeave, absent, totalRows: todayRows.length };
  }, [attendanceRecords, todayStr, filteredStaffIds, filteredStaffNames, activeStaff]);

  const pendingLeaves = leaveRequests.filter(
    (l) =>
      l.status === 'Pending' &&
      ((l.staffId && filteredStaffIds.has(l.staffId)) ||
        filteredStaffNames.has(l.staffName.toLowerCase()))
  );

  const totalPayrollThisMonth = useMemo(() => {
    const monthRows = payrollRecords.filter(
      (p) => p.month === currentMonth && filteredStaffIds.has(p.staffId)
    );
    if (monthRows.length > 0) {
      return monthRows.reduce((s, r) => s + Number(r.netPayable || 0), 0);
    }
    return filteredStaff
      .filter((s) => s.status === 'Active')
      .reduce((s, m) => s + Number(m.salaryAmount || 0) + Number(m.allowances || 0), 0);
  }, [payrollRecords, currentMonth, filteredStaffIds, filteredStaff]);

  // Upcoming Birthdays & Work Anniversaries (next 45 days)
  const upcomingMilestones = useMemo(() => {
    const now = new Date();
    const list: { id: string; type: 'Birthday' | 'Anniversary'; name: string; role: string; dateLabel: string; daysAway: number }[] = [];

    const checkAnnualDate = (isoDate?: string): { daysAway: number; label: string } | null => {
      if (!isoDate || isoDate.length < 10) return null;
      const [, mm, dd] = isoDate.slice(0, 10).split('-').map(Number);
      if (!mm || !dd) return null;
      let target = new Date(now.getFullYear(), mm - 1, dd);
      const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (target < todayZero) target = new Date(now.getFullYear() + 1, mm - 1, dd);
      const diffDays = Math.round((target.getTime() - todayZero.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 45) {
        return {
          daysAway: diffDays,
          label: target.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        };
      }
      return null;
    };

    filteredStaff.forEach((m) => {
      const bday = checkAnnualDate(m.dateOfBirth);
      if (bday) {
        list.push({
          id: `bday-${m.id}`,
          type: 'Birthday',
          name: m.name,
          role: m.customRoleName || m.role,
          dateLabel: bday.label,
          daysAway: bday.daysAway,
        });
      }
      const anniv = checkAnnualDate(m.joiningDate);
      if (anniv && m.joiningDate && m.joiningDate.slice(0, 4) !== String(now.getFullYear())) {
        list.push({
          id: `ann-${m.id}`,
          type: 'Anniversary',
          name: m.name,
          role: m.customRoleName || m.role,
          dateLabel: anniv.label,
          daysAway: anniv.daysAway,
        });
      }
    });

    return list.sort((a, b) => a.daysAway - b.daysAway);
  }, [filteredStaff]);

  // Upcoming Events (Holidays, Scheduled Interviews, Upcoming Trainings)
  const upcomingEvents = useMemo(() => {
    const events: { id: string; date: string; category: string; title: string }[] = [];
    hrHolidays
      .filter((h) => h.date >= todayStr)
      .forEach((h) =>
        events.push({ id: `hol-${h.id}`, date: h.date, category: h.type, title: h.title })
      );
    hrCandidates
      .filter((c) => c.stage === 'Interview Scheduled' && c.interviewDate && c.interviewDate >= todayStr)
      .forEach((c) =>
        events.push({
          id: `int-${c.id}`,
          date: c.interviewDate || todayStr,
          category: 'Interview',
          title: `${c.name} (${c.vacancyTitle})`,
        })
      );
    hrTrainings
      .filter((t) => t.scheduleDate >= todayStr && t.status !== 'Cancelled' && t.status !== 'Completed')
      .forEach((t) =>
        events.push({
          id: `trn-${t.id}`,
          date: t.scheduleDate,
          category: 'Training',
          title: t.title,
        })
      );
    return events.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  }, [hrHolidays, hrCandidates, hrTrainings, todayStr]);

  // Staff Growth Chart (last 6 months from joiningDate/createdAt)
  const growthSeries = useMemo(() => {
    const months: string[] = [];
    const base = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    return months.map((ym) => {
      const cumulative = filteredStaff.filter((s) => {
        const j = (s.joiningDate || s.createdAt || '2024-01-01').slice(0, 7);
        return j <= ym;
      }).length;
      const joinedInMonth = filteredStaff.filter(
        (s) => (s.joiningDate || s.createdAt || '').slice(0, 7) === ym
      ).length;
      return { ym, cumulative, joinedInMonth };
    });
  }, [filteredStaff]);

  const maxGrowth = Math.max(1, ...growthSeries.map((g) => g.cumulative));

  // Breakdown maps
  const deptBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredStaff.forEach((s) => {
      const d = s.department || 'Operations';
      map.set(d, (map.get(d) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredStaff]);

  const roleBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredStaff.forEach((s) => {
      const r = s.customRoleName || s.role;
      map.set(r, (map.get(r) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredStaff]);

  const recentStaff = useMemo(() => {
    return [...filteredStaff]
      .sort((a, b) =>
        (b.joiningDate || b.createdAt || '').localeCompare(a.joiningDate || a.createdAt || '')
      )
      .slice(0, 5);
  }, [filteredStaff]);

  const avgPerfScore = useMemo(() => {
    const relevant = hrPerformanceReviews.filter((r) => filteredStaffIds.has(r.staffId));
    if (relevant.length === 0) return 0;
    return Math.round(
      relevant.reduce((sum, r) => sum + Number(r.overallScore || 0), 0) / relevant.length
    );
  }, [hrPerformanceReviews, filteredStaffIds]);

  const saveTasks = (next: OperationalTaskItem[]) => {
    setTasks(next);
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const item: OperationalTaskItem = {
      id: `TASK-${Date.now().toString().slice(-6)}`,
      title: newTaskTitle.trim(),
      assignedTo: newTaskAssignee || staff[0]?.name || 'Team',
      priority: newTaskPriority,
      deadline: newTaskDeadline || todayStr,
      status: 'Todo',
    };
    saveTasks([item, ...tasks]);
    setNewTaskTitle('');
    onNotify?.('success', isBn ? 'নতুন টাস্ক যোগ হয়েছে' : 'Operational task created');
  };

  const handleCycleTaskStatus = (id: string) => {
    const next = tasks.map((t) => {
      if (t.id !== id) return t;
      const status: OperationalTaskItem['status'] =
        t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Completed' : 'Todo';
      return { ...t, status };
    });
    saveTasks(next);
  };

  const handlePrintSnapshot = () => {
    const body = `
      <h2>HR &amp; Staff Overview Snapshot</h2>
      <p class="muted">Category: ${categoryFilter} · Dept: ${deptFilter} · Role: ${roleFilter}</p>
      <table>
        <tr><th>Total Staff</th><td class="right mono">${totalStaff}</td><th>Active</th><td class="right mono">${activeStaff}</td></tr>
        <tr><th>Inactive</th><td class="right mono">${inactiveStaff}</td><th>New This Month</th><td class="right mono">${newEmployeesThisMonth}</td></tr>
        <tr><th>Today Present</th><td class="right mono">${todayAttendance.present}</td><th>Today On Leave</th><td class="right mono">${todayAttendance.onLeave}</td></tr>
        <tr><th>Pending Leaves</th><td class="right mono">${pendingLeaves.length}</td><th>Open Vacancies</th><td class="right mono">${openVacancies}</td></tr>
        ${canViewPayroll ? `<tr><th>Monthly Payroll</th><td class="right mono">৳${totalPayrollThisMonth.toLocaleString()}</td><th>Avg Performance</th><td class="right mono">${avgPerfScore}%</td></tr>` : ''}
      </table>
      <h3>Department Headcount</h3>
      <table>
        <thead><tr><th>Department</th><th class="right">Staff Count</th></tr></thead>
        <tbody>
          ${deptBreakdown.map(([d, c]) => `<tr><td>${d}</td><td class="right mono">${c}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
    printHtmlViaIframe('Staff & HR Overview', body);
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Nav */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'স্টাফ ও এইচআর ওভারভিউ' : 'Staff & HR Overview'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'কর্মী সংখ্যা, আজকের উপস্থিতি, ছুটি, রিক্রুটমেন্ট, পেরোল ও পারফরম্যান্স সারাংশ'
              : 'Live headcount, daily attendance, leave queue, recruitment pipeline, payroll, and activity summary'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('staff_directory')}
            className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
          >
            {isBn ? 'স্টাফ তালিকা' : 'Staff Directory'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            {isBn ? 'উপস্থিতি ও ছুটি' : 'Attendance & Leave'}
          </button>
          <button
            type="button"
            onClick={handlePrintSnapshot}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Date Range
          </label>
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="this_year">This Year</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Department
          </label>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Role
          </label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Employment Type
          </label>
          <select
            value={empTypeFilter}
            onChange={(e) => setEmpTypeFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Types</option>
            <option value="Full Time">Full Time</option>
            <option value="Part Time">Part Time</option>
            <option value="Contract">Contract</option>
            <option value="Intern">Intern</option>
            <option value="Temporary">Temporary</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">
            Business Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as BusinessCategoryScope)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            {BUSINESS_CATEGORY_SCOPES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {datePreset === 'custom' && (
          <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex flex-wrap gap-3 items-center pt-1">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <span className="text-[var(--admin-text-muted)]">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
        )}
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Total / Active / Inactive</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1">{totalStaff}</div>
          <div className="text-[11px] font-mono mt-1 text-[var(--admin-text-muted)]">
            <span className="text-emerald-500 font-bold">{activeStaff} Active</span> ·{' '}
            <span className="text-rose-500 font-bold">{inactiveStaff} Inactive</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">New Employees &amp; Pipeline</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1 text-[#831843]">
            {newEmployeesThisMonth}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
            {openVacancies} open jobs · {pendingOnboardings} onboarding
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Today&apos;s Attendance</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1 text-emerald-500">
            {todayAttendance.present}
          </div>
          <div className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-1">
            {todayAttendance.onLeave} Leave · {todayAttendance.absent} Absent
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Pending Leave Requests</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1 text-amber-500">
            {pendingLeaves.length}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="underline cursor-pointer hover:text-[#831843]"
            >
              Review queue →
            </button>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">
            {canViewPayroll ? 'Monthly Total Payroll' : 'Milestones (45d)'}
          </div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1">
            {canViewPayroll
              ? `৳${totalPayrollThisMonth.toLocaleString()}`
              : upcomingMilestones.length}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
            {canViewPayroll
              ? `${upcomingMilestones.length} birthdays/anniversaries`
              : 'Upcoming birthdays & work anniversaries'}
          </div>
        </div>
      </div>

      {/* Staff Growth Chart + Dept & Role Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm">Staff Growth (6 Months)</span>
            <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">Headcount</span>
          </div>
          <div className="h-36 flex items-end gap-2 pt-4">
            {growthSeries.map((pt) => {
              const hPct = Math.max(8, Math.round((pt.cumulative / maxGrowth) * 100));
              return (
                <div key={pt.ym} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] font-mono font-bold">{pt.cumulative}</span>
                  <div className="w-full h-24 flex items-end bg-[var(--admin-surface-alt)] rounded-lg overflow-hidden">
                    <div
                      className="w-full bg-[#831843] rounded-t-lg transition-all"
                      style={{ height: `${hPct}%` }}
                      title={`${pt.ym}: ${pt.cumulative} staff (+${pt.joinedInMonth} joined)`}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                    {pt.ym.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <div className="font-bold text-sm flex items-center justify-between">
            <span>Department-wise Staff</span>
            <Users className="w-4 h-4 text-[#831843]" />
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {deptBreakdown.map(([dept, count]) => (
              <div
                key={dept}
                className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]"
              >
                <span>{dept}</span>
                <span className="font-mono font-bold text-[#831843]">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <div className="font-bold text-sm flex items-center justify-between">
            <span>Role-wise Staff</span>
            <Award className="w-4 h-4 text-[#831843]" />
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {roleBreakdown.map(([role, count]) => (
              <div
                key={role}
                className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]"
              >
                <span>{role}</span>
                <span className="font-mono font-bold">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HR Modules Live Summary Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        {[
          {
            page: 'attendance',
            title: 'Attendance Overview',
            value: `${todayAttendance.present}/${activeStaff}`,
            sub: `${attendanceRecords.length} logged entries`,
          },
          {
            page: 'attendance',
            title: 'Leave Overview',
            value: `${pendingLeaves.length} Pending`,
            sub: `${leaveRequests.filter((l) => l.status === 'Approved').length} approved total`,
          },
          {
            page: 'hr_recruitment',
            title: 'Recruitment & Onboarding',
            value: `${activeCandidates} Candidates`,
            sub: `${pendingOnboardings} onboarding · ${hrOffboardings.filter((o) => o.status !== 'Completed').length} exit`,
          },
          ...(canViewPayroll
            ? [
                {
                  page: 'payroll',
                  title: 'Payroll Overview',
                  value: `৳${totalPayrollThisMonth.toLocaleString()}`,
                  sub: `${payrollRecords.filter((p) => p.status === 'Paid').length} slips paid`,
                },
              ]
            : []),
          {
            page: 'staff_performance',
            title: 'Performance & Training',
            value: `${avgPerfScore}% Avg`,
            sub: `${hrPerformanceReviews.length} reviews · ${hrTrainings.length} trainings`,
          },
          {
            page: 'hr_documents',
            title: 'HR Documents',
            value: `${hrEmployeeDocuments.length} Files`,
            sub: `${hrEmployeeDocuments.filter((d) => d.expiryDate && d.expiryDate <= todayStr).length} expired`,
          },
        ].map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={() => onNavigate(card.page)}
            className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#831843] text-left transition-colors cursor-pointer"
          >
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {card.title}
            </div>
            <div className="text-base font-black font-mono tabular-nums mt-1">{card.value}</div>
            <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* Recent Activity, Recently Added Staff, Birthdays/Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm">Recent Staff Activity</span>
            <button
              type="button"
              onClick={() => onNavigate('staff_activity_logs')}
              className="text-[11px] font-semibold text-[#831843] cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {hrActivityLogs.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">
                No HR activity recorded yet.
              </div>
            ) : (
              hrActivityLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold">{log.actionType}</span>
                    <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                      {log.timestamp.slice(0, 10)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                    {log.details}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm">Recently Added Staff</span>
            <button
              type="button"
              onClick={() => onNavigate('staff_directory')}
              className="text-[11px] font-semibold text-[#831843] cursor-pointer"
            >
              Directory →
            </button>
          </div>
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {recentStaff.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">
                No matching staff.
              </div>
            ) : (
              recentStaff.map((s) => (
                <div
                  key={s.id}
                  className="p-2 rounded-lg bg-[var(--admin-surface-alt)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold">{s.name}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {s.customRoleName || s.role} · {s.department || 'Operations'}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                    {s.joiningDate || s.createdAt?.slice(0, 10) || 'Active'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-[#831843]" />
            <span>Upcoming Birthdays, Anniversaries &amp; Events</span>
          </div>
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {upcomingMilestones.length === 0 && upcomingEvents.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">
                No upcoming events or milestones in the next 45 days.
              </div>
            ) : (
              <>
                {upcomingMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-lg bg-[var(--admin-surface-alt)] flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold">{m.name}</span>
                      <span className="text-[10px] text-[var(--admin-text-muted)] ml-1.5">
                        ({m.type})
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-bold text-[#831843]">
                      {m.dateLabel}
                    </span>
                  </div>
                ))}
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2 rounded-lg bg-[var(--admin-surface-alt)] flex items-center justify-between"
                  >
                    <div className="truncate">
                      <span className="font-bold">{ev.category}:</span> {ev.title}
                    </div>
                    <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                      {ev.date}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Inline Internal Approvals & Operational Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Internal Approvals ({approvals.filter((a) => a.status === 'Pending').length} Pending)</span>
            </span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {approvals.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">
                No internal approval requests.
              </div>
            ) : (
              approvals.slice(0, 10).map((ap) => (
                <div
                  key={ap.id}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold">
                      {ap.requestType} · {ap.requestedBy}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{ap.reason}</div>
                  </div>
                  {ap.status === 'Pending' && onUpdateApproval ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateApproval(ap.id, 'Approved')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateApproval(ap.id, 'Rejected')}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </div>
                  ) : (
                    <span className="px-2 py-0.5 rounded font-bold bg-[var(--admin-surface)]">
                      {ap.status}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <ListTodo className="w-4 h-4 text-[#831843]" />
            <span>Operational Tasks</span>
          </div>
          <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              placeholder="New task title..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="keep-white px-3 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as 'High' | 'Medium' | 'Low')}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <input
              type="date"
              value={newTaskDeadline}
              onChange={(e) => setNewTaskDeadline(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </form>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {tasks.length === 0 ? (
              <div className="p-3 text-center text-[var(--admin-text-muted)]">
                No tasks assigned yet.
              </div>
            ) : (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-2 rounded-xl bg-[var(--admin-surface-alt)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className={`font-bold ${t.status === 'Completed' ? 'line-through opacity-60' : ''}`}>
                      {t.title}
                    </div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {t.assignedTo} · {t.priority} · Due {t.deadline}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCycleTaskStatus(t.id)}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                        t.status === 'Completed'
                          ? 'bg-emerald-500/20 text-emerald-500'
                          : t.status === 'In Progress'
                          ? 'bg-amber-500/20 text-amber-500'
                          : 'bg-[var(--admin-surface)]'
                      }`}
                    >
                      {t.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => saveTasks(tasks.filter((x) => x.id !== t.id))}
                      className="p-1 text-rose-500 cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
