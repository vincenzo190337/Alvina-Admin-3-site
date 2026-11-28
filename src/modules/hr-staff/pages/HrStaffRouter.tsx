/**
 * ALVINA ERP - HR & STAFF MANAGEMENT MODULE ROUTER
 * Handles Staff Directory, Role Permissions Matrix, Attendance, Leave, Shifts, Payroll, KPI, and Activity Logs.
 */

import React, { useState, useMemo } from 'react';
import { StaffView } from '../../../views/StaffView';
import {
  StaffMember,
  StaffActivityNotification,
  Order,
  AttendanceEntry,
  LeaveRequestRecord,
  PayrollRecord,
  ApprovalRequest,
  Language,
  HrJobVacancy,
  HrCandidate,
  HrOnboardingRecord,
  HrTrainingProgram,
  HrEmployeeDocument,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrHolidayItem,
  HrOffboardingRecord,
} from '../../../types';
import { HrRecruitmentView } from '../components/HrRecruitmentView';
import { HrOnboardingView } from '../components/HrOnboardingView';
import { HrTrainingView } from '../components/HrTrainingView';
import { HrDocumentsView } from '../components/HrDocumentsView';
import { HrSelfServiceView } from '../components/HrSelfServiceView';
import { HrOffboardingView } from '../components/HrOffboardingView';
import { HrReportsView } from '../components/HrReportsView';
import {
  SYSTEM_ROLES,
  permissionService,
  UserRole,
  EXCHANGE_PERMISSION_KEYS,
  ERP_GRANULAR_PERMISSION_KEYS,
  GRANULAR_PERMISSION_LABELS,
  GranularPermission,
} from '../../../services/permissions/permissionsService';
import { auditService } from '../../../services/audit/auditService';
import { MAIN_MENUS } from '../../../app/navigation';
import {
  ShieldCheck,
  Clock,
  DollarSign,
  Calendar,
  CheckCircle2,
  XCircle,
  Award,
  Activity,
  Briefcase,
  Check,
  Plus,
  ListTodo,
  FileCheck,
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
  onSaveHrVacancies?: (next: HrJobVacancy[]) => void;
  onSaveHrCandidates?: (next: HrCandidate[]) => void;
  onSaveHrOnboardings?: (next: HrOnboardingRecord[]) => void;
  onSaveHrTrainings?: (next: HrTrainingProgram[]) => void;
  onSaveHrEmployeeDocuments?: (next: HrEmployeeDocument[]) => void;
  onSaveHrProfileRequests?: (next: HrProfileUpdateRequest[]) => void;
  onSaveHrNotices?: (next: HrStaffNotice[]) => void;
  onSaveHrHolidays?: (next: HrHolidayItem[]) => void;
  onSaveHrOffboardings?: (next: HrOffboardingRecord[]) => void;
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
  onSaveHrVacancies,
  onSaveHrCandidates,
  onSaveHrOnboardings,
  onSaveHrTrainings,
  onSaveHrEmployeeDocuments,
  onSaveHrProfileRequests,
  onSaveHrNotices,
  onSaveHrHolidays,
  onSaveHrOffboardings,
  userName = 'Admin',
  userEmail = '',
  userRole = 'Admin',
  staffGrantedPermissions = [],
  companyName: _companyName,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  // Role sidebar page override editor state
  const [selectedRoleForOverride, setSelectedRoleForOverride] = useState<UserRole>('Order Manager');
  const [roleOverrideVersion, setRoleOverrideVersion] = useState(0);

  // Attendance quick check-in staff selector
  const [selectedAttStaffId, setSelectedAttStaffId] = useState<number>(staff[0]?.id || 0);
  const [localAttendance, setLocalAttendance] = useState<AttendanceEntry[]>([]);

  // Leave request form state
  const [leaveStaffName, setLeaveStaffName] = useState<string>(staff[0]?.name || 'Operations Desk');
  const [leavePosition, setLeavePosition] = useState<string>(staff[0]?.role || 'Staff');
  const [leaveType, setLeaveType] = useState<LeaveRequestRecord['leaveType']>('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveRejoin, setLeaveRejoin] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');
  const [localLeaves, setLocalLeaves] = useState<LeaveRequestRecord[]>([]);

  // Shift management roster state (keyed by staff id)
  const [shiftAssignments, setShiftAssignments] = useState<Record<number, string>>({});

  // Payroll editable bonus/deduction per staff id
  const [localPayroll, setLocalPayroll] = useState<PayrollRecord[]>([]);
  const [payrollMonth, setPayrollMonth] = useState<string>(todayStr.slice(0, 7));

  // Shared Operational Tasks state
  const [tasks, setTasks] = useState<OperationalTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_operational_tasks_v1');
      return saved
        ? JSON.parse(saved)
        : [
            { id: 'TSK-101', title: 'Showroom seasonal collection display setup', assignedTo: 'Store Manager', priority: 'High', deadline: todayStr, status: 'In Progress' },
            { id: 'TSK-102', title: 'Quality check & SKU tagging for incoming garments', assignedTo: 'Inventory Desk', priority: 'Medium', deadline: todayStr, status: 'Todo' },
          ];
    } catch {
      return [];
    }
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState(staff[0]?.name || 'Operations Desk');

  const persistTasks = (updater: (prev: OperationalTaskItem[]) => OperationalTaskItem[]) => {
    setTasks((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const effectiveAttendance = attendanceRecords.length > 0 ? attendanceRecords : localAttendance;
  const effectiveLeaves = leaveRequests.length > 0 ? leaveRequests : localLeaves;
  const effectivePayroll = payrollRecords.length > 0 ? payrollRecords : localPayroll;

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

  // Staff Performance computed dynamically from real orders
  const staffPerformanceRows = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    return staff.map((s) => {
      const matched = activeOrders.filter(
        (o) =>
          o.enteredBy === s.name ||
          o.enteredBy === s.role ||
          (s.role === 'Super Admin' && !o.enteredBy)
      );
      const delivered = matched.filter((o) => o.status === 'Delivered');
      const cancelled = matched.filter((o) => o.status === 'Cancelled' || o.status === 'Returned');
      const totalRevenue = matched.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      return {
        staff: s,
        totalOrders: matched.length,
        deliveredCount: delivered.length,
        cancelledCount: cancelled.length,
        totalRevenue,
      };
    });
  }, [staff, orders]);

  // HR & Staff Overview Dashboard
  if (pageId === 'hr_dashboard') {
    const activeStaffCount = staff.filter((s) => s.status === 'Active').length;
    const todayAtt = effectiveAttendance.filter((a) => a.date === todayStr).length;
    const pendingLeaves = effectiveLeaves.filter((l) => l.status === 'Pending').length;
    const pendingApprovals = approvals.filter((a) => a.status === 'Pending').length;

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'টিম, এইচআর ও স্টাফ ড্যাশবোর্ড' : 'Staff & HR Operations Dashboard'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'টিম সদস্য, উপস্থিতি, রোল পারমিশন এবং এক্সচেঞ্জ দায়িত্ব বণ্টন পরিচালনা করুন'
                : 'Live headcount, daily check-ins, leave approvals, and Exchange RBAC assignments'}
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
              onClick={() => onNavigate('roles_permissions')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-semibold cursor-pointer"
            >
              {isBn ? 'রোল ও পারমিশন' : 'Permissions Matrix'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সক্রিয় স্টাফ' : 'Active Staff'}</div>
            <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">
              {activeStaffCount} / {staff.length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'আজকের উপস্থিতি' : 'Today Check-ins'}</div>
            <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1">{todayAtt}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'অপেক্ষমাণ ছুটি' : 'Pending Leaves'}</div>
            <div className="text-2xl font-black text-amber-400 font-mono tabular-nums mt-1">{pendingLeaves}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'অভ্যন্তরীণ অনুমোদন' : 'Pending Approvals'}</div>
            <div className="text-2xl font-black text-[#2563EB] font-mono tabular-nums mt-1">{pendingApprovals}</div>
          </div>
        </div>

        {/* Extended HR Modules Quick Access */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          {[
            { id: 'hr_recruitment', label: isBn ? 'রিক্রুটমেন্ট' : 'Recruitment', count: hrVacancies.filter((v) => v.status === 'Open').length },
            { id: 'hr_onboarding', label: isBn ? 'অনবোর্ডিং' : 'Onboarding', count: hrOnboardings.filter((o) => o.status !== 'Completed').length },
            { id: 'hr_training', label: isBn ? 'ট্রেনিং' : 'Training', count: hrTrainings.length },
            { id: 'hr_documents', label: isBn ? 'ডকুমেন্টস' : 'Documents', count: hrEmployeeDocuments.length },
            { id: 'hr_self_service', label: isBn ? 'সেলফ সার্ভিস' : 'Self Service', count: hrNotices.length },
            { id: 'hr_offboarding', label: isBn ? 'অফবোর্ডিং' : 'Offboarding', count: hrOffboardings.filter((o) => o.status !== 'Completed').length },
            { id: 'hr_reports', label: isBn ? 'রিপোর্টস' : 'Reports', count: 12 },
          ].map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onNavigate(tile.id)}
              className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] text-left transition-colors cursor-pointer"
            >
              <div className="text-[var(--admin-text-muted)] font-semibold">{tile.label}</div>
              <div className="text-lg font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">{tile.count}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Roles & Permissions Matrix Page (with 9 Exchange Workflow Permissions + Page Access Overrides)
  if (pageId === 'roles_permissions' || pageId === 'roles_matrix') {
    const currentOverrides = permissionService.getRolePageOverridesFor(selectedRoleForOverride);
    const currentGranular = permissionService.getGranularPermissions(selectedRoleForOverride);
    void roleOverrideVersion;

    const handleToggleRolePage = (targetPageId: string) => {
      if (selectedRoleForOverride === 'Super Admin') return;
      const next = currentOverrides.includes(targetPageId)
        ? currentOverrides.filter((id) => id !== targetPageId)
        : [...currentOverrides, targetPageId];
      permissionService.saveRolePageOverrides(selectedRoleForOverride, next);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.(
        'success',
        isBn
          ? `${selectedRoleForOverride} পেজ অ্যাক্সেস আপডেট হয়েছে`
          : `Updated page permissions for ${selectedRoleForOverride}`
      );
    };

    const handleToggleExchangePerm = (perm: GranularPermission) => {
      if (selectedRoleForOverride === 'Super Admin') return;
      permissionService.toggleRoleGranularPermission(selectedRoleForOverride, perm);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.(
        'success',
        isBn
          ? `${selectedRoleForOverride} এক্সচেঞ্জ অনুমতি আপডেট হয়েছে`
          : `Updated ${perm} for ${selectedRoleForOverride}`
      );
    };

    const handleResetRolePages = () => {
      permissionService.saveRolePageOverrides(selectedRoleForOverride, []);
      permissionService.resetRoleGranularPermissions(selectedRoleForOverride);
      setRoleOverrideVersion((v) => v + 1);
      onNotify?.(
        'info',
        isBn ? 'ডিফল্ট রোল পারমিশনে রিসেট করা হয়েছে' : 'Reset to default role permissions'
      );
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-400" />
            <span>
              {pageId === 'roles_matrix'
                ? (isBn ? 'সিস্টেম রোল ও সক্ষমতা কার্ড' : 'System Roles Matrix')
                : (isBn ? 'রোল পারমিশন ও এক্সচেঞ্জ কন্ট্রোল (RBAC)' : 'Permissions, Page Overrides & Two-Way Exchange Controls')}
            </span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'প্রতিটি রোলের মডিউল অ্যাক্সেস এবং টু-ওয়ে এক্সচেঞ্জের ৯টি সূক্ষ্ম অনুমতি (Receiving, Inspection, Policy) নিয়ন্ত্রণ করুন'
              : 'Configure role capabilities, interactive 9-point Two-Way Exchange permissions, and sidebar page overrides'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(SYSTEM_ROLES).map((r) => (
            <div key={r.name} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[var(--admin-text)]">{r.name}</h4>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[#2563EB]">
                  {r.allowedActions.length} Actions
                </span>
              </div>
              <p className="text-xs text-[var(--admin-text-muted)]">{r.description}</p>
              <div className="pt-2 border-t border-[var(--admin-border)]">
                <div className="text-[11px] font-bold text-[var(--admin-text-muted)] mb-1.5 uppercase">
                  {isBn ? 'অনুমোদিত মডিউল' : 'Allowed Modules'}
                </div>
                <div className="flex flex-wrap gap-1">
                  {r.allowedModules.map((m) => (
                    <span
                      key={m}
                      className="px-2 py-0.5 rounded-md text-[10px] bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Role Selector + 9 Exchange Granular Permissions */}
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'টু-ওয়ে এক্সচেঞ্জ ও সাইডবার পারমিশন কন্ট্রোল' : 'Per-Role Two-Way Exchange & Page Permissions'}
              </h4>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'রোল বাছাই করে এক্সচেঞ্জ গ্রহণ, ডেলিভারি আনলক ও কোয়ারেন্টাইন ইনস্পেকশন অনুমতি নির্ধারণ করুন'
                  : 'Select a role to grant or revoke Exchange workflow controls and page visibility'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedRoleForOverride}
                onChange={(e) => setSelectedRoleForOverride(e.target.value as UserRole)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs outline-none"
              >
                {Object.keys(SYSTEM_ROLES)
                  .filter((r) => r !== 'Super Admin')
                  .map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleResetRolePages}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-xs font-bold cursor-pointer"
              >
                {isBn ? 'রিসেট ডিফল্ট' : 'Reset Default'}
              </button>
            </div>
          </div>

          {/* 9 Exchange Granular Permissions Grid */}
          <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="text-xs font-bold text-[var(--admin-soft-text)] uppercase tracking-wide">
              {isBn ? '৯টি টু-ওয়ে এক্সচেঞ্জ পারমিশন কন্ট্রোল' : '9 Two-Way Exchange Workflow Permissions'} ({selectedRoleForOverride})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {EXCHANGE_PERMISSION_KEYS.map((permKey) => {
                const enabled = currentGranular.includes(permKey);
                const label = GRANULAR_PERMISSION_LABELS[permKey];
                return (
                  <label
                    key={permKey}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                      enabled
                        ? 'bg-[var(--admin-surface)] border-[#2563EB]/60 text-[var(--admin-text)]'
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
                      <div className="font-semibold leading-snug">{isBn ? label.bn : label.en}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{permKey}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 14 Core ERP Granular Permissions Grid (§25) */}
          <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="text-xs font-bold text-[var(--admin-soft-text)] uppercase tracking-wide">
              {isBn ? 'অর্ডার, প্রোডাক্ট, স্টক ও সেটিংস পারমিশন কন্ট্রোল' : 'Core ERP Granular Permissions (Orders, Inventory, Staff & Settings)'} ({selectedRoleForOverride})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ERP_GRANULAR_PERMISSION_KEYS.map((permKey) => {
                const enabled = currentGranular.includes(permKey);
                const label = GRANULAR_PERMISSION_LABELS[permKey];
                const isSuperOnly =
                  permKey === 'orders.edit_delivered' ||
                  permKey === 'orders.override_status' ||
                  permKey === 'orders.permanent_delete';
                return (
                  <label
                    key={permKey}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                      enabled
                        ? 'bg-[var(--admin-surface)] border-[#2563EB]/60 text-[var(--admin-text)]'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleToggleExchangePerm(permKey)}
                      className="mt-0.5 accent-[#2563EB]"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold leading-snug flex flex-wrap items-center gap-1">
                        <span>{isBn ? label.bn : label.en}</span>
                        {isSuperOnly && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-400 text-[9px] font-bold">
                            Super Admin
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{permKey}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MAIN_MENUS.map((menu) => (
              <div key={menu.id} className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="text-[11px] font-bold text-[#2563EB] uppercase">
                  {isBn ? menu.titleBn : menu.titleEn}
                </div>
                <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                  {menu.pages.map((pg) => {
                    const checked = currentOverrides.length === 0 || currentOverrides.includes(pg.id);
                    return (
                      <label
                        key={pg.id}
                        className="flex items-center gap-2 text-xs text-[var(--admin-text)] cursor-pointer hover:text-[var(--admin-text)]"
                      >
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
      </div>
    );
  }

  // Attendance Page (§17 Single Daily Record per Staff + Date combining Check-In, Check-Out & Duty Duration)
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

    const formatDurationFromTimes = (timeIn?: string, timeOut?: string): { totalMinutes?: number; label: string } => {
      const mIn = parseTimeToMinutes(timeIn);
      const mOut = parseTimeToMinutes(timeOut);
      if (mIn === null || mOut === null) return { label: '--' };
      const diff = mOut >= mIn ? mOut - mIn : 1440 - mIn + mOut;
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      return { totalMinutes: diff, label: `${h}h ${m}m` };
    };

    const todayExistingForSelected = selectedMember
      ? effectiveAttendance.find(
          (a) =>
            a.date === todayStr &&
            ((a.staffId && a.staffId === selectedMember.id) || a.staffName === selectedMember.name)
        )
      : undefined;

    const handleCheckIn = () => {
      if (!selectedMember) return;
      if (todayExistingForSelected) {
        onNotify?.(
          'warning',
          isBn
            ? `${selectedMember.name}-এর আজকের (${todayStr}) হাজিরা রেকর্ড ইতিমধ্যে আছে। শিফট শেষে Check-Out করুন।`
            : `Single daily attendance record already exists for ${selectedMember.name} on ${todayStr}. Use Check-Out when leaving.`
        );
        return;
      }
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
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
      onNotify?.(
        'success',
        isBn
          ? `${selectedMember.name} চেক-ইন সম্পন্ন (${timeStr})`
          : `Check-in recorded for ${selectedMember.name} at ${timeStr}`
      );
    };

    const handleCheckOut = (attId: string) => {
      const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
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
      onNotify?.('info', isBn ? `চেক-আউট সম্পন্ন (${timeStr})` : `Check-out & duty duration logged at ${timeStr}`);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span>{isBn ? 'দৈনিক স্টাফ উপস্থিতি ও ডিউটি সময়' : 'Daily Attendance & Duty Duration'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'প্রতি স্টাফ ও তারিখের জন্য একক উপস্থিতি সারিতে চেক-ইন, চেক-আউট ও মোট ডিউটি সময়'
                : 'Single daily attendance record per staff member combining Check-In, Check-Out & Total Duty Duration'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {staff.length > 0 && (
              <select
                value={selectedMember?.id || ''}
                onChange={(e) => setSelectedAttStaffId(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs outline-none"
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
              disabled={!selectedMember || Boolean(todayExistingForSelected)}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-bold text-xs rounded-xl cursor-pointer"
            >
              {isBn ? 'চেক-ইন করুন' : 'Check In'}
            </button>
            {todayExistingForSelected && (!todayExistingForSelected.timeOut || todayExistingForSelected.timeOut === '--') && (
              <button
                type="button"
                onClick={() => handleCheckOut(todayExistingForSelected.id)}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {isBn ? 'চেক-আউট করুন' : 'Check Out Now'}
              </button>
            )}
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'তারিখ' : 'Date'}</th>
                <th className="p-3.5">{isBn ? 'স্টাফের নাম' : 'Staff Name'}</th>
                <th className="p-3.5">{isBn ? 'পদবী / রোল' : 'Position / Role'}</th>
                <th className="p-3.5">{isBn ? 'চেক-ইন সময়' : 'Check-In Time'}</th>
                <th className="p-3.5">{isBn ? 'চেক-আউট সময়' : 'Check-Out Time'}</th>
                <th className="p-3.5">{isBn ? 'মোট ডিউটি সময়' : 'Total Duty Duration'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {effectiveAttendance.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn
                      ? 'এখনো কোনো হাজিরা লগ করা হয়নি। উপরে স্টাফ বেছে চেক-ইন করুন।'
                      : 'No attendance logs recorded yet. Select a staff member above to Check In.'}
                  </td>
                </tr>
              ) : (
                effectiveAttendance.map((a) => {
                  const computed =
                    a.totalDurationLabel ||
                    (a.timeOut && a.timeOut !== '--' ? formatDurationFromTimes(a.timeIn, a.timeOut).label : 'In Shift');
                  return (
                    <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">{a.date}</td>
                      <td className="p-3.5 font-bold text-[var(--admin-text)]">{a.staffName}</td>
                      <td className="p-3.5 text-[var(--admin-text-muted)]">{a.staffPosition || a.role}</td>
                      <td className="p-3.5 font-mono text-emerald-400">{a.timeIn}</td>
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">{a.timeOut || '--'}</td>
                      <td className="p-3.5 font-mono font-semibold text-[#2563EB] tabular-nums">{computed}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            a.status === 'Present'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : a.status === 'Late'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {(!a.timeOut || a.timeOut === '--') && (
                          <button
                            type="button"
                            onClick={() => handleCheckOut(a.id)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] text-[11px] font-bold cursor-pointer"
                          >
                            {isBn ? 'চেক-আউট' : 'Check Out'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Leave Management Page (§18 Staff Name, Position, Reason textarea, Leave Dates, Rejoining Date, Approval & History)
  if (pageId === 'leave_management') {
    const handleAddLeave = (e: React.FormEvent) => {
      e.preventDefault();
      const startMs = new Date(leaveStart).getTime();
      const endMs = new Date(leaveEnd).getTime();
      const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1);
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
      onNotify?.('success', isBn ? 'ছুটির আবেদন জমা হয়েছে' : 'Leave request submitted');
    };

    const handleLeaveAction = (id: string, nextStatus: 'Approved' | 'Rejected') => {
      const next = effectiveLeaves.map((l) =>
        l.id === id ? { ...l, status: nextStatus, updatedAt: new Date().toISOString() } : l
      );
      commitLeaves(next);
      onNotify?.(
        nextStatus === 'Approved' ? 'success' : 'info',
        isBn ? `ছুটির স্ট্যাটাস: ${nextStatus}` : `Leave request marked ${nextStatus}`
      );
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <span>{isBn ? 'ছুটির আবেদন ও অনুমোদন ব্যবস্থাপনা' : 'Leave Management & Approvals'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'স্টাফের নাম, পদবী, কারণ, ছুটির তারিখ, পুনরায় যোগদানের তারিখ ও অনুমোদন ইতিহাস'
              : 'Submit and approve staff leave requests with position, reason details, dates, and rejoining date'}
          </p>
        </div>

        <form onSubmit={handleAddLeave} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'স্টাফের নাম' : 'Staff Name'}</label>
            <select
              value={leaveStaffName}
              onChange={(e) => {
                const nextName = e.target.value;
                setLeaveStaffName(nextName);
                const m = staff.find((s) => s.name === nextName);
                if (m) setLeavePosition(m.role);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'পদবী' : 'Position'}</label>
            <input
              type="text"
              value={leavePosition}
              onChange={(e) => setLeavePosition(e.target.value)}
              placeholder={isBn ? 'যেমন: অর্ডার ম্যানেজার' : 'e.g. Order Manager'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'ছুটির ধরন' : 'Leave Type'}</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveRequestRecord['leaveType'])}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Emergency">Emergency</option>
              <option value="Annual">Annual</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'শুরুর তারিখ' : 'Start Date'}</label>
            <input
              type="date"
              value={leaveStart}
              onChange={(e) => setLeaveStart(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'শেষ তারিখ' : 'End Date'}</label>
            <input
              type="date"
              value={leaveEnd}
              onChange={(e) => setLeaveEnd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'পুনরায় যোগদান' : 'Rejoining Date'}</label>
            <input
              type="date"
              value={leaveRejoin}
              onChange={(e) => setLeaveRejoin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'ছুটির বিস্তারিত কারণ' : 'Reason for Leave'}</label>
            <textarea
              rows={2}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder={isBn ? 'ছুটির বিস্তারিত কারণ লিখুন...' : 'Enter full reason / notes for leave request...'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'আবেদন জমা দিন' : 'Submit Leave'}</span>
            </button>
          </div>
        </form>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'স্টাফ ও পদবী' : 'Staff & Position'}</th>
                <th className="p-3.5">{isBn ? 'ধরন' : 'Type'}</th>
                <th className="p-3.5">{isBn ? 'ছুটির সময়কাল' : 'Leave Dates'}</th>
                <th className="p-3.5">{isBn ? 'যোগদানের তারিখ' : 'Rejoining Date'}</th>
                <th className="p-3.5">{isBn ? 'কারণ' : 'Reason'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5 text-right">{isBn ? 'সিদ্ধান্ত' : 'Decision'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {effectiveLeaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো ছুটির আবেদন নেই।' : 'No leave requests recorded.'}
                  </td>
                </tr>
              ) : (
                effectiveLeaves.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-bold text-[var(--admin-text)]">
                      {l.staffName}
                      <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">{l.staffPosition || l.role}</div>
                    </td>
                    <td className="p-3.5 text-[var(--admin-text)]">{l.leaveType}</td>
                    <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">
                      {l.startDate} → {l.endDate} ({l.days}d)
                    </td>
                    <td className="p-3.5 font-mono text-[#2563EB]">{l.rejoiningDate || l.endDate}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)] max-w-xs">{l.reason}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'Approved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : l.status === 'Rejected'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {l.status === 'Pending' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLeaveAction(l.id, 'Approved')}
                            className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                            title={isBn ? 'অনুমোদন' : 'Approve'}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLeaveAction(l.id, 'Rejected')}
                            className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                            title={isBn ? 'বাতিল' : 'Reject'}
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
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

  // Shift Management Roster Page
  if (pageId === 'shift_management') {
    const shiftOptions = [
      'Morning Shift (09:00 AM - 05:00 PM)',
      'Evening Shift (02:00 PM - 10:00 PM)',
      'Full Day Showroom (10:00 AM - 09:00 PM)',
    ];
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-sky-400" />
            <span>{isBn ? 'ডিউটি শিফট রোস্টার ম্যানেজমেন্ট' : 'Staff Duty Shift Roster'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'শোরুম ও অনলাইন টিমের শিফট সূচি নির্ধারণ করুন'
              : 'Assign Morning, Evening, or Full Day showroom shifts per role desk'}
          </p>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'স্টাফ ডেস্ক' : 'Staff Desk'}</th>
                <th className="p-3.5">{isBn ? 'রোল' : 'Role'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5">{isBn ? 'নির্ধারিত শিফট' : 'Assigned Shift'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {staff.map((s, idx) => {
                const currentShift = shiftAssignments[s.id] || shiftOptions[idx % shiftOptions.length];
                return (
                  <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-bold text-[var(--admin-text)]">{s.name}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)]">{s.role}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'Active'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={currentShift}
                        onChange={(e) => {
                          setShiftAssignments((prev) => ({ ...prev, [s.id]: e.target.value }));
                          onNotify?.(
                            'info',
                            isBn ? `${s.name} শিফট আপডেট হয়েছে` : `Shift updated for ${s.name}`
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs outline-none"
                      >
                        {shiftOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Payroll Page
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
        staffName: member.name,
        role: member.role,
        month: payrollMonth,
        baseSalary: base,
        bonus: 0,
        deduction: 0,
        netPayable: base,
        status: 'Pending',
        paymentMethod: 'Bank',
      };
    };

    const upsertPayroll = (rec: PayrollRecord) => {
      const idx = effectivePayroll.findIndex(
        (p) => p.staffId === rec.staffId && p.month === rec.month
      );
      const next =
        idx >= 0
          ? effectivePayroll.map((p, i) => (i === idx ? rec : p))
          : [rec, ...effectivePayroll];
      commitPayroll(next);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-400" />
              <span>{isBn ? 'বেতন ও পে-রোল ম্যানেজমেন্ট' : 'Salary & Payroll Management'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'মূল বেতন, বোনাস, কর্তন এবং পে-স্লিপ পরিশোধ হিসাব'
                : 'Calculate base salary, bonuses, deductions, and mark monthly payroll disbursements'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--admin-text-muted)]">{isBn ? 'মাস:' : 'Month:'}</span>
            <input
              type="month"
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none font-mono"
            />
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'স্টাফ ডেস্ক' : 'Staff Desk'}</th>
                <th className="p-3.5">{isBn ? 'রোল' : 'Role'}</th>
                <th className="p-3.5">{isBn ? 'মূল বেতন' : 'Base Salary'}</th>
                <th className="p-3.5">{isBn ? 'বোনাস (+)' : 'Bonus (+)'}</th>
                <th className="p-3.5">{isBn ? 'কর্তন (-)' : 'Deduction (-)'}</th>
                <th className="p-3.5">{isBn ? 'নিট প্রদেয়' : 'Net Payable'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস / অ্যাকশন' : 'Status / Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {staff.map((s) => {
                const rec = getRecordFor(s);
                return (
                  <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                    <td className="p-3.5 font-bold text-[var(--admin-text)]">{s.name}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)]">{s.role}</td>
                    <td className="p-3.5 text-[var(--admin-text)] font-mono tabular-nums">
                      ৳{rec.baseSalary.toLocaleString()}
                    </td>
                    <td className="p-3.5">
                      <input
                        type="number"
                        min={0}
                        value={rec.bonus}
                        onChange={(e) => {
                          const bonus = Math.max(0, Number(e.target.value) || 0);
                          upsertPayroll({
                            ...rec,
                            bonus,
                            netPayable: Math.max(0, rec.baseSalary + bonus - rec.deduction),
                          });
                        }}
                        className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-emerald-300 font-mono tabular-nums outline-none"
                      />
                    </td>
                    <td className="p-3.5">
                      <input
                        type="number"
                        min={0}
                        value={rec.deduction}
                        onChange={(e) => {
                          const deduction = Math.max(0, Number(e.target.value) || 0);
                          upsertPayroll({
                            ...rec,
                            deduction,
                            netPayable: Math.max(0, rec.baseSalary + rec.bonus - deduction),
                          });
                        }}
                        className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-rose-300 font-mono tabular-nums outline-none"
                      />
                    </td>
                    <td className="p-3.5 font-bold text-[var(--admin-text)] font-mono tabular-nums">
                      ৳{rec.netPayable.toLocaleString()}
                    </td>
                    <td className="p-3.5">
                      {rec.status === 'Paid' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                          <Check className="w-3 h-3" />
                          <span>{isBn ? 'পরিশোধিত' : 'Paid'}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            upsertPayroll({
                              ...rec,
                              status: 'Paid',
                              paidAt: new Date().toISOString().slice(0, 10),
                            });
                            onNotify?.(
                              'success',
                              isBn
                                ? `${s.name}-এর বেতন পরিশোধিত চিহ্নিত হয়েছে`
                                : `Marked payroll Paid for ${s.name}`
                            );
                          }}
                          className="px-3 py-1 rounded-lg text-[11px] font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                        >
                          {isBn ? 'পরিশোধ করুন' : 'Mark Paid'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Staff Performance KPI Page
  if (pageId === 'staff_performance') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Award className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'স্টাফ পারফরম্যান্স ও অর্ডার কেপিআই' : 'Staff Performance & Order KPI'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'প্রকৃত অর্ডার ডাটা থেকে প্রতিটি স্টাফ ডেস্কের বিক্রয় ও ডেলিভারি পারফরম্যান্স'
              : 'Live order volume, delivery completion, and revenue metrics computed per role desk'}
          </p>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'স্টাফ ডেস্ক' : 'Staff Desk'}</th>
                <th className="p-3.5">{isBn ? 'রোল' : 'Role'}</th>
                <th className="p-3.5">{isBn ? 'মোট অর্ডার' : 'Assigned Orders'}</th>
                <th className="p-3.5">{isBn ? 'ডেলিভার্ড' : 'Delivered'}</th>
                <th className="p-3.5">{isBn ? 'বাতিল / রিটার্ন' : 'Cancelled / Returned'}</th>
                <th className="p-3.5 text-right">{isBn ? 'মোট বিক্রয়' : 'Revenue Handled'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {staffPerformanceRows.map((row) => (
                <tr key={row.staff.id} className="hover:bg-[var(--admin-soft-bg)]">
                  <td className="p-3.5 font-bold text-[var(--admin-text)]">{row.staff.name}</td>
                  <td className="p-3.5 text-[var(--admin-text-muted)]">{row.staff.role}</td>
                  <td className="p-3.5 font-mono tabular-nums text-[var(--admin-text)]">{row.totalOrders}</td>
                  <td className="p-3.5 font-mono tabular-nums text-emerald-400">{row.deliveredCount}</td>
                  <td className="p-3.5 font-mono tabular-nums text-rose-400">{row.cancelledCount}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-bold text-[var(--admin-text)]">
                    ৳{row.totalRevenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Staff Activity Logs Page
  if (pageId === 'staff_activity_logs') {
    const auditEntries = auditService.getLogs();
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Activity className="w-5 h-5 text-sky-400" />
              <span>{isBn ? 'স্টাফ অ্যাক্টিভিটি ও অডিট লগ' : 'Staff Activity & Audit Trail'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'অর্ডার, পেমেন্ট ও ইনভেন্টরি কার্যক্রমের রিয়েল-টাইম অডিট রেকর্ড'
                : 'Real-time operational notifications combined with system audit logs'}
            </p>
          </div>
          {onClearNotifications && (
            <button
              type="button"
              onClick={onClearNotifications}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-xs font-bold cursor-pointer"
            >
              {isBn ? 'নোটিফিকেশন ক্লিয়ার করুন' : 'Clear Feed'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'লাইভ স্টাফ নোটিফিকেশন' : 'Live Staff Notifications'}
            </h4>
            {staffNotifications.length === 0 ? (
              <div className="text-xs text-[var(--admin-text-muted)] py-6 text-center">
                {isBn ? 'কোনো নোটিফিকেশন নেই' : 'No recent notifications'}
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {staffNotifications.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--admin-text)]">
                        {n.staffName} ({n.staffRole})
                      </span>
                      <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{n.timestamp}</span>
                    </div>
                    <div className="text-[var(--admin-text)] mt-1">
                      {n.action} — <span className="text-[#2563EB]">{n.target}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সিস্টেম অডিট রেকর্ড' : 'System Audit Logs'}
            </h4>
            {auditEntries.length === 0 ? (
              <div className="text-xs text-[var(--admin-text-muted)] py-6 text-center">
                {isBn ? 'কোনো অডিট লগ পাওয়া যায়নি' : 'No system audit logs recorded yet'}
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {auditEntries.slice(0, 30).map((entry) => (
                  <div key={entry.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--admin-soft-text)]">{entry.action}</span>
                      <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{entry.timestamp}</span>
                    </div>
                    <div className="text-[var(--admin-text-muted)] mt-1">
                      {entry.changedBy?.userName || 'System'} • {entry.entityType} #{entry.entityId} — {entry.details}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Operational Tasks (Menu 11)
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
      onNotify?.('success', isBn ? 'নতুন অপারেশনাল কাজ যোগ হয়েছে' : 'Operational task created');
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'দৈনিক অপারেশনাল কাজ ও এসাইনমেন্ট' : 'Operational Tasks & Assignments'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'টিম অনুযায়ী কাজ বণ্টন, ডেডলাইন এবং স্ট্যাটাস ট্র্যাকিং' : 'Distribute showroom and warehouse tasks by staff role and toggle live status'}
            </p>
          </div>
          <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder={isBn ? 'নতুন কাজের বিবরণ...' : 'New operational task...'}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            />
            <select
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.name}>{s.name} ({s.role})</option>
              ))}
              <option value="Operations Desk">Operations Desk</option>
            </select>
            <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'কাজ যোগ' : 'Add Task'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tasks.map((t) => (
            <div key={t.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[#2563EB]">
                  {t.id}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${t.priority === 'High' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {t.priority} Priority
                </span>
              </div>
              <h4 className="text-sm font-bold text-[var(--admin-text)] leading-snug">{t.title}</h4>
              <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'দায়িত্বে:' : 'Assigned:'} {t.assignedTo}</div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)] font-mono">{isBn ? 'ডেডলাইন:' : 'Due:'} {t.deadline}</span>
                <button type="button" onClick={() => toggleTask(t.id)} className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer">
                  {t.status}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Internal Approvals (Menu 11 — synced with App.tsx lifted approvals)
  if (pageId === 'internal_approvals' || pageId === 'approvals') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-amber-400" />
              <span>{isBn ? 'অভ্যন্তরীণ অনুমোদন ও সাইন-অফ' : 'Internal Approvals & Management Sign-off'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'খরচ, রিফান্ড, ডিসকাউন্ট ও স্টক সমন্বয়ের পেন্ডিং অনুমোদন পরিচালনা করুন'
                : 'Approve or reject pending discount overrides, expense vouchers, refunds, and stock write-offs'}
            </p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-amber-500/15 text-amber-300 font-mono text-xs font-bold tabular-nums">
            {approvals.filter((a) => a.status === 'Pending').length} {isBn ? 'পেন্ডিং' : 'Pending'}
          </span>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">#</th>
                  <th className="p-3.5">{isBn ? 'ধরন' : 'Type'}</th>
                  <th className="p-3.5">{isBn ? 'শিরোনাম ও বিবরণ' : 'Title & Details'}</th>
                  <th className="p-3.5">{isBn ? 'আবেদনকারী' : 'Requested By'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'পরিমাণ' : 'Amount'}</th>
                  <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {approvals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো অনুমোদন রিকোয়েস্ট নেই' : 'No approval requests queued.'}
                    </td>
                  </tr>
                ) : (
                  approvals.map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5 font-mono text-[var(--admin-text)]">#{a.id}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">
                          {a.requestType}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-[var(--admin-text)]">{a.amountOrDetails}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{a.reason}</div>
                      </td>
                      <td className="p-3.5 text-[var(--admin-text)]">{a.requestedBy}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-400 tabular-nums">
                        {a.requestDate}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            a.status === 'Approved'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : a.status === 'Rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {a.status === 'Pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateApproval?.(a.id, 'Approved');
                                onNotify?.('success', isBn ? `অনুমোদন #${a.id} Approved হয়েছে` : `Approved request #${a.id}`);
                              }}
                              className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold cursor-pointer"
                            >
                              {isBn ? 'এপ্রুভ' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateApproval?.(a.id, 'Rejected');
                                onNotify?.('info', isBn ? `অনুমোদন #${a.id} বাতিল হয়েছে` : `Rejected request #${a.id}`);
                              }}
                              className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white font-semibold cursor-pointer"
                            >
                              {isBn ? 'বাতিল' : 'Reject'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--admin-text-muted)]">{a.actionedBy || a.requestDate}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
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
      onNotify={onNotify}
      initialOpenAdd={pageId === 'add_staff'}
      lang={lang}
    />
  );
};
