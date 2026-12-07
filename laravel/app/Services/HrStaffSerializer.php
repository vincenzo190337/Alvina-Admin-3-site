<?php

namespace App\Services;

use App\Models\HrActivityLog;
use App\Models\HrCandidate;
use App\Models\HrCustomRole;
use App\Models\HrEmployeeDocument;
use App\Models\HrHoliday;
use App\Models\HrJobVacancy;
use App\Models\HrNotice;
use App\Models\HrOffboarding;
use App\Models\HrOnboarding;
use App\Models\HrPerformanceReview;
use App\Models\HrProfileRequest;
use App\Models\HrTraining;
use App\Models\OperationTask;
use App\Models\StaffAttendance;
use App\Models\StaffLeave;
use App\Models\StaffMember;
use App\Models\StaffPayroll;

class HrStaffSerializer
{
    public static function staffToFrontend(StaffMember $m): array
    {
        $perms = is_array($m->permissions_matrix) ? $m->permissions_matrix : [];

        return [
            'id' => (int) $m->id,
            'employeeId' => $m->employee_id,
            'name' => $m->name,
            'email' => $m->email,
            'phone' => $m->phone ?: '',
            // SECURITY: never serialize password or password_hash
            'role' => $m->role ?: 'Staff',
            'customRoleName' => $m->custom_role_name,
            'department' => $m->department ?: 'Operations',
            'designation' => $m->designation ?: $m->role,
            'employmentType' => $m->employment_type ?: 'Full Time',
            'joiningDate' => $m->joining_date?->toDateString(),
            'reportingManager' => $m->reporting_manager,
            'businessCategory' => $m->business_category ?: 'All',
            'workLocation' => $m->work_location ?: 'Dhaka Flagship Showroom',
            'branchId' => $m->branch_id,
            'dateOfBirth' => $m->date_of_birth,
            'gender' => $m->gender ?: '',
            'nidNumber' => $m->nid_number,
            'presentAddress' => $m->present_address,
            'permanentAddress' => $m->permanent_address,
            'emergencyContactName' => $m->emergency_contact_name,
            'emergencyContactPhone' => $m->emergency_contact_phone,
            'emergencyRelation' => $m->emergency_relation,
            'profilePhoto' => $m->profile_photo,
            'internalNotes' => $m->internal_notes,
            'permissions' => [
                'canEditOrders' => (bool) ($perms['canEditOrders'] ?? true),
                'canDeleteOrders' => (bool) ($perms['canDeleteOrders'] ?? false),
                'canApproveRefund' => (bool) ($perms['canApproveRefund'] ?? false),
                'canViewProfit' => (bool) ($perms['canViewProfit'] ?? false),
                'canManageProducts' => (bool) ($perms['canManageProducts'] ?? true),
                'canShowroomPOS' => (bool) ($perms['canShowroomPOS'] ?? false),
                'canCourierSend' => (bool) ($perms['canCourierSend'] ?? true),
                'canExportData' => (bool) ($perms['canExportData'] ?? false),
                'canSuperEdit' => (bool) ($perms['canSuperEdit'] ?? in_array($m->role, ['Founder', 'Super Admin'], true)),
            ],
            'status' => $m->status === 'Inactive' ? 'Inactive' : 'Active',
            'isActiveStatus' => $m->is_active_status ?? ($m->status !== 'Inactive'),
            'deactivationReason' => $m->deactivation_reason,
            'deactivatedBy' => $m->deactivated_by,
            'deactivatedAt' => $m->deactivated_at?->toIso8601String(),
            'activatedBy' => $m->activated_by,
            'activatedAt' => $m->activated_at?->toIso8601String(),
            'lastLoginAt' => $m->last_login_at?->toIso8601String(),
            'lastActiveAt' => $m->last_active_at?->toIso8601String(),
            'lastInactiveAt' => $m->last_inactive_at?->toIso8601String(),
            'salaryAmount' => round((float) $m->salary_amount, 2),
            'allowances' => round((float) ($m->allowances ?? 0), 2),
            'paymentMethod' => $m->payment_method ?: 'bKash',
            'paymentAccountNumber' => $m->payment_account_number,
            'shiftName' => $m->shift_name ?: 'Morning Shift',
            'shiftStartTime' => $m->shift_start_time ?: '10:00',
            'shiftEndTime' => $m->shift_end_time ?: '19:00',
            'invitationStatus' => $m->invitation_status ?: 'Not Sent',
            'invitedAt' => $m->invited_at?->toIso8601String(),
            'isDraft' => (bool) $m->is_draft,
            'allowedPageIds' => is_array($m->allowed_page_ids) ? $m->allowed_page_ids : [],
            'grantedPermissions' => is_array($m->granted_permissions) ? $m->granted_permissions : [],
            'isVerified' => $m->is_verified ?? true,
            'verificationCode' => $m->verification_code,
            'documents' => is_array($m->documents) ? $m->documents : [],
            'createdAt' => $m->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $m->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function attendanceToFrontend(StaffAttendance $a): array
    {
        return [
            'id' => $a->frontend_id ?: ('att-' . $a->id),
            'staffId' => (int) $a->staff_member_id,
            'employeeId' => $a->employee_id ?: $a->staffMember?->employee_id,
            'staffName' => $a->staff_name ?: ($a->staffMember?->name ?? 'Staff'),
            'staffPosition' => $a->staff_position ?: $a->staffMember?->designation,
            'department' => $a->department ?: $a->staffMember?->department,
            'role' => $a->role ?: ($a->staffMember?->role ?? 'Staff'),
            'date' => $a->work_date?->toDateString() ?? now()->toDateString(),
            'timeIn' => $a->time_in ?: ($a->check_in_at?->format('H:i') ?? '10:00'),
            'timeOut' => $a->time_out ?: $a->check_out_at?->format('H:i'),
            'totalMinutes' => $a->total_minutes,
            'totalDurationLabel' => $a->total_duration_label,
            'lateMinutes' => $a->late_minutes,
            'shiftName' => $a->shift_name,
            'status' => $a->status ?: 'Present',
            'note' => $a->notes,
            'correctionNote' => $a->correction_note,
            'approvedBy' => $a->approved_by,
        ];
    }

    public static function leaveToFrontend(StaffLeave $l): array
    {
        return [
            'id' => $l->frontend_id ?: ('lv-' . $l->id),
            'staffId' => (int) $l->staff_member_id,
            'staffName' => $l->staff_name ?: ($l->staffMember?->name ?? 'Staff'),
            'staffPosition' => $l->staff_position ?: $l->staffMember?->designation,
            'department' => $l->department ?: $l->staffMember?->department,
            'role' => $l->role ?: ($l->staffMember?->role ?? 'Staff'),
            'leaveType' => $l->leave_type ?: 'Casual Leave',
            'startDate' => $l->start_date?->toDateString() ?? now()->toDateString(),
            'endDate' => $l->end_date?->toDateString() ?? now()->toDateString(),
            'rejoiningDate' => $l->rejoining_date,
            'days' => (int) ($l->days_count ?: 1),
            'reason' => (string) ($l->reason ?? ''),
            'attachmentName' => $l->attachment_name,
            'attachmentDataUrl' => $l->attachment_data_url,
            'status' => $l->status ?: 'Pending',
            'approvedBy' => $l->reviewed_by,
            'updatedAt' => $l->updated_at?->toIso8601String(),
        ];
    }

    public static function payrollToFrontend(StaffPayroll $p): array
    {
        return [
            'id' => $p->frontend_id ?: ('pay-' . $p->id),
            'staffId' => (int) $p->staff_member_id,
            'employeeId' => $p->employee_id ?: $p->staffMember?->employee_id,
            'staffName' => $p->staff_name ?: ($p->staffMember?->name ?? 'Staff'),
            'department' => $p->department ?: $p->staffMember?->department,
            'role' => $p->role ?: ($p->staffMember?->role ?? 'Staff'),
            'month' => $p->period_month,
            'baseSalary' => round((float) $p->basic_salary, 2),
            'allowances' => round((float) ($p->allowances ?? 0), 2),
            'overtimePay' => round((float) ($p->overtime_pay ?? 0), 2),
            'bonus' => round((float) ($p->bonus ?? 0), 2),
            'deduction' => round((float) ($p->deductions ?? 0), 2),
            'advanceAdjustment' => round((float) ($p->advance_adjustment ?? 0), 2),
            'netPayable' => round((float) $p->net_salary, 2),
            'status' => $p->status ?: 'Pending',
            'approvedBy' => $p->approved_by,
            'approvedAt' => $p->approved_at?->toIso8601String(),
            'paidAt' => $p->paid_at?->toIso8601String(),
            'paidBy' => $p->paid_by,
            'paymentMethod' => $p->payment_method ?: 'bKash',
            'accountNumber' => $p->account_number,
            'accountId' => $p->account_id,
            'referenceNo' => $p->reference_no ?: $p->payroll_code,
            'notes' => $p->notes,
        ];
    }

    public static function vacancyToFrontend(HrJobVacancy $v): array
    {
        return [
            'id' => $v->frontend_id ?: ('vac-' . $v->id),
            'title' => $v->title,
            'department' => $v->department,
            'targetRole' => $v->target_role,
            'openings' => (int) $v->openings,
            'employmentType' => $v->employment_type ?: 'Full-Time',
            'location' => $v->location ?: '',
            'salaryRange' => $v->salary_range ?: '',
            'description' => $v->description,
            'postedDate' => $v->posted_date ?: $v->created_at?->toDateString(),
            'closingDate' => $v->closing_date,
            'status' => $v->status ?: 'Open',
            'createdAt' => $v->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $v->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function candidateToFrontend(HrCandidate $c): array
    {
        return [
            'id' => $c->frontend_id ?: ('cand-' . $c->id),
            'vacancyId' => $c->vacancy_id ?: '',
            'vacancyTitle' => $c->vacancy_title ?: '',
            'name' => $c->name,
            'phone' => $c->phone ?: '',
            'email' => $c->email ?: '',
            'experienceYears' => (float) $c->experience_years,
            'expectedSalary' => $c->expected_salary !== null ? (float) $c->expected_salary : null,
            'cvFileName' => $c->cv_file_name,
            'cvDataUrl' => $c->cv_data_url,
            'cvNote' => $c->cv_note,
            'interviewDate' => $c->interview_date,
            'interviewTime' => $c->interview_time,
            'interviewMode' => $c->interview_mode,
            'interviewNote' => $c->interview_note,
            'stage' => $c->stage ?: 'Applied',
            'rejectionReason' => $c->rejection_reason,
            'hiredStaffId' => $c->hired_staff_id,
            'appliedDate' => $c->applied_date ?: $c->created_at?->toDateString(),
            'updatedAt' => $c->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function onboardingToFrontend(HrOnboarding $o): array
    {
        return [
            'id' => $o->frontend_id ?: ('onb-' . $o->id),
            'staffId' => (int) ($o->staff_id ?? 0),
            'staffName' => $o->staff_name,
            'department' => $o->department ?: 'Operations',
            'assignedRole' => $o->assigned_role ?: 'Staff',
            'joiningDate' => $o->joining_date ?: now()->toDateString(),
            'mentorName' => $o->mentor_name,
            'accountSetupCompleted' => (bool) $o->account_setup_completed,
            'documentsVerified' => (bool) $o->documents_verified,
            'trainingCompleted' => (bool) $o->training_completed,
            'checklist' => is_array($o->checklist) ? $o->checklist : [],
            'status' => $o->status ?: 'Pending',
            'notes' => $o->notes,
            'updatedAt' => $o->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function trainingToFrontend(HrTraining $t): array
    {
        return [
            'id' => $t->frontend_id ?: ('trn-' . $t->id),
            'title' => $t->title,
            'description' => $t->description,
            'category' => $t->category ?: 'Sales & Service',
            'trainer' => $t->trainer ?: '',
            'scheduleDate' => $t->schedule_date ?: now()->toDateString(),
            'scheduleTime' => $t->schedule_time,
            'duration' => $t->duration,
            'cost' => round((float) $t->cost, 2),
            'mode' => $t->mode ?: 'In-Person',
            'materialsNote' => $t->materials_note,
            'materialUrl' => $t->material_url,
            'enrollments' => is_array($t->enrollments) ? $t->enrollments : [],
            'status' => $t->status ?: 'Upcoming',
            'createdAt' => $t->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $t->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function documentToFrontend(HrEmployeeDocument $d): array
    {
        return [
            'id' => $d->frontend_id ?: ('doc-' . $d->id),
            'staffId' => (int) ($d->staff_id ?? 0),
            'staffName' => $d->staff_name,
            'category' => $d->category ?: 'Other',
            'title' => $d->title,
            'description' => $d->description,
            'issueDate' => $d->issue_date,
            'fileName' => $d->file_name,
            'fileDataUrl' => $d->file_data_url,
            'fileSizeLabel' => $d->file_size_label,
            'expiryDate' => $d->expiry_date,
            'visibility' => $d->visibility ?: 'Employee Visible',
            'emergencyContactName' => $d->emergency_contact_name,
            'emergencyContactPhone' => $d->emergency_contact_phone,
            'emergencyRelation' => $d->emergency_relation,
            'notes' => $d->notes,
            'uploadedBy' => $d->uploaded_by ?: 'Admin',
            'uploadedAt' => $d->uploaded_at ?: ($d->created_at?->toIso8601String() ?? now()->toIso8601String()),
        ];
    }

    public static function profileRequestToFrontend(HrProfileRequest $r): array
    {
        return [
            'id' => $r->frontend_id ?: ('preq-' . $r->id),
            'staffId' => (int) ($r->staff_id ?? 0),
            'staffName' => $r->staff_name,
            'field' => $r->field ?: 'other',
            'currentValue' => $r->current_value ?: '',
            'requestedValue' => $r->requested_value,
            'reason' => $r->reason,
            'status' => $r->status ?: 'Pending',
            'reviewedBy' => $r->reviewed_by,
            'reviewedAt' => $r->reviewed_at,
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function noticeToFrontend(HrNotice $n): array
    {
        return [
            'id' => $n->frontend_id ?: ('ntc-' . $n->id),
            'title' => $n->title,
            'message' => $n->message,
            'priority' => $n->priority ?: 'Normal',
            'audience' => $n->audience ?: 'All Staff',
            'publishedBy' => $n->published_by ?: 'Admin',
            'publishedAt' => $n->published_at ?: ($n->created_at?->toIso8601String() ?? now()->toIso8601String()),
        ];
    }

    public static function holidayToFrontend(HrHoliday $h): array
    {
        return [
            'id' => $h->frontend_id ?: ('hol-' . $h->id),
            'title' => $h->title,
            'date' => $h->date,
            'type' => $h->type ?: 'Public Holiday',
            'notes' => $h->notes,
        ];
    }

    public static function offboardingToFrontend(HrOffboarding $o): array
    {
        return [
            'id' => $o->frontend_id ?: ('off-' . $o->id),
            'staffId' => (int) ($o->staff_id ?? 0),
            'staffName' => $o->staff_name,
            'staffRole' => $o->staff_role ?: 'Staff',
            'department' => $o->department,
            'responsibleHr' => $o->responsible_hr,
            'exitType' => $o->exit_type ?: 'Resignation',
            'noticeDate' => $o->notice_date ?: now()->toDateString(),
            'exitDate' => $o->exit_date ?: now()->toDateString(),
            'reason' => $o->reason ?: '',
            'exitInterviewDate' => $o->exit_interview_date,
            'exitInterviewNotes' => $o->exit_interview_notes,
            'pendingSalary' => round((float) $o->pending_salary, 2),
            'outstandingDues' => round((float) $o->outstanding_dues, 2),
            'advanceSettlement' => round((float) $o->advance_settlement, 2),
            'companyItems' => is_array($o->company_items) ? $o->company_items : [],
            'clearanceChecklist' => is_array($o->clearance_checklist) ? $o->clearance_checklist : [],
            'accountAccessDisabled' => (bool) $o->account_access_disabled,
            'exitDocumentsIssued' => is_array($o->exit_documents_issued) ? $o->exit_documents_issued : [],
            'status' => $o->status ?: 'Initiated',
            'updatedAt' => $o->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function customRoleToFrontend(HrCustomRole $r): array
    {
        return [
            'id' => $r->frontend_id ?: ('crole-' . $r->id),
            'name' => $r->role_name,
            'description' => $r->description ?: '',
            'baseRole' => $r->base_role ?: 'Staff',
            'allowedModules' => is_array($r->allowed_modules) ? $r->allowed_modules : [],
            'allowedActions' => is_array($r->allowed_actions) ? $r->allowed_actions : [],
            'granularPermissions' => is_array($r->granted_permissions) ? $r->granted_permissions : [],
            'createdBy' => $r->created_by ?: 'Founder',
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $r->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function performanceReviewToFrontend(HrPerformanceReview $r): array
    {
        return [
            'id' => $r->frontend_id ?: ('perf-' . $r->id),
            'staffId' => (int) ($r->staff_id ?? 0),
            'employeeId' => $r->employee_id,
            'staffName' => $r->staff_name,
            'department' => $r->department,
            'role' => $r->role ?: 'Staff',
            'businessCategory' => $r->business_category ?: 'All',
            'periodType' => $r->period_type ?: 'Monthly',
            'periodLabel' => $r->period_label,
            'reviewerName' => $r->reviewer_name,
            'goalsScore' => (int) $r->goals_score,
            'kpiScore' => (int) $r->kpi_score,
            'attendanceScore' => (int) $r->attendance_score,
            'overallScore' => (int) $r->overall_score,
            'ratingLabel' => $r->rating_label ?: 'Good',
            'goalsSummary' => $r->goals_summary ?: '',
            'managerFeedback' => $r->manager_feedback ?: '',
            'employeeFeedback' => $r->employee_feedback,
            'achievements' => $r->achievements,
            'improvementPlan' => $r->improvement_plan,
            'status' => $r->status ?: 'Draft',
            'approvedBy' => $r->approved_by,
            'approvedAt' => $r->approved_at,
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $r->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function activityLogToFrontend(HrActivityLog $l): array
    {
        return [
            'id' => $l->frontend_id ?: ('HRLOG-' . $l->id),
            'timestamp' => ($l->occurred_at ?? $l->created_at)?->toIso8601String() ?? now()->toIso8601String(),
            'actorName' => $l->actor_name,
            'actorRole' => $l->actor_role ?: 'Admin',
            'targetStaffId' => $l->staff_member_id,
            'targetStaffName' => $l->target_staff_name ?: $l->target,
            'actionType' => $l->action_type ?: $l->action,
            'details' => $l->details_text ?: (is_array($l->details) ? ($l->details['message'] ?? json_encode($l->details)) : ''),
            'reason' => $l->reason,
        ];
    }

    public static function taskToFrontend(OperationTask $t): array
    {
        return [
            'id' => $t->frontend_id ?: ('TSK-' . $t->id),
            'title' => $t->title,
            'assignedTo' => $t->assigned_to ?: ($t->assignee?->name ?? 'Operations Desk'),
            'priority' => in_array($t->priority, ['High', 'Medium', 'Low'], true) ? $t->priority : 'Medium',
            'deadline' => $t->deadline ?: ($t->due_date?->toDateString() ?? now()->toDateString()),
            'status' => in_array($t->status, ['Todo', 'In Progress', 'Completed'], true) ? $t->status : 'Todo',
            'division' => $t->division ?: 'All',
        ];
    }

    public static function fullBootstrapPayload(): array
    {
        return [
            'staff' => StaffMember::orderBy('id')->get()->map(fn (StaffMember $m) => self::staffToFrontend($m))->values(),
            'attendanceRecords' => StaffAttendance::with('staffMember')->latest('work_date')->take(500)->get()->map(fn (StaffAttendance $a) => self::attendanceToFrontend($a))->values(),
            'leaveRequests' => StaffLeave::with('staffMember')->latest()->take(300)->get()->map(fn (StaffLeave $l) => self::leaveToFrontend($l))->values(),
            'payrollRecords' => StaffPayroll::with('staffMember')->latest()->take(400)->get()->map(fn (StaffPayroll $p) => self::payrollToFrontend($p))->values(),
            'hrVacancies' => HrJobVacancy::latest()->get()->map(fn (HrJobVacancy $v) => self::vacancyToFrontend($v))->values(),
            'hrCandidates' => HrCandidate::latest()->get()->map(fn (HrCandidate $c) => self::candidateToFrontend($c))->values(),
            'hrOnboardings' => HrOnboarding::latest()->get()->map(fn (HrOnboarding $o) => self::onboardingToFrontend($o))->values(),
            'hrTrainings' => HrTraining::latest()->get()->map(fn (HrTraining $t) => self::trainingToFrontend($t))->values(),
            'hrEmployeeDocuments' => HrEmployeeDocument::latest()->take(400)->get()->map(fn (HrEmployeeDocument $d) => self::documentToFrontend($d))->values(),
            'hrProfileRequests' => HrProfileRequest::latest()->get()->map(fn (HrProfileRequest $r) => self::profileRequestToFrontend($r))->values(),
            'hrNotices' => HrNotice::latest()->get()->map(fn (HrNotice $n) => self::noticeToFrontend($n))->values(),
            'hrHolidays' => HrHoliday::orderBy('date')->get()->map(fn (HrHoliday $h) => self::holidayToFrontend($h))->values(),
            'hrOffboardings' => HrOffboarding::latest()->get()->map(fn (HrOffboarding $o) => self::offboardingToFrontend($o))->values(),
            'hrCustomRoles' => HrCustomRole::orderBy('id')->get()->map(fn (HrCustomRole $r) => self::customRoleToFrontend($r))->values(),
            'hrPerformanceReviews' => HrPerformanceReview::latest()->take(300)->get()->map(fn (HrPerformanceReview $r) => self::performanceReviewToFrontend($r))->values(),
            'hrActivityLogs' => HrActivityLog::latest('occurred_at')->take(500)->get()->map(fn (HrActivityLog $l) => self::activityLogToFrontend($l))->values(),
            'operationalTasks' => OperationTask::with('assignee')->latest()->take(300)->get()->map(fn (OperationTask $t) => self::taskToFrontend($t))->values(),
        ];
    }
}
