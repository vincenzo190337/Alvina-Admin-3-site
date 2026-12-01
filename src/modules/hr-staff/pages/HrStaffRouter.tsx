/**
 * ALVINA ERP - HR & STAFF MANAGEMENT MODULE ROUTER
 * Handles Staff Directory, Role Permissions Matrix + Custom Role Builder,
 * Attendance, Leave, Shifts, Payroll + Payslips, Performance Appraisals, and Activity Logs.
 */

import React, { useMemo, useState } from 'react';
import { StaffView } from '../../../views/StaffView';
import {
  ApprovalRequest,
  AttendanceEntry,
  HrActivityLog,
  HrCustomRoleRecord,
  HrEmployeeDocument,
  HrHolidayItem,
  HrJobVacancy,
  HrCandidate,
  HrOffboardingRecord,
  HrOnboardingRecord,
  HrPerformanceReview,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrTrainingProgram,
  Language,
  LeaveRequestRecord,
  Order,
  PayrollRecord,
  StaffActivityNotification,
  StaffMember,
} from '../../../types';
import { HrRecruitmentView } from '../components/HrRecruitmentView';
import { HrOnboardingView } from '../components/HrOnboardingView';
import { HrTrainingView } from '../components/HrTrainingView';
import { HrDocumentsView } from '../components/HrDocumentsView';
import { HrSelfServiceView } from '../components/HrSelfServiceView';
import { HrOffboardingView } from '../components/HrOffboardingView';
import { HrReportsView } from '../components/HrReportsView';
import { HrPerformanceView } from '../components/HrPerformanceView';
import {
  ERP_GRANULAR_PERMISSION_KEYS,
  EXCHANGE_PERMISSION_KEYS,
  GRANULAR_PERMISSION_LABELS,
  GranularPermission,
  SYSTEM_ROLES,
  UserRole,
  permissionService,
} from '../../../services/permissions/permissionsService';
import { auditService } from '../../../services/audit/auditService';
import { MAIN_MENUS } from '../../../app/navigation';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import {
  Activity,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  FileCheck,
  FileSpreadsheet,
  ListTodo,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

interface HrStaffRouterProps {
  pageId: string;
  staff: StaffMember[];
  orders?: Order[];
  approvals?: ApprovalRequest[];
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  attendanceRecords?: AttendanceEntry[];
  leaveRequests?: LeaveRequestRecord[];
  payrollRecords?: PayrollRecord[];
  onSaveAttendance?: (next: AttendanceEntry[]) => void;
  onSaveLeaves?: (next: LeaveRequestRecord[]) => void;
  onSavePayroll?: (next: PayrollRecord[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: number) => void;
  onStaffStatusTransition?: (payload: {
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    reason: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onResetStaffPassword?: (payload: {
    staffId: number;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  staffNotifications?: StaffActivityNotification[];
  onClearNotifications?: () => void;
  hrVacancies?: HrJobVacancy[];
  hrCandidates?: HrCandidate[];
  hrOnboardings?: HrOnboardingRecord[];
  hrTrainings?: HrTrainingProgram[];
  hrEmployeeDocuments?: HrEmployeeDocument[];
  hrProfileRequests?: HrProfileUpdateRequest[];
  hrNotices?: HrStaffNotice[];
  hrHolidays?: HrHolidayItem[];
  hrOffboardings?: HrOffboardingRecord[];
  hrCustomRoles?: HrCustomRoleRecord[];
  hrPerformanceReviews?: HrPerformanceReview[];
  hrActivityLogs?: HrActivityLog[];
  onSaveHrVacancies?: (next: HrJobVacancy[]) => void;
  onSaveHrCandidates?: (next: HrCandidate[]) => void;
  onSaveHrOnboardings?: (next: HrOnboardingRecord[]) => void;
  onSaveHrTrainings?: (next: HrTrainingProgram[]) => void;
  onSaveHrEmployeeDocuments?: (next: HrEmployeeDocument[]) => void;
  onSaveHrProfileRequests?: (next: HrProfileUpdateRequest[]) => void;
  onSaveHrNotices?: (next: HrStaffNotice[]) => void;
  onSaveHrHolidays?: (next: HrHolidayItem[]) => void;
  onSaveHrOffboardings?: (next: HrOffboardingRecord[]) => void;
  onSaveHrCustomRoles?: (next: HrCustomRoleRecord[]) => void;
  onSaveHrPerformanceReviews?: (next: HrPerformanceReview[]) => void;
  onSaveHrActivityLogs?: (next: HrActivityLog[]) => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  companyName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: Language;
}

interface OperationalTaskItem {
  id: string;
  title: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  status: 'Todo' | 'In Progress' | 'Completed';
}

export const HrStaffRouter: React.FC<HrStaffRouterProps> = ({
  pageId,
  staff,
  orders = [],
  approvals = [],
  onUpdateApproval,
  attendanceRecords = [],
  leaveRequests = [],
  payrollRecords = [],
  onSaveAttendance,
  onSaveLeaves,
  onSavePayroll,
  onSaveStaff,
  onDeleteStaff,
  onStaffStatusTransition,
  onResetStaffPassword,
  staffNotifications = [],
  onClearNotifications,
  hrVacancies = [],
  hrCandidates = [],
  hrOnboardings = [],
  hrTrainings = [],
  hrEmployeeDocuments = [],
  hrProfileRequests = [],
  hrNotices = [],
  hrHolidays = [],
  hrOffboardings = [],
  hrCustomRoles = [],
  hrPerformanceReviews = [],
  hrActivityLogs = [],
  onSaveHrVacancies,
  onSaveHrCandidates,
  onSaveHrOnboardings,
  onSaveHrTrainings,
  onSaveHrEmployeeDocuments,
  onSaveHrProfileRequests,
  onSaveHrNotices,
  onSaveHrHolidays,
  onSaveHrOffboardings,
  onSaveHrCustomRoles,
  onSaveHrPerformanceReviews,
  onSaveHrActivityLogs: _onSaveHrActivityLogs,
  userName = 'Admin',
  userEmail = '',
  userRole = 'Admin',
  staffGrantedPermissions = [],
  companyName = 'ALVINA',
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  // Role editor + Custom Role Builder
  const [selectedRoleForOverride, setSelectedRoleForOverride] =
    useState<UserRole>('Order Manager');
  const [roleOverrideVersion, setRoleOverrideVersion] = useState(0);
  const [customRoleModalOpen, setCustomRoleModalOpen] = useState(false);
  const [editingCustomRole, setEditingCustomRole] =
    useState<HrCustomRoleRecord | null>(null);
  const [crName, setCrName] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crBaseRole, setCrBaseRole] = useState('Staff');
  const [crPerms, setCrPerms] = useState<string[]>([]);

  // Attendance quick check-in
  const [selectedAttStaffId, setSelectedAttStaffId] = useState<number>(staff[0]?.id || 0);
  const [localAttendance, setLocalAttendance] = useState<AttendanceEntry[]>([]);

  // Leave request form state
  const [leaveStaffName, setLeaveStaffName] = useState<string>(
    staff[0]?.name || 'Operations Desk'
  );
  const [leavePosition, setLeavePosition] = useState<string>(staff[0]?.role || 'Staff');
  const [leaveType, setLeaveType] =
    useState<LeaveRequestRecord['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveRejoin, setLeaveRejoin] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');
  const [localLeaves, setLocalLeaves] = useState<LeaveRequestRecord[]>([]);

  // Shift management roster state
  const [shiftAssignments, setShiftAssignments] = useState<Record<number, string>>({});

  // Payroll state
  const [localPayroll, setLocalPayroll] = useState<PayrollRecord[]>([]);
  const [payrollMonth, setPayrollMonth] = useState<string>(todayStr.slice(0, 7));
  const [payslipRecord, setPayslipRecord] = useState<PayrollRecord | null>(null);

  // Activity log filters
  const [actSearch, setActSearch] = useState('');
  const [actEmployeeFilter, setActEmployeeFilter] = useState('All');
  const [actTypeFilter, setActTypeFilter] = useState('All');
  const [actDateFrom, setActDateFrom] = useState('');
  const [actDateTo, setActDateTo] = useState('');

  // Shared Operational Tasks state
  const [tasks, setTasks] = useState<OperationalTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_operational_tasks_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState(
    staff[0]?.name || 'Operations Desk'
  );

  const persistTasks = (
    updater: (prev: OperationalTaskItem[]) => OperationalTaskItem[]
  ) => {
    setTasks((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const effectiveAttendance =
    attendanceRecords.length > 0 ? attendanceRecords : localAttendance;
  const effectiveLeaves = leaveRequests.length > 0 ? leaveRequests : localLeaves;
  const effectivePayroll =
    payrollRecords.length > 0 ? payrollRecords : localPayroll;

  const commitAttendance = (next: AttendanceEntry[]) => {
    setLocalAttendance(next);
    onSaveAttendance?.(next);
  };

  const commitLeaves = (next: LeaveRequestRecord[]) => {
    setLocalLeaves(next);
    onSaveLeaves?.(next);
  };

  const commitPayroll = (next: PayrollRecord[]) => {
    setLocalPayroll(next);
    onSavePayroll?.(next);
  };

  // Unconditional hook for Staff Activity Logs feed (Rules of Hooks compliant)
  const unifiedFeed = useMemo(() => {
    if (pageId !== 'staff_activity_logs') return [];
    const auditEntries = auditService.getLogs();
    const list: {
      id: string;
      timestamp: string;
      actor: string;
      target: string;
      actionType: string;
      details: string;
    }[] = [
      ...hrActivityLogs.map((l) => ({
        id: l.id,
        timestamp: l.timestamp,
        actor: `${l.actorName} (${l.actorRole})`,
        target: l.targetStaffName || '—',
        actionType: l.actionType,
        details: l.reason ? `${l.details} · Reason: ${l.reason}` : l.details,
      })),
      ...staffNotifications.map((n) => ({
        id: `notif-${n.id}`,
        timestamp: n.timestamp,
        actor: `${n.staffName} (${n.staffRole})`,
        target: n.staffName,
        actionType: n.action,
        details: n.target,
      })),
      ...auditEntries.map((a) => ({
        id: `audit-${a.id}`,
        timestamp: a.timestamp,
        actor: a.changedBy?.userName || 'System',
        target: `${a.entityType} #${a.entityId}`,
        actionType: a.action,
        details: a.details,
      })),
    ];

    const q = actSearch.trim().toLowerCase();
    return list
      .filter((item) => {
        if (
          actEmployeeFilter !== 'All' &&
          !item.actor.toLowerCase().includes(actEmployeeFilter.toLowerCase()) &&
          !item.target.toLowerCase().includes(actEmployeeFilter.toLowerCase())
        ) {
          return false;
        }
        if (actTypeFilter !== 'All' && item.actionType !== actTypeFilter) return false;
        const day = item.timestamp.slice(0, 10);
        if (actDateFrom && /^\d{4}-\d{2}-\d{2}/.test(day) && day < actDateFrom) return false;
        if (actDateTo && /^\d{4}-\d{2}-\d{2}/.test(day) && day > actDateTo) return false;
        if (q) {
          const hit =
            item.actor.toLowerCase().includes(q) ||
            item.target.toLowerCase().includes(q) ||
            item.actionType.toLowerCase().includes(q) ||
            item.details.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  }, [pageId, hrActivityLogs, staffNotifications, actSearch, actEmployeeFilter, actTypeFilter, actDateFrom, actDateTo]);

  // HR & Staff Overview Dashboard
  if (pageId === 'hr_dashboard') {
    const activeStaffCount = staff.filter((s) => s.status === 'Active').length;
    const todayAtt = effectiveAttendance.filter((a) => a.date === todayStr).length;
    const pendingLeaves = effectiveLeaves.filter((l) => l.status === 'Pending').length;
    const pendingApprovals = approvals.filter((a) => a.status === 'Pending').length;

    const deptCounts = new Map<string, number>();
    const empTypeCounts = new Map<string, number>();
    const catCounts = new Map<string, number>();

    staff.forEach((s) => {
      const d = s.department || 'Operations';
      deptCounts.set(d, (deptCounts.get(d) || 0) + 1);
      const t = s.employmentType || 'Full Time';
      empTypeCounts.set(t, (empTypeCounts.get(t) || 0) + 1);
      const c = s.businessCategory || 'All';
      catCounts.set(c, (catCounts.get(c) || 0) + 1);
    });

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#2563EB]" />
              <span>
                {isBn ? 'টিম, এইচআর ও স্টাফ ড্যাশবোর্ড' : 'Staff & HR Operations Dashboard'}
              </span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'টিম সদস্য, উপস্থিতি, রোল পারমিশন, পারফরম্যান্স ও অডিট ড্যাশবোর্ড'
                : 'Live headcount, daily check-ins, department breakdown, appraisals, and RBAC'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('staff_directory')}
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              {isBn ? 'স্টাফ তালিকা' : 'Staff Directory'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('staff_performance')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'পারফরম্যান্স ও KPI' : 'Performance & KPI'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('staff_activity_logs')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
            >
              {isBn ? 'অ্যাক্টিভিটি লগ' : 'Activity Logs'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'সক্রিয় স্টাফ' : 'Active Staff'}
            </div>
            <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">
              {activeStaffCount} / {staff.length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'আজকের উপস্থিতি' : 'Today Check-ins'}
            </div>
            <div className="text-2xl font-black text-emerald-500 font-mono tabular-nums mt-1">
              {todayAtt}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'অপেক্ষমাণ ছুটি' : 'Pending Leaves'}
            </div>
            <div className="text-2xl font-black text-amber-500 font-mono tabular-nums mt-1">
              {pendingLeaves}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'অভ্যন্তরীণ অনুমোদন' : 'Pending Approvals'}
            </div>
            <div className="text-2xl font-black text-[#2563EB] font-mono tabular-nums mt-1">
              {pendingApprovals}
            </div>
          </div>
        </div>

        {/* Breakdown Cards: Department, Employment Type, Business Category */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-sm">Department Headcount</div>
            <div className="space-y-1.5">
              {Array.from(deptCounts.entries()).map(([dept, cnt]) => (
                <div key={dept} className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{dept}</span>
                  <span className="font-mono font-bold text-[#2563EB]">{cnt}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-sm">Employment Type</div>
            <div className="space-y-1.5">
              {Array.from(empTypeCounts.entries()).map(([tp, cnt]) => (
                <div key={tp} className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{tp}</span>
                  <span className="font-mono font-bold text-emerald-500">{cnt}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-sm">Business Division Allocation</div>
            <div className="space-y-1.5">
              {Array.from(catCounts.entries()).map(([cat, cnt]) => (
                <div key={cat} className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{cat}</span>
                  <span className="font-mono font-bold text-sky-500">{cnt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Extended HR Modules Quick Access */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
          {[
            { id: 'hr_recruitment', label: isBn ? 'রিক্রুটমেন্ট' : 'Recruitment', count: hrVacancies.filter((v) => v.status === 'Open').length },
            { id: 'hr_onboarding', label: isBn ? 'অনবোর্ডিং' : 'Onboarding', count: hrOnboardings.filter((o) => o.status !== 'Completed').length },
            { id: 'hr_training', label: isBn ? 'ট্রেনিং' : 'Training', count: hrTrainings.length },
            { id: 'hr_documents', label: isBn ? 'ডকুমেন্টস' : 'Documents', count: hrEmployeeDocuments.length },
            { id: 'staff_performance', label: isBn ? 'পারফরম্যান্স' : 'Appraisals', count: hrPerformanceReviews.length },
            { id: 'hr_self_service', label: isBn ? 'সেলফ সার্ভিস' : 'Self Service', count: hrNotices.length },
            { id: 'hr_offboarding', label: isBn ? 'অফবোর্ডিং' : 'Offboarding', count: hrOffboardings.filter((o) => o.status !== 'Completed').length },
            { id: 'hr_reports', label: isBn ? 'রিপোর্টস' : 'Reports', count: 12 },
          ].map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onNavigate(tile.id)}
              className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#2563EB] text-left transition-colors cursor-pointer"
            >
              <div className="text-[var(--admin-text-muted)] font-semibold">{tile.label}</div>
              <div className="text-lg font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">
                {tile.count}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Roles & Permissions Matrix + Custom Role Builder
  if (pageId === 'roles_permissions' || pageId === 'roles_matrix') {
    const currentOverrides = permissionService.getRolePageOverridesFor(
      selectedRoleForOverride
    );
    const currentGranular = permissionService.getGranularPermissions(
      selectedRoleForOverride
    );
    void roleOverrideVersion;

    const handleToggleRolePage = (targetPageId: string) => {
      if (
        selectedRoleForOverride === 'Super Admin' ||
        (selectedRoleForOverride as string) === 'Founder'
      ) {
        onNotify?.('warning', 'Founder & Super Admin pages are permanently unlocked.');
        return;
      }
      const next = currentOverrides.includes(targetPageId)
        ? currentOverrides.filter((id) => id !== targetPageId)
        : [...currentOverrides, targetPageId];
      permissionService.saveRolePageOverrides(selectedRoleForOverride, next);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.('success', `Updated page permissions for ${selectedRoleForOverride}`);
    };

    const handleToggleExchangePerm = (perm: GranularPermission) => {
      if (
        selectedRoleForOverride === 'Super Admin' ||
        (selectedRoleForOverride as string) === 'Founder'
      ) {
        return;
      }
      permissionService.toggleRoleGranularPermission(selectedRoleForOverride, perm);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.('success', `Updated ${perm} for ${selectedRoleForOverride}`);
    };

    const handleResetRolePages = () => {
      permissionService.saveRolePageOverrides(selectedRoleForOverride, []);
      permissionService.resetRoleGranularPermissions(selectedRoleForOverride);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.('info', 'Reset to default role permissions');
    };

    const openCreateCustomRole = () => {
      setEditingCustomRole(null);
      setCrName('');
      setCrDesc('');
      setCrBaseRole('Staff');
      setCrPerms([]);
      setCustomRoleModalOpen(true);
    };

    const handleSaveCustomRole = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onSaveHrCustomRoles || !crName.trim()) return;
      const nowIso = new Date().toISOString();
      const record: HrCustomRoleRecord = {
        id: editingCustomRole?.id || `ROLE-${Date.now().toString().slice(-5)}`,
        name: crName.trim(),
        description: crDesc.trim() || `Custom role based on ${crBaseRole}`,
        baseRole: crBaseRole,
        allowedModules: SYSTEM_ROLES[crBaseRole as UserRole]?.allowedModules || ['Orders'],
        allowedActions: SYSTEM_ROLES[crBaseRole as UserRole]?.allowedActions || ['View'],
        granularPermissions: crPerms,
        createdBy: editingCustomRole?.createdBy || userName,
        createdAt: editingCustomRole?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      const next = editingCustomRole
        ? hrCustomRoles.map((r) => (r.id === editingCustomRole.id ? record : r))
        : [record, ...hrCustomRoles];
      onSaveHrCustomRoles(next);
      setCustomRoleModalOpen(false);
      onNotify?.('success', `Custom role "${record.name}" saved.`);
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
              <span>
                {pageId === 'roles_matrix'
                  ? isBn
                    ? 'সিস্টেম রোল ও সক্ষমতা কার্ড'
                    : 'System & Custom Roles Matrix'
                  : isBn
                  ? 'রোল পারমিশন ও কাস্টম রোল বিল্ডার'
                  : 'Permissions Matrix, Custom Roles & Page Overrides'}
              </span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              Founder &amp; Super Admin are permanently protected. Build custom role templates or customize role permissions.
            </p>
          </div>
          {onSaveHrCustomRoles && (
            <button
              type="button"
              onClick={openCreateCustomRole}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start"
            >
              <Plus className="w-3.5 h-3.5" /> Create Custom Role
            </button>
          )}
        </div>

        {/* Custom Roles Grid */}
        {hrCustomRoles.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-[var(--admin-text-muted)]">
              Custom Roles ({hrCustomRoles.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {hrCustomRoles.map((cr) => (
                <div
                  key={cr.id}
                  className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[#2563EB]/40 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[var(--admin-text)]">{cr.name}</h4>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomRole(cr);
                          setCrName(cr.name);
                          setCrDesc(cr.description);
                          setCrBaseRole(cr.baseRole);
                          setCrPerms([...cr.granularPermissions]);
                          setCustomRoleModalOpen(true);
                        }}
                        className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      {onSaveHrCustomRoles && (
                        <button
                          type="button"
                          onClick={() => {
                            onSaveHrCustomRoles(hrCustomRoles.filter((x) => x.id !== cr.id));
                            onNotify?.('info', `Deleted custom role "${cr.name}".`);
                          }}
                          className="p-1 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[var(--admin-text-muted)]">{cr.description}</p>
                  <div className="text-[10px] font-mono text-[#2563EB]">
                    Base: {cr.baseRole} · {cr.granularPermissions.length} RBAC Grants
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* System Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(SYSTEM_ROLES).map((r) => (
            <div
              key={r.name}
              className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[var(--admin-text)]">{r.name}</h4>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface-alt)] text-[#2563EB]">
                  {r.allowedActions.length} Actions
                </span>
              </div>
              <p className="text-xs text-[var(--admin-text-muted)]">{r.description}</p>
              <div className="pt-2 border-t border-[var(--admin-border)]">
                <div className="flex flex-wrap gap-1">
                  {r.allowedModules.map((m) => (
                    <span
                      key={m}
                      className="px-2 py-0.5 rounded-md text-[10px] bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Role Override Editor */}
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                Per-Role Granular RBAC &amp; Page Permissions
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedRoleForOverride}
                onChange={(e) => setSelectedRoleForOverride(e.target.value as UserRole)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
              >
                {Object.keys(SYSTEM_ROLES)
                  .filter((r) => r !== 'Super Admin' && r !== 'Founder')
                  .map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleResetRolePages}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-bold cursor-pointer"
              >
                Reset Default
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[...EXCHANGE_PERMISSION_KEYS, ...ERP_GRANULAR_PERMISSION_KEYS].map((permKey) => {
              const enabled = currentGranular.includes(permKey);
              const label = GRANULAR_PERMISSION_LABELS[permKey];
              return (
                <label
                  key={permKey}
                  className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer ${
                    enabled
                      ? 'bg-[var(--admin-surface-alt)] border-[#2563EB]/60'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => handleToggleExchangePerm(permKey)}
                    className="mt-0.5 accent-[#2563EB]"
                  />
                  <div>
                    <div className="font-semibold">{isBn ? label.bn : label.en}</div>
                    <div className="text-[10px] font-mono opacity-75">{permKey}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MAIN_MENUS.map((menu) => (
              <div
                key={menu.id}
                className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2"
              >
                <div className="text-[11px] font-bold text-[#2563EB] uppercase">
                  {isBn ? menu.titleBn : menu.titleEn}
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {menu.pages.map((pg) => {
                    const checked =
                      currentOverrides.length === 0 || currentOverrides.includes(pg.id);
                    return (
                      <label key={pg.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleRolePage(pg.id)}
                          className="accent-[#2563EB]"
                        />
                        <span className="truncate">{isBn ? pg.titleBn : pg.titleEn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Role Modal */}
        {customRoleModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setCustomRoleModalOpen(false)}
          >
            <form
              onSubmit={handleSaveCustomRole}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h4 className="font-bold text-sm">
                  {editingCustomRole ? `Edit Custom Role (${editingCustomRole.name})` : 'Create Custom Role'}
                </h4>
                <button
                  type="button"
                  onClick={() => setCustomRoleModalOpen(false)}
                  className="cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold">Custom Role Name *</label>
                  <input
                    required
                    value={crName}
                    onChange={(e) => setCrName(e.target.value)}
                    placeholder="e.g. Beauty Parlour Lead"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold">Inherit Base Role</label>
                  <select
                    value={crBaseRole}
                    onChange={(e) => setCrBaseRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {Object.keys(SYSTEM_ROLES)
                      .filter((r) => r !== 'Super Admin' && r !== 'Founder')
                      .map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block mb-1 font-semibold">Description</label>
                <input
                  value={crDesc}
                  onChange={(e) => setCrDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <div className="font-semibold mb-1.5">Granular Permissions ({crPerms.length})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto">
                  {[...ERP_GRANULAR_PERMISSION_KEYS, ...EXCHANGE_PERMISSION_KEYS].map((pk) => {
                    const checked = crPerms.includes(pk);
                    const label = GRANULAR_PERMISSION_LABELS[pk];
                    return (
                      <label
                        key={pk}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCrPerms((prev) =>
                              checked ? prev.filter((x) => x !== pk) : [...prev, pk]
                            )
                          }
                          className="accent-[#2563EB]"
                        />
                        <span className="truncate">{isBn ? label.bn : label.en}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCustomRoleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Save Custom Role
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Attendance Page
  if (pageId === 'attendance' || pageId === 'my_attendance') {
    const selectedMember = staff.find((s) => s.id === selectedAttStaffId) || staff[0];
    const parseTimeToMinutes = (label?: string): number | null => {
      if (!label || label === '--') return null;
      const m = label.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
      if (!m) return null;
      let hrs = Number(m[1]);
      const mins = Number(m[2]);
      const mer = (m[3] || '').toUpperCase();
      if (mer === 'PM' && hrs < 12) hrs += 12;
      if (mer === 'AM' && hrs === 12) hrs = 0;
      return hrs * 60 + mins;
    };
    const formatDurationFromTimes = (timeIn?: string, timeOut?: string) => {
      const mIn = parseTimeToMinutes(timeIn);
      const mOut = parseTimeToMinutes(timeOut);
      if (mIn === null || mOut === null) return { label: '--' };
      const diff = mOut >= mIn ? mOut - mIn : 1440 - mIn + mOut;
      return { totalMinutes: diff, label: `${Math.floor(diff / 60)}h ${diff % 60}m` };
    };
    const todayExisting = selectedMember
      ? effectiveAttendance.find(
          (a) =>
            a.date === todayStr &&
            ((a.staffId && a.staffId === selectedMember.id) ||
              a.staffName === selectedMember.name)
        )
      : undefined;

    const handleCheckIn = () => {
      if (!selectedMember || todayExisting) return;
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const isLate = now.getHours() > 10 || (now.getHours() === 10 && now.getMinutes() > 15);
      const entry: AttendanceEntry = {
        id: 'att-' + Date.now(),
        staffId: selectedMember.id,
        staffName: selectedMember.name,
        staffPosition: selectedMember.role,
        role: selectedMember.role,
        date: todayStr,
        timeIn: timeStr,
        timeOut: '--',
        totalMinutes: 0,
        totalDurationLabel: 'Active Shift',
        status: isLate ? 'Late' : 'Present',
      };
      commitAttendance([entry, ...effectiveAttendance]);
      onNotify?.('success', `Check-in recorded for ${selectedMember.name} at ${timeStr}`);
    };

    const handleCheckOut = (attId: string) => {
      const timeStr = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const next = effectiveAttendance.map((a) => {
        if (a.id !== attId) return a;
        const dur = formatDurationFromTimes(a.timeIn, timeStr);
        return {
          ...a,
          timeOut: timeStr,
          totalMinutes: dur.totalMinutes ?? 0,
          totalDurationLabel: dur.label,
        };
      });
      commitAttendance(next);
      onNotify?.('info', `Check-out logged at ${timeStr}`);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'দৈনিক স্টাফ উপস্থিতি' : 'Daily Attendance & Duty Duration'}</span>
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {staff.length > 0 && (
              <select
                value={selectedMember?.id || ''}
                onChange={(e) => setSelectedAttStaffId(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleCheckIn}
              disabled={!selectedMember || Boolean(todayExisting)}
              className="px-4 py-2 bg-emerald-500 disabled:opacity-40 text-black font-bold text-xs rounded-xl cursor-pointer"
            >
              Check In
            </button>
            {todayExisting && (!todayExisting.timeOut || todayExisting.timeOut === '--') && (
              <button
                type="button"
                onClick={() => handleCheckOut(todayExisting.id)}
                className="px-4 py-2 bg-[#2563EB] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Check Out Now
              </button>
            )}
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Staff Name</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Check-In</th>
                <th className="p-3.5">Check-Out</th>
                <th className="p-3.5">Duration</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {effectiveAttendance.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                    No attendance logs recorded yet.
                  </td>
                </tr>
              ) : (
                effectiveAttendance.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-mono">{a.date}</td>
                    <td className="p-3.5 font-bold">{a.staffName}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)]">{a.staffPosition || a.role}</td>
                    <td className="p-3.5 font-mono text-emerald-500">{a.timeIn}</td>
                    <td className="p-3.5 font-mono">{a.timeOut || '--'}</td>
                    <td className="p-3.5 font-mono font-bold text-[#2563EB]">
                      {a.totalDurationLabel || '--'}
                    </td>
                    <td className="p-3.5">{a.status}</td>
                    <td className="p-3.5 text-right">
                      {(!a.timeOut || a.timeOut === '--') && (
                        <button
                          type="button"
                          onClick={() => handleCheckOut(a.id)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-bold cursor-pointer"
                        >
                          Check Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Leave Management Page
  if (pageId === 'leave_management') {
    const handleAddLeave = (e: React.FormEvent) => {
      e.preventDefault();
      const startMs = new Date(leaveStart).getTime();
      const endMs = new Date(leaveEnd).getTime();
      const days = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
      const matched = staff.find((s) => s.name === leaveStaffName);
      const rec: LeaveRequestRecord = {
        id: 'leave-' + Date.now(),
        staffName: leaveStaffName,
        staffPosition: leavePosition.trim() || matched?.role || 'Staff',
        role: matched?.role || 'Staff',
        leaveType,
        startDate: leaveStart,
        endDate: leaveEnd,
        rejoiningDate: leaveRejoin || leaveEnd,
        days,
        reason: leaveReason.trim() || leaveType,
        status: 'Pending',
      };
      commitLeaves([rec, ...effectiveLeaves]);
      setLeaveReason('');
      onNotify?.('success', 'Leave request submitted');
    };

    const handleLeaveAction = (id: string, nextStatus: 'Approved' | 'Rejected') => {
      const next = effectiveLeaves.map((l) =>
        l.id === id
          ? { ...l, status: nextStatus, approvedBy: userName, updatedAt: new Date().toISOString() }
          : l
      );
      commitLeaves(next);
      onNotify?.(nextStatus === 'Approved' ? 'success' : 'info', `Leave ${nextStatus}`);
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <span>{isBn ? 'ছুটির আবেদন ও অনুমোদন' : 'Leave Management & Approvals'}</span>
          </h3>
        </div>

        <form
          onSubmit={handleAddLeave}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs"
        >
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Staff Name</label>
            <select
              value={leaveStaffName}
              onChange={(e) => {
                setLeaveStaffName(e.target.value);
                const m = staff.find((s) => s.name === e.target.value);
                if (m) setLeavePosition(m.role);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Position</label>
            <input
              value={leavePosition}
              onChange={(e) => setLeavePosition(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Type</label>
            <select
              value={leaveType}
              onChange={(e) =>
                setLeaveType(e.target.value as LeaveRequestRecord['leaveType'])
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Emergency">Emergency</option>
              <option value="Annual">Annual</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Start Date</label>
            <input
              type="date"
              value={leaveStart}
              onChange={(e) => setLeaveStart(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">End Date</label>
            <input
              type="date"
              value={leaveEnd}
              onChange={(e) => setLeaveEnd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Rejoining Date</label>
            <input
              type="date"
              value={leaveRejoin}
              onChange={(e) => setLeaveRejoin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <textarea
              rows={2}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Reason for leave..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              Submit Leave
            </button>
          </div>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Staff &amp; Position</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Dates</th>
                <th className="p-3.5">Rejoining</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {effectiveLeaves.map((l) => (
                <tr key={l.id} className="hover:bg-[var(--admin-soft-bg)]">
                  <td className="p-3.5 font-bold">
                    {l.staffName}
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {l.staffPosition || l.role}
                    </div>
                  </td>
                  <td className="p-3.5">{l.leaveType}</td>
                  <td className="p-3.5 font-mono">
                    {l.startDate} → {l.endDate} ({l.days}d)
                  </td>
                  <td className="p-3.5 font-mono text-[#2563EB]">
                    {l.rejoiningDate || l.endDate}
                  </td>
                  <td className="p-3.5 max-w-xs">{l.reason}</td>
                  <td className="p-3.5 font-bold">{l.status}</td>
                  <td className="p-3.5 text-right">
                    {l.status === 'Pending' && (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLeaveAction(l.id, 'Approved')}
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLeaveAction(l.id, 'Rejected')}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Shift Management Roster Page
  if (pageId === 'shift_management') {
    const shiftOptions = [
      'Morning Shift (09:00 AM - 05:00 PM)',
      'Evening Shift (02:00 PM - 10:00 PM)',
      'Full Day Showroom (10:00 AM - 09:00 PM)',
    ];
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-sky-400" />
            <span>{isBn ? 'ডিউটি শিফট রোস্টার' : 'Staff Duty Shift Roster'}</span>
          </h3>
        </div>
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Staff Desk</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Assigned Shift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {staff.map((s, idx) => (
                <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                  <td className="p-3.5 font-bold">{s.name}</td>
                  <td className="p-3.5 text-[var(--admin-text-muted)]">{s.role}</td>
                  <td className="p-3.5">{s.status}</td>
                  <td className="p-3.5">
                    <select
                      value={shiftAssignments[s.id] || shiftOptions[idx % shiftOptions.length]}
                      onChange={(e) => {
                        setShiftAssignments((p) => ({ ...p, [s.id]: e.target.value }));
                        onNotify?.('info', `Shift updated for ${s.name}`);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
                    >
                      {shiftOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Enhanced Payroll & Payslip Management
  if (pageId === 'payroll') {
    const getRecordFor = (member: StaffMember): PayrollRecord => {
      const found = effectivePayroll.find(
        (p) => p.staffId === member.id && p.month === payrollMonth
      );
      if (found) return found;
      const base = member.salaryAmount ?? 25000;
      return {
        id: `pay-${member.id}-${payrollMonth}`,
        staffId: member.id,
        employeeId: member.employeeId,
        staffName: member.name,
        department: member.department,
        role: member.role,
        month: payrollMonth,
        baseSalary: base,
        allowances: 0,
        overtimePay: 0,
        bonus: 0,
        deduction: 0,
        advanceAdjustment: 0,
        netPayable: base,
        status: 'Draft',
        paymentMethod: 'Bank',
      };
    };

    const computeNet = (r: PayrollRecord) =>
      Math.max(
        0,
        Number(r.baseSalary || 0) +
          Number(r.allowances || 0) +
          Number(r.overtimePay || 0) +
          Number(r.bonus || 0) -
          Number(r.deduction || 0) -
          Number(r.advanceAdjustment || 0)
      );

    const upsertPayroll = (rec: PayrollRecord) => {
      const idx = effectivePayroll.findIndex(
        (p) => p.staffId === rec.staffId && p.month === rec.month
      );
      const computed = { ...rec, netPayable: computeNet(rec) };
      const next =
        idx >= 0
          ? effectivePayroll.map((p, i) => (i === idx ? computed : p))
          : [computed, ...effectivePayroll];
      commitPayroll(next);
    };

    const rows = staff.map((s) => ({ staff: s, rec: getRecordFor(s) }));

    const handleExportPayroll = (fmt: 'csv' | 'xlsx') => {
      const headers = [
        'Employee ID',
        'Staff Name',
        'Department',
        'Month',
        'Base Salary',
        'Allowances',
        'Overtime',
        'Bonus',
        'Deduction',
        'Advance Adj',
        'Net Payable',
        'Method',
        'Status',
      ];
      const dataRows = rows.map(({ staff: s, rec }) => [
        s.employeeId || `EMP-${s.id}`,
        s.name,
        s.department || 'Operations',
        payrollMonth,
        rec.baseSalary,
        rec.allowances || 0,
        rec.overtimePay || 0,
        rec.bonus,
        rec.deduction,
        rec.advanceAdjustment || 0,
        rec.netPayable,
        rec.paymentMethod || 'Bank',
        rec.status,
      ]);
      const fname = `alvina-payroll-${payrollMonth}`;
      if (fmt === 'csv') exportRowsToCsv(`${fname}.csv`, headers, dataRows);
      else exportRowsToExcel(`${fname}.xlsx`, 'Payroll', headers, dataRows);
      onNotify?.('success', `Payroll exported for ${payrollMonth}.`);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'বেতন ও পে-রোল ম্যানেজমেন্ট' : 'Salary, Payroll & Payslips'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              Base salary, allowances, overtime, bonus, deductions, approval workflow, and printable payslips
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="month"
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <button
              type="button"
              onClick={() => handleExportPayroll('csv')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportPayroll('xlsx')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3">Staff</th>
                <th className="p-3 text-right">Base</th>
                <th className="p-3">Allow. (+)</th>
                <th className="p-3">Overtime (+)</th>
                <th className="p-3">Bonus (+)</th>
                <th className="p-3">Deduct (-)</th>
                <th className="p-3">Advance (-)</th>
                <th className="p-3 text-right">Net Payable</th>
                <th className="p-3">Method</th>
                <th className="p-3">Status &amp; Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {rows.map(({ staff: s, rec }) => {
                const locked = rec.status === 'Paid';
                return (
                  <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3">
                      <div className="font-bold">{s.name}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {s.department || 'Ops'} · {s.role}
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      ৳{rec.baseSalary.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        disabled={locked}
                        value={rec.allowances || 0}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            allowances: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        disabled={locked}
                        value={rec.overtimePay || 0}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            overtimePay: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        disabled={locked}
                        value={rec.bonus}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            bonus: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-emerald-500"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        disabled={locked}
                        value={rec.deduction}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            deduction: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-rose-500"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        disabled={locked}
                        value={rec.advanceAdjustment || 0}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            advanceAdjustment: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-rose-500"
                      />
                    </td>
                    <td className="p-3 text-right font-mono font-bold tabular-nums">
                      ৳{rec.netPayable.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <select
                        disabled={locked}
                        value={rec.paymentMethod || 'Bank'}
                        onChange={(e) =>
                          upsertPayroll({
                            ...rec,
                            paymentMethod: e.target.value as PayrollRecord['paymentMethod'],
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                      >
                        <option value="Bank">Bank</option>
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Cash">Cash</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        {rec.status === 'Paid' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                            <Check className="w-3 h-3" /> Paid
                          </span>
                        ) : rec.status === 'Approved' ? (
                          <button
                            type="button"
                            onClick={() => {
                              upsertPayroll({
                                ...rec,
                                status: 'Paid',
                                paidAt: todayStr,
                                paidBy: userName,
                              });
                              onNotify?.('success', `Paid salary for ${s.name}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              upsertPayroll({
                                ...rec,
                                status: 'Approved',
                                approvedAt: todayStr,
                                approvedBy: userName,
                              });
                              onNotify?.('info', `Approved payroll for ${s.name}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white font-bold text-[10px] cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPayslipRecord(rec)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                          title="Payslip Preview & Print"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Printable Payslip Modal */}
        {payslipRecord && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setPayslipRecord(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
                <div>
                  <div className="font-bold text-sm">{companyName} — Official Payslip</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    Month: {payslipRecord.month} · Status: {payslipRecord.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPayslipRecord(null)}
                  className="p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span>Employee</span><b>{payslipRecord.staffName} ({payslipRecord.employeeId || `EMP-${payslipRecord.staffId}`})</b></div>
                <div className="flex justify-between"><span>Department / Role</span><b>{payslipRecord.department || 'Operations'} · {payslipRecord.role}</b></div>
                <div className="border-t border-[var(--admin-border)] my-2 pt-2 flex justify-between"><span>Base Salary</span><span className="font-mono">৳{payslipRecord.baseSalary.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Allowances</span><span className="font-mono">+৳{(payslipRecord.allowances || 0).toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Overtime</span><span className="font-mono">+৳{(payslipRecord.overtimePay || 0).toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Bonus</span><span className="font-mono text-emerald-500">+৳{payslipRecord.bonus.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Deductions</span><span className="font-mono text-rose-500">-৳{payslipRecord.deduction.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Advance Adjustment</span><span className="font-mono text-rose-500">-৳{(payslipRecord.advanceAdjustment || 0).toLocaleString()}</span></div>
                <div className="border-t border-[var(--admin-border)] pt-2 flex justify-between text-sm font-bold">
                  <span>Net Payable ({payslipRecord.paymentMethod || 'Bank'})</span>
                  <span className="font-mono text-[#2563EB]">৳{payslipRecord.netPayable.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Payslip
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Staff Performance Appraisals & Live Order KPI Page
  if (pageId === 'staff_performance') {
    return (
      <HrPerformanceView
        staff={staff}
        orders={orders}
        attendanceRecords={effectiveAttendance}
        performanceReviews={hrPerformanceReviews}
        onSavePerformanceReviews={(next) => onSaveHrPerformanceReviews?.(next)}
        onNotify={onNotify}
        userName={userName}
        userRole={userRole}
        lang={lang}
      />
    );
  }

  // Staff Activity Logs Page (Merged HR Logs + Live Alerts + System Audit)
  if (pageId === 'staff_activity_logs') {
    const actionTypes = Array.from(
      new Set([
        ...hrActivityLogs.map((l) => l.actionType),
        ...staffNotifications.map((n) => n.action),
      ])
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Activity className="w-5 h-5 text-sky-400" />
              <span>{isBn ? 'স্টাফ অ্যাক্টিভিটি ও অডিট লগ' : 'Staff Activity & Audit Trail'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              Unified HR actions (creation, role changes, deactivations, password resets), staff notifications &amp; audit trail
            </p>
          </div>
          {onClearNotifications && (
            <button
              type="button"
              onClick={onClearNotifications}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-bold cursor-pointer"
            >
              Clear Alert Feed
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={actSearch}
              onChange={(e) => setActSearch(e.target.value)}
              placeholder="Search actor, target, action, details..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={actEmployeeFilter}
            onChange={(e) => setActEmployeeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Employee: All</option>
            {staff.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={actTypeFilter}
            onChange={(e) => setActTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Action: All</option>
            {actionTypes.map((at) => (
              <option key={at} value={at}>
                {at}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            <input
              type="date"
              value={actDateFrom}
              onChange={(e) => setActDateFrom(e.target.value)}
              className="w-full px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="date"
              value={actDateTo}
              onChange={(e) => setActDateTo(e.target.value)}
              className="w-full px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
        </div>

        {/* Feed Table */}
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Target</th>
                <th className="p-3.5">Action Type</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {unifiedFeed.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No activity logs match the current filters.
                  </td>
                </tr>
              ) : (
                unifiedFeed.slice(0, 120).map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-mono text-[11px] whitespace-nowrap">
                      {row.timestamp.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="p-3.5 font-semibold">{row.actor}</td>
                    <td className="p-3.5 text-[#2563EB] font-semibold">{row.target}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-bold">
                        {row.actionType}
                      </span>
                    </td>
                    <td className="p-3.5 text-[var(--admin-text-muted)]">{row.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Operational Tasks
  if (pageId === 'operational_tasks') {
    const handleAddTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newTaskTitle.trim()) return;
      persistTasks((prev) => [
        {
          id: `TSK-${Math.floor(200 + Math.random() * 800)}`,
          title: newTaskTitle.trim(),
          assignedTo: newTaskAssignee,
          priority: 'Medium',
          deadline: todayStr,
          status: 'Todo',
        },
        ...prev,
      ]);
      setNewTaskTitle('');
      onNotify?.('success', 'Operational task created');
    };

    const toggleTask = (id: string) => {
      persistTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const nextStatus: OperationalTaskItem['status'] =
            t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Completed' : 'Todo';
          return { ...t, status: nextStatus };
        })
      );
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'দৈনিক অপারেশনাল কাজ' : 'Operational Tasks & Assignments'}</span>
            </h3>
          </div>
          <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="New operational task..."
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
            />
            <select
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.role})
                </option>
              ))}
              <option value="Operations Desk">Operations Desk</option>
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tasks.length === 0 ? (
            <div className="md:col-span-3 p-8 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
              No operational tasks created yet.
            </div>
          ) : (
            tasks.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB]">
                    {t.id}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                    {t.priority} Priority
                  </span>
                </div>
                <h4 className="text-sm font-bold">{t.title}</h4>
                <div className="text-xs text-[var(--admin-text-muted)]">Assigned: {t.assignedTo}</div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--admin-border)]">
                  <span className="font-mono text-[var(--admin-text-muted)]">Due: {t.deadline}</span>
                  <button
                    type="button"
                    onClick={() => toggleTask(t.id)}
                    className="text-emerald-500 font-semibold cursor-pointer"
                  >
                    {t.status}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Internal Approvals
  if (pageId === 'internal_approvals' || pageId === 'approvals') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-amber-500" />
              <span>{isBn ? 'অভ্যন্তরীণ অনুমোদন' : 'Internal Approvals & Sign-off'}</span>
            </h3>
          </div>
          <span className="px-3 py-1 rounded-xl bg-amber-500/15 text-amber-500 font-mono text-xs font-bold">
            {approvals.filter((a) => a.status === 'Pending').length} Pending
          </span>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">#</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Details</th>
                <th className="p-3.5">Requested By</th>
                <th className="p-3.5 text-right">Date</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {approvals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No approval requests queued.
                  </td>
                </tr>
              ) : (
                approvals.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-mono">#{a.id}</td>
                    <td className="p-3.5">{a.requestType}</td>
                    <td className="p-3.5">
                      <div className="font-bold">{a.amountOrDetails}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{a.reason}</div>
                    </td>
                    <td className="p-3.5">{a.requestedBy}</td>
                    <td className="p-3.5 text-right font-mono">{a.requestDate}</td>
                    <td className="p-3.5 font-bold">{a.status}</td>
                    <td className="p-3.5 text-right">
                      {a.status === 'Pending' ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateApproval?.(a.id, 'Approved');
                              onNotify?.('success', `Approved #${a.id}`);
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-500 text-black font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateApproval?.(a.id, 'Rejected');
                              onNotify?.('info', `Rejected #${a.id}`);
                            }}
                            className="px-3 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span>{a.actionedBy || a.requestDate}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (pageId === 'hr_recruitment') {
    return (
      <HrRecruitmentView
        vacancies={hrVacancies}
        candidates={hrCandidates}
        staff={staff}
        onSaveVacancies={(next) => onSaveHrVacancies?.(next)}
        onSaveCandidates={(next) => onSaveHrCandidates?.(next)}
        onSaveStaff={onSaveStaff}
        onNotify={onNotify}
        userName={userName}
        userRole={userRole}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_onboarding') {
    return (
      <HrOnboardingView
        onboardings={hrOnboardings}
        staff={staff}
        onSaveOnboardings={(next) => onSaveHrOnboardings?.(next)}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_training') {
    return (
      <HrTrainingView
        trainings={hrTrainings}
        staff={staff}
        onSaveTrainings={(next) => onSaveHrTrainings?.(next)}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_documents') {
    return (
      <HrDocumentsView
        documents={hrEmployeeDocuments}
        staff={staff}
        onSaveDocuments={(next) => onSaveHrEmployeeDocuments?.(next)}
        onSaveStaff={onSaveStaff}
        onNotify={onNotify}
        userName={userName}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_self_service') {
    return (
      <HrSelfServiceView
        staff={staff}
        attendanceRecords={effectiveAttendance}
        leaveRequests={effectiveLeaves}
        payrollRecords={effectivePayroll}
        trainings={hrTrainings}
        profileRequests={hrProfileRequests}
        notices={hrNotices}
        holidays={hrHolidays}
        onSaveLeaves={commitLeaves}
        onSaveStaff={onSaveStaff}
        onSaveProfileRequests={(next) => onSaveHrProfileRequests?.(next)}
        onSaveNotices={(next) => onSaveHrNotices?.(next)}
        onSaveHolidays={(next) => onSaveHrHolidays?.(next)}
        onNotify={onNotify}
        userName={userName}
        userEmail={userEmail}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_offboarding') {
    return (
      <HrOffboardingView
        offboardings={hrOffboardings}
        staff={staff}
        payrollRecords={effectivePayroll}
        onSaveOffboardings={(next) => onSaveHrOffboardings?.(next)}
        onSaveStaff={onSaveStaff}
        onNotify={onNotify}
        userName={userName}
        userRole={userRole}
        lang={lang}
      />
    );
  }

  if (pageId === 'hr_reports') {
    return (
      <HrReportsView
        staff={staff}
        attendanceRecords={effectiveAttendance}
        leaveRequests={effectiveLeaves}
        payrollRecords={effectivePayroll}
        orders={orders}
        vacancies={hrVacancies}
        candidates={hrCandidates}
        trainings={hrTrainings}
        offboardings={hrOffboardings}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // Default: Staff Directory & Add Staff Form
  return (
    <StaffView
      staff={staff}
      onSaveStaff={onSaveStaff}
      onDeleteStaff={onDeleteStaff}
      staffNotifications={staffNotifications}
      onClearNotifications={onClearNotifications}
      attendanceRecords={effectiveAttendance}
      leaveRequests={effectiveLeaves}
      payrollRecords={effectivePayroll}
      performanceReviews={hrPerformanceReviews}
      hrEmployeeDocuments={hrEmployeeDocuments}
      hrActivityLogs={hrActivityLogs}
      hrCustomRoles={hrCustomRoles}
      onStaffStatusTransition={onStaffStatusTransition}
      onResetStaffPassword={onResetStaffPassword}
      onNotify={onNotify}
      initialOpenAdd={pageId === 'add_staff'}
      lang={lang}
    />
  );
};
