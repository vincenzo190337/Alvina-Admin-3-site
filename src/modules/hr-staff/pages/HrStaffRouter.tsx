/**
 * ALVINA ERP - HR & STAFF MANAGEMENT MODULE ROUTER
 * Thin, hook-safe dispatcher mapping the 11 flat Staff & HR pages
 * (and legacy route aliases via rawPageId) to dedicated modular HR views.
 */

import React, { useEffect, useState } from 'react';
import { StaffView } from '../../../views/StaffView';
import {
  ApprovalRequest,
  AttendanceEntry,
  HrActivityLog,
  HrCandidate,
  HrCustomRoleRecord,
  HrEmployeeDocument,
  HrHolidayItem,
  HrJobVacancy,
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
import { HrOverviewView } from '../components/HrOverviewView';
import { HrRecruitmentView } from '../components/HrRecruitmentView';
import { HrOnboardingView } from '../components/HrOnboardingView';
import { HrOffboardingView } from '../components/HrOffboardingView';
import { HrAccessControlView } from '../components/HrAccessControlView';
import { HrAttendanceLeaveView } from '../components/HrAttendanceLeaveView';
import { HrPayrollView } from '../components/HrPayrollView';
import { HrPerformanceView } from '../components/HrPerformanceView';
import { HrTrainingView } from '../components/HrTrainingView';
import { HrDocumentsView } from '../components/HrDocumentsView';
import { HrSelfServiceView } from '../components/HrSelfServiceView';
import { HrActivityView } from '../components/HrActivityView';
import { HrReportsView } from '../components/HrReportsView';
import { Award, Briefcase, GraduationCap, UserCheck, UserMinus } from 'lucide-react';

export interface HrStaffRouterProps {
  pageId: string;
  rawPageId?: string;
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

export const HrStaffRouter: React.FC<HrStaffRouterProps> = ({
  pageId,
  rawPageId,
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
  onSaveHrActivityLogs,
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
  const effectiveRaw = rawPageId || pageId;

  // ALL HOOKS DECLARED UNCONDITIONALLY AT TOP LEVEL
  const [recruitTab, setRecruitTab] = useState<'recruitment' | 'onboarding' | 'offboarding'>(
    'recruitment'
  );
  const [perfTab, setPerfTab] = useState<'performance' | 'training'>('performance');
  const [prefillForAddStaff, setPrefillForAddStaff] = useState<{
    candidate: HrCandidate;
    vacancy?: HrJobVacancy;
  } | null>(null);

  useEffect(() => {
    if (effectiveRaw === 'hr_onboarding' || effectiveRaw === 'onboarding') {
      setRecruitTab('onboarding');
    } else if (effectiveRaw === 'hr_offboarding' || effectiveRaw === 'offboarding') {
      setRecruitTab('offboarding');
    } else if (effectiveRaw === 'hr_recruitment' || effectiveRaw === 'recruitment') {
      setRecruitTab('recruitment');
    }

    if (effectiveRaw === 'hr_training' || effectiveRaw === 'training') {
      setPerfTab('training');
    } else if (effectiveRaw === 'staff_performance') {
      setPerfTab('performance');
    }
  }, [pageId, effectiveRaw]);

  const recordHrActivity = (entry: Omit<HrActivityLog, 'id' | 'timestamp'>) => {
    if (!onSaveHrActivityLogs) return;
    const nextEntry: HrActivityLog = {
      ...entry,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    onSaveHrActivityLogs([nextEntry, ...hrActivityLogs].slice(0, 500));
  };

  // 1. OVERVIEW (Direct single page)
  if (
    pageId === 'hr_dashboard' ||
    pageId === 'approvals' ||
    pageId === 'internal_approvals' ||
    pageId === 'operational_tasks'
  ) {
    return (
      <HrOverviewView
        staff={staff}
        approvals={approvals}
        onUpdateApproval={onUpdateApproval}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        hrVacancies={hrVacancies}
        hrCandidates={hrCandidates}
        hrOnboardings={hrOnboardings}
        hrTrainings={hrTrainings}
        hrEmployeeDocuments={hrEmployeeDocuments}
        hrNotices={hrNotices}
        hrHolidays={hrHolidays}
        hrOffboardings={hrOffboardings}
        hrPerformanceReviews={hrPerformanceReviews}
        hrActivityLogs={hrActivityLogs}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 2. STAFF (3 internal tabs: Staff List | Add Staff | Staff Profile Details)
  if (pageId === 'staff_directory' || pageId === 'add_staff' || pageId === 'staff') {
    return (
      <StaffView
        staff={staff}
        onSaveStaff={onSaveStaff}
        onDeleteStaff={onDeleteStaff}
        staffNotifications={staffNotifications}
        onClearNotifications={onClearNotifications}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        performanceReviews={hrPerformanceReviews}
        hrEmployeeDocuments={hrEmployeeDocuments}
        hrActivityLogs={hrActivityLogs}
        hrCustomRoles={hrCustomRoles}
        onStaffStatusTransition={onStaffStatusTransition}
        onResetStaffPassword={onResetStaffPassword}
        onRecordActivity={recordHrActivity}
        onNotify={onNotify}
        initialViewTab={
          prefillForAddStaff || effectiveRaw === 'add_staff' ? 'add' : 'list'
        }
        prefillCandidate={prefillForAddStaff}
        onConsumePrefill={() => setPrefillForAddStaff(null)}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  // 3. RECRUITMENT (3 internal tabs: Recruitment | Onboarding | Offboarding)
  if (
    pageId === 'hr_recruitment' ||
    pageId === 'recruitment' ||
    pageId === 'hr_onboarding' ||
    pageId === 'onboarding' ||
    pageId === 'hr_offboarding' ||
    pageId === 'offboarding'
  ) {
    return (
      <div className="space-y-5">
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#831843]" />
              <span>
                {isBn
                  ? 'রিক্রুটমেন্ট, অনবোর্ডিং ও অফবোর্ডিং'
                  : 'Talent Lifecycle (Recruitment · Onboarding · Offboarding)'}
              </span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'চাকরির বিজ্ঞপ্তি, ক্যান্ডিডেট পাইপলাইন, নতুন কর্মী অনবোর্ডিং ও নিরাপদ এক্সিট ক্লিয়ারেন্স'
                : 'Manage job vacancies, candidate pipeline, 9-step onboarding & guarded exit clearance'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setRecruitTab('recruitment')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                recruitTab === 'recruitment'
                  ? 'bg-[#831843] text-white keep-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Recruitment</span>
            </button>
            <button
              type="button"
              onClick={() => setRecruitTab('onboarding')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                recruitTab === 'onboarding'
                  ? 'bg-[#831843] text-white keep-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Onboarding</span>
            </button>
            <button
              type="button"
              onClick={() => setRecruitTab('offboarding')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                recruitTab === 'offboarding'
                  ? 'bg-[#831843] text-white keep-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <UserMinus className="w-3.5 h-3.5" />
              <span>Offboarding</span>
            </button>
          </div>
        </div>

        {recruitTab === 'recruitment' && (
          <HrRecruitmentView
            vacancies={hrVacancies}
            candidates={hrCandidates}
            staff={staff}
            onSaveVacancies={(next) => onSaveHrVacancies?.(next)}
            onSaveCandidates={(next) => onSaveHrCandidates?.(next)}
            onSaveStaff={onSaveStaff}
            onHireInAddStaff={(cand, vac) => {
              setPrefillForAddStaff({ candidate: cand, vacancy: vac });
              onNavigate('staff_directory');
            }}
            onNotify={onNotify}
            userName={userName}
            userRole={userRole}
            lang={lang}
          />
        )}

        {recruitTab === 'onboarding' && (
          <HrOnboardingView
            onboardings={hrOnboardings}
            staff={staff}
            onSaveOnboardings={(next) => onSaveHrOnboardings?.(next)}
            onNotify={onNotify}
            lang={lang}
          />
        )}

        {recruitTab === 'offboarding' && (
          <HrOffboardingView
            offboardings={hrOffboardings}
            staff={staff}
            payrollRecords={payrollRecords}
            onSaveOffboardings={(next) => onSaveHrOffboardings?.(next)}
            onSaveStaff={onSaveStaff}
            onStaffStatusTransition={onStaffStatusTransition}
            onNotify={onNotify}
            userName={userName}
            userRole={userRole}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 4. ACCESS CONTROL (2 internal tabs: Roles | Permissions)
  if (pageId === 'roles_matrix' || pageId === 'roles_permissions') {
    return (
      <HrAccessControlView
        initialTab={effectiveRaw === 'roles_permissions' ? 'permissions' : 'roles'}
        staff={staff}
        hrCustomRoles={hrCustomRoles}
        hrActivityLogs={hrActivityLogs}
        onSaveStaff={onSaveStaff}
        onSaveHrCustomRoles={onSaveHrCustomRoles}
        onRecordActivity={recordHrActivity}
        userName={userName}
        userRole={userRole}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 5. ATTENDANCE & LEAVE (2 internal tabs: Attendance | Leave)
  if (
    pageId === 'attendance' ||
    pageId === 'my_attendance' ||
    pageId === 'leave_management' ||
    pageId === 'shift_management'
  ) {
    return (
      <HrAttendanceLeaveView
        initialTab={effectiveRaw === 'leave_management' ? 'leave' : 'attendance'}
        openShiftRosterInitially={effectiveRaw === 'shift_management'}
        staff={staff}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        onSaveAttendance={onSaveAttendance}
        onSaveLeaves={onSaveLeaves}
        onSaveStaff={onSaveStaff}
        userName={userName}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 6. PAYROLL (Direct single page, role-gated)
  if (pageId === 'payroll') {
    return (
      <HrPayrollView
        staff={staff}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        onSavePayroll={onSavePayroll}
        userName={userName}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        companyName={companyName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 7. PERFORMANCE & TRAINING (2 internal tabs: Performance | Training)
  if (
    pageId === 'staff_performance' ||
    pageId === 'hr_training' ||
    pageId === 'training'
  ) {
    return (
      <div className="space-y-5">
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#831843]" />
              <span>
                {isBn
                  ? 'পারফরম্যান্স ও ট্রেনিং প্রোগ্রাম'
                  : 'Performance Appraisals & Training'}
              </span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'মাসিক/ত্রৈমাসিক KPI মূল্যায়ন, সেলস কনভার্শন ও কর্মীদের দক্ষতা উন্নয়ন ট্রেনিং'
                : 'KPI scorecards, appraisal feedback & skill development training courses'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setPerfTab('performance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                perfTab === 'performance'
                  ? 'bg-[#831843] text-white keep-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Performance</span>
            </button>
            <button
              type="button"
              onClick={() => setPerfTab('training')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                perfTab === 'training'
                  ? 'bg-[#831843] text-white keep-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Training</span>
            </button>
          </div>
        </div>

        {perfTab === 'performance' && (
          <HrPerformanceView
            staff={staff}
            orders={orders}
            attendanceRecords={attendanceRecords}
            performanceReviews={hrPerformanceReviews}
            onSavePerformanceReviews={(next) => onSaveHrPerformanceReviews?.(next)}
            onNotify={onNotify}
            userName={userName}
            userRole={userRole}
            lang={lang}
          />
        )}

        {perfTab === 'training' && (
          <HrTrainingView
            trainings={hrTrainings}
            staff={staff}
            onSaveTrainings={(next) => onSaveHrTrainings?.(next)}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 8. DOCUMENTS (Direct single page)
  if (pageId === 'hr_documents' || pageId === 'employee_documents') {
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

  // 9. SELF SERVICE (Direct single page, strictly scoped to logged-in employee)
  if (pageId === 'hr_self_service' || pageId === 'self_service') {
    return (
      <HrSelfServiceView
        staff={staff}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        trainings={hrTrainings}
        hrEmployeeDocuments={hrEmployeeDocuments}
        performanceReviews={hrPerformanceReviews}
        profileRequests={hrProfileRequests}
        notices={hrNotices}
        holidays={hrHolidays}
        onSaveAttendance={onSaveAttendance}
        onSaveLeaves={onSaveLeaves}
        onSaveTrainings={onSaveHrTrainings}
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

  // 10. ACTIVITY (Direct single page, read-only audit stream)
  if (pageId === 'staff_activity_logs') {
    return (
      <HrActivityView
        staff={staff}
        hrActivityLogs={hrActivityLogs}
        lang={lang}
      />
    );
  }

  // 11. REPORTS (Direct single page, 7 report categories)
  if (pageId === 'hr_reports') {
    return (
      <HrReportsView
        staff={staff}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        performanceReviews={hrPerformanceReviews}
        orders={orders}
        vacancies={hrVacancies}
        candidates={hrCandidates}
        trainings={hrTrainings}
        offboardings={hrOffboardings}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // Default fallback to HR Overview
  return (
    <HrOverviewView
      staff={staff}
      approvals={approvals}
      onUpdateApproval={onUpdateApproval}
      attendanceRecords={attendanceRecords}
      leaveRequests={leaveRequests}
      payrollRecords={payrollRecords}
      hrVacancies={hrVacancies}
      hrCandidates={hrCandidates}
      hrOnboardings={hrOnboardings}
      hrTrainings={hrTrainings}
      hrEmployeeDocuments={hrEmployeeDocuments}
      hrNotices={hrNotices}
      hrHolidays={hrHolidays}
      hrOffboardings={hrOffboardings}
      hrPerformanceReviews={hrPerformanceReviews}
      hrActivityLogs={hrActivityLogs}
      userRole={userRole}
      staffGrantedPermissions={staffGrantedPermissions}
      onNavigate={onNavigate}
      onNotify={onNotify}
      lang={lang}
    />
  );
};
