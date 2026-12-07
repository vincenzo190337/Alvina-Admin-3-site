<?php

namespace App\Services;

use App\Models\BankMfsAccount;
use App\Models\FinancialTransaction;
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
use App\Models\SecuritySession;
use App\Models\StaffAttendance;
use App\Models\StaffLeave;
use App\Models\StaffMember;
use App\Models\StaffPayroll;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class HrStaffService
{
    public function __construct(
        private readonly AuditLogService $audit
    ) {
    }

    public function applyPatchCollection(array $collections, ?User $actorUser = null, string $actorName = 'Admin'): void
    {
        if (isset($collections['staff']) && is_array($collections['staff'])) {
            $this->syncStaffBatch($collections['staff'], $actorUser);
        }
        if (isset($collections['attendanceRecords']) && is_array($collections['attendanceRecords'])) {
            $this->syncAttendance($collections['attendanceRecords']);
        }
        if (isset($collections['leaveRequests']) && is_array($collections['leaveRequests'])) {
            $this->syncLeaves($collections['leaveRequests']);
        }
        if (isset($collections['payrollRecords']) && is_array($collections['payrollRecords'])) {
            $this->syncPayroll($collections['payrollRecords'], $actorName);
        }
        if (isset($collections['hrVacancies']) && is_array($collections['hrVacancies'])) {
            $this->syncVacancies($collections['hrVacancies']);
        }
        if (isset($collections['hrCandidates']) && is_array($collections['hrCandidates'])) {
            $this->syncCandidates($collections['hrCandidates']);
        }
        if (isset($collections['hrOnboardings']) && is_array($collections['hrOnboardings'])) {
            $this->syncOnboardings($collections['hrOnboardings']);
        }
        if (isset($collections['hrTrainings']) && is_array($collections['hrTrainings'])) {
            $this->syncTrainings($collections['hrTrainings']);
        }
        if (isset($collections['hrEmployeeDocuments']) && is_array($collections['hrEmployeeDocuments'])) {
            $this->syncEmployeeDocuments($collections['hrEmployeeDocuments']);
        }
        if (isset($collections['hrProfileRequests']) && is_array($collections['hrProfileRequests'])) {
            $this->syncProfileRequests($collections['hrProfileRequests']);
        }
        if (isset($collections['hrNotices']) && is_array($collections['hrNotices'])) {
            $this->syncNotices($collections['hrNotices']);
        }
        if (isset($collections['hrHolidays']) && is_array($collections['hrHolidays'])) {
            $this->syncHolidays($collections['hrHolidays']);
        }
        if (isset($collections['hrOffboardings']) && is_array($collections['hrOffboardings'])) {
            $this->syncOffboardings($collections['hrOffboardings']);
        }
        if (isset($collections['hrCustomRoles']) && is_array($collections['hrCustomRoles'])) {
            $this->syncCustomRoles($collections['hrCustomRoles'], $actorName);
        }
        if (isset($collections['hrPerformanceReviews']) && is_array($collections['hrPerformanceReviews'])) {
            $this->syncPerformanceReviews($collections['hrPerformanceReviews']);
        }
        if (isset($collections['hrActivityLogs']) && is_array($collections['hrActivityLogs'])) {
            $this->syncActivityLogs($collections['hrActivityLogs']);
        }
        if (isset($collections['operationalTasks']) && is_array($collections['operationalTasks'])) {
            $this->syncOperationalTasks($collections['operationalTasks']);
        }
    }

    public function syncStaffBatch(array $items, ?User $actorUser = null): array
    {
        return DB::transaction(function () use ($items, $actorUser): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $member = $this->upsertStaffMember($item, $actorUser, false);
                $keptIds[] = $member->id;
            }
            if (count($items) > 0) {
                $toDelete = StaffMember::whereNotIn('id', $keptIds)
                    ->whereNotIn('role', ['Founder', 'Super Admin'])
                    ->get();
                foreach ($toDelete as $removed) {
                    $this->revokeLinkedUserSessions($removed->email, true);
                    $removed->delete();
                }
            }

            return StaffMember::orderBy('id')->get()->map(fn (StaffMember $m) => HrStaffSerializer::staffToFrontend($m))->values()->all();
        });
    }

    public function upsertStaffMember(array $data, ?User $actorUser = null, bool $throwOnProtected = true): StaffMember
    {
        $actorRole = $actorUser?->role ?? 'Admin';
        $isActorExec = in_array($actorRole, ['Founder', 'Super Admin'], true);

        $email = strtolower(trim((string) ($data['email'] ?? '')));
        if ($email === '') {
            throw new RuntimeException('Staff email is required.');
        }

        $member = null;
        if (! empty($data['id']) && is_numeric($data['id'])) {
            $member = StaffMember::find((int) $data['id']);
        }
        if (! $member) {
            $member = StaffMember::where('email', $email)->first();
        }
        if (! $member && ! empty($data['employeeId'])) {
            $member = StaffMember::where('employee_id', trim((string) $data['employeeId']))->first();
        }

        $targetRole = (string) ($data['role'] ?? $member?->role ?? 'Staff');
        $existingProtected = $member && in_array($member->role, ['Founder', 'Super Admin'], true);
        $targetProtected = in_array($targetRole, ['Founder', 'Super Admin'], true);

        if (($existingProtected || $targetProtected) && ! $isActorExec) {
            if ($throwOnProtected) {
                throw new RuntimeException('Only Founder or Super Admin can create or modify executive accounts.');
            }
            if ($member) {
                return $member;
            }
            $targetRole = 'Admin';
        }

        $status = ($data['status'] ?? 'Active') === 'Inactive' ? 'Inactive' : 'Active';
        if ($existingProtected) {
            $status = 'Active';
            $targetRole = $member->role;
        }

        $password = trim((string) ($data['password'] ?? ''));
        if (! $member && $password === '') {
            $password = Str::random(16);
        }

        $empId = trim((string) ($data['employeeId'] ?? $member?->employee_id ?? ''));
        if ($empId === '') {
            $empId = 'EMP-' . str_pad((string) ((StaffMember::max('id') ?? 100) + 1), 3, '0', STR_PAD_LEFT);
        }
        if (! $member && StaffMember::where('employee_id', $empId)->exists()) {
            $empId .= '-' . strtoupper(Str::random(3));
        }

        $model = $member ?? new StaffMember();
        $attrs = [
            'employee_id' => $empId,
            'name' => trim((string) ($data['name'] ?? $model->name ?? 'Staff Member')),
            'email' => $email,
            'phone' => $data['phone'] ?? $model->phone,
            'role' => $targetRole,
            'custom_role_name' => $data['customRoleName'] ?? $model->custom_role_name,
            'department' => $data['department'] ?? $model->department ?? 'Operations',
            'designation' => $data['designation'] ?? $model->designation ?? $targetRole,
            'employment_type' => $data['employmentType'] ?? $model->employment_type ?? 'Full Time',
            'joining_date' => ! empty($data['joiningDate']) ? $data['joiningDate'] : $model->joining_date,
            'reporting_manager' => $data['reportingManager'] ?? $model->reporting_manager,
            'work_location' => $data['workLocation'] ?? $model->work_location,
            'business_category' => $data['businessCategory'] ?? $model->business_category ?? 'All',
            'branch_id' => $data['branchId'] ?? $model->branch_id,
            'date_of_birth' => $data['dateOfBirth'] ?? $model->date_of_birth,
            'gender' => $data['gender'] ?? $model->gender,
            'nid_number' => $data['nidNumber'] ?? $model->nid_number,
            'present_address' => $data['presentAddress'] ?? $model->present_address,
            'permanent_address' => $data['permanentAddress'] ?? $model->permanent_address,
            'emergency_contact_name' => $data['emergencyContactName'] ?? $model->emergency_contact_name,
            'emergency_contact_phone' => $data['emergencyContactPhone'] ?? $model->emergency_contact_phone,
            'emergency_relation' => $data['emergencyRelation'] ?? $model->emergency_relation,
            'profile_photo' => $data['profilePhoto'] ?? $model->profile_photo,
            'internal_notes' => $data['internalNotes'] ?? $model->internal_notes,
            'granted_permissions' => is_array($data['grantedPermissions'] ?? null) ? $data['grantedPermissions'] : ($model->granted_permissions ?? []),
            'permissions_matrix' => is_array($data['permissions'] ?? null) ? $data['permissions'] : ($model->permissions_matrix ?? []),
            'status' => $status,
            'is_active_status' => $status === 'Active',
            'deactivation_reason' => $data['deactivationReason'] ?? $model->deactivation_reason,
            'deactivated_by' => $data['deactivatedBy'] ?? $model->deactivated_by,
            'deactivated_at' => ! empty($data['deactivatedAt']) ? Carbon::parse($data['deactivatedAt']) : $model->deactivated_at,
            'activated_by' => $data['activatedBy'] ?? $model->activated_by,
            'activated_at' => ! empty($data['activatedAt']) ? Carbon::parse($data['activatedAt']) : $model->activated_at,
            'salary_amount' => max(0, (float) ($data['salaryAmount'] ?? $model->salary_amount ?? 0)),
            'allowances' => max(0, (float) ($data['allowances'] ?? $model->allowances ?? 0)),
            'payment_method' => $data['paymentMethod'] ?? $model->payment_method ?? 'bKash',
            'payment_account_number' => $data['paymentAccountNumber'] ?? $model->payment_account_number,
            'shift_name' => $data['shiftName'] ?? $model->shift_name,
            'shift_start_time' => $data['shiftStartTime'] ?? $model->shift_start_time,
            'shift_end_time' => $data['shiftEndTime'] ?? $model->shift_end_time,
            'invitation_status' => $data['invitationStatus'] ?? $model->invitation_status ?? 'Not Sent',
            'invited_at' => ! empty($data['invitedAt']) ? Carbon::parse($data['invitedAt']) : $model->invited_at,
            'is_draft' => (bool) ($data['isDraft'] ?? $model->is_draft ?? false),
            'allowed_page_ids' => is_array($data['allowedPageIds'] ?? null) ? $data['allowedPageIds'] : ($model->allowed_page_ids ?? []),
            'is_verified' => $data['isVerified'] ?? $model->is_verified ?? true,
            'verification_code' => $data['verificationCode'] ?? $model->verification_code,
            'documents' => is_array($data['documents'] ?? null) ? $data['documents'] : ($model->documents ?? []),
        ];

        if ($password !== '') {
            $attrs['password_hash'] = Hash::make($password);
        }

        $model->fill($attrs);
        $model->save();

        // Sync corresponding login User record
        $user = User::where('email', $email)->first();
        if (! $user && $password !== '') {
            User::create([
                'name' => $model->name,
                'email' => $email,
                'phone' => $model->phone,
                'role' => $targetRole,
                'granted_permissions' => $model->granted_permissions ?? [],
                'is_active' => $status === 'Active',
                'password' => $password,
            ]);
        } elseif ($user) {
            $userUpdates = [
                'name' => $model->name,
                'phone' => $model->phone,
                'role' => $targetRole,
                'granted_permissions' => $model->granted_permissions ?? [],
                'is_active' => $status === 'Active',
            ];
            if ($password !== '' && $member && $password !== '') {
                // Only update password if explicitly sent on a non-empty edit
                $userUpdates['password'] = $password;
            }
            $user->update($userUpdates);
            if ($status !== 'Active') {
                $this->revokeLinkedUserSessions($email, false);
            }
        }

        return $model;
    }

    public function deleteStaffMember(int $id, ?User $actorUser = null): void
    {
        DB::transaction(function () use ($id, $actorUser): void {
            $member = StaffMember::findOrFail($id);
            if (in_array($member->role, ['Founder', 'Super Admin'], true)) {
                throw new RuntimeException('Founder and Super Admin accounts cannot be deleted.');
            }
            $this->revokeLinkedUserSessions($member->email, true);
            HrActivityLog::create([
                'frontend_id' => 'HRLOG-' . Str::random(8),
                'staff_member_id' => $member->id,
                'actor_name' => $actorUser?->name ?? 'Admin',
                'actor_role' => $actorUser?->role ?? 'Admin',
                'action' => 'Staff Deleted',
                'action_type' => 'Staff Deactivated',
                'target' => $member->name,
                'target_staff_name' => $member->name,
                'details_text' => "Removed staff record {$member->name} ({$member->employee_id})",
                'occurred_at' => now(),
            ]);
            $member->delete();
        });
    }

    public function updateStatus(array $staffIds, string $targetStatus, string $reason, ?User $actorUser = null): array
    {
        return DB::transaction(function () use ($staffIds, $targetStatus, $reason, $actorUser): array {
            $actorName = $actorUser?->name ?? 'Admin';
            $actorRole = $actorUser?->role ?? 'Admin';
            $isActivating = $targetStatus === 'Active';

            $members = StaffMember::whereIn('id', array_map('intval', $staffIds))->get();
            foreach ($members as $member) {
                if (! $isActivating && in_array($member->role, ['Founder', 'Super Admin'], true)) {
                    throw new RuntimeException('Founder and Super Admin accounts cannot be deactivated.');
                }

                $updates = [
                    'status' => $targetStatus,
                    'is_active_status' => $isActivating,
                ];
                if ($isActivating) {
                    $updates['activated_by'] = $actorName;
                    $updates['activated_at'] = now();
                    $updates['last_active_at'] = now();
                    $updates['deactivation_reason'] = null;
                } else {
                    $updates['deactivated_by'] = $actorName;
                    $updates['deactivated_at'] = now();
                    $updates['last_inactive_at'] = now();
                    $updates['deactivation_reason'] = $reason ?: 'Administrative action';
                }
                $member->update($updates);

                $user = User::where('email', $member->email)->first();
                if ($user) {
                    $user->update(['is_active' => $isActivating]);
                    if (! $isActivating) {
                        $this->revokeLinkedUserSessions($member->email, false);
                    }
                }

                HrActivityLog::create([
                    'frontend_id' => 'HRLOG-' . Str::random(8),
                    'staff_member_id' => $member->id,
                    'actor_name' => $actorName,
                    'actor_role' => $actorRole,
                    'action' => $isActivating ? 'Staff Reactivated' : 'Staff Deactivated',
                    'action_type' => $isActivating ? 'Staff Reactivated' : 'Staff Deactivated',
                    'target' => $member->name,
                    'target_staff_name' => $member->name,
                    'details_text' => "{$member->name} marked {$targetStatus}" . ($reason !== '' ? " ({$reason})" : ''),
                    'reason' => $reason ?: null,
                    'occurred_at' => now(),
                ]);
            }

            return [
                'staff' => StaffMember::orderBy('id')->get()->map(fn (StaffMember $m) => HrStaffSerializer::staffToFrontend($m))->values()->all(),
                'hrActivityLogs' => HrActivityLog::latest('occurred_at')->take(500)->get()->map(fn (HrActivityLog $l) => HrStaffSerializer::activityLogToFrontend($l))->values()->all(),
            ];
        });
    }

    public function resetPassword(int $staffId, string $newPassword, ?User $actorUser = null): array
    {
        return DB::transaction(function () use ($staffId, $newPassword, $actorUser): array {
            $member = StaffMember::findOrFail($staffId);
            $actorRole = $actorUser?->role ?? 'Admin';
            if (in_array($member->role, ['Founder', 'Super Admin'], true) && ! in_array($actorRole, ['Founder', 'Super Admin'], true)) {
                throw new RuntimeException('Only Founder or Super Admin can reset executive credentials.');
            }

            $member->update(['password_hash' => Hash::make($newPassword)]);
            $user = User::where('email', $member->email)->first();
            if ($user) {
                $user->update(['password' => $newPassword]);
                $this->revokeLinkedUserSessions($member->email, false);
            }

            HrActivityLog::create([
                'frontend_id' => 'HRLOG-' . Str::random(8),
                'staff_member_id' => $member->id,
                'actor_name' => $actorUser?->name ?? 'Admin',
                'actor_role' => $actorRole,
                'action' => 'Password Reset',
                'action_type' => 'Password Reset',
                'target' => $member->name,
                'target_staff_name' => $member->name,
                'details_text' => "Password reset performed for {$member->name}",
                'occurred_at' => now(),
            ]);

            return HrActivityLog::latest('occurred_at')->take(500)->get()->map(fn (HrActivityLog $l) => HrStaffSerializer::activityLogToFrontend($l))->values()->all();
        });
    }

    public function syncAttendance(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $staffMember = $this->resolveStaffMember($item['staffId'] ?? null, $item['employeeId'] ?? null, $item['staffName'] ?? null);
                if (! $staffMember) {
                    continue;
                }
                $workDate = (string) ($item['date'] ?? now()->toDateString());
                $fid = (string) ($item['id'] ?? ('att-' . $staffMember->id . '-' . $workDate));

                $model = StaffAttendance::where('frontend_id', $fid)->first()
                    ?? StaffAttendance::where('staff_member_id', $staffMember->id)->whereDate('work_date', $workDate)->first()
                    ?? new StaffAttendance();

                $model->fill([
                    'frontend_id' => $fid,
                    'staff_member_id' => $staffMember->id,
                    'employee_id' => $item['employeeId'] ?? $staffMember->employee_id,
                    'staff_name' => $item['staffName'] ?? $staffMember->name,
                    'staff_position' => $item['staffPosition'] ?? $staffMember->designation,
                    'department' => $item['department'] ?? $staffMember->department,
                    'role' => $item['role'] ?? $staffMember->role,
                    'work_date' => $workDate,
                    'time_in' => $item['timeIn'] ?? null,
                    'time_out' => $item['timeOut'] ?? null,
                    'total_minutes' => isset($item['totalMinutes']) ? (int) $item['totalMinutes'] : null,
                    'total_duration_label' => $item['totalDurationLabel'] ?? null,
                    'late_minutes' => isset($item['lateMinutes']) ? (int) $item['lateMinutes'] : null,
                    'shift_name' => $item['shiftName'] ?? null,
                    'status' => (string) ($item['status'] ?? 'Present'),
                    'notes' => $item['note'] ?? null,
                    'correction_note' => $item['correctionNote'] ?? null,
                    'approved_by' => $item['approvedBy'] ?? null,
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                StaffAttendance::whereNotIn('id', $keptIds)->delete();
            }

            return StaffAttendance::with('staffMember')->latest('work_date')->take(500)->get()->map(fn (StaffAttendance $a) => HrStaffSerializer::attendanceToFrontend($a))->values()->all();
        });
    }

    public function syncLeaves(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $staffMember = $this->resolveStaffMember($item['staffId'] ?? null, null, $item['staffName'] ?? null);
                if (! $staffMember) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('lv-' . Str::random(8)));
                $model = StaffLeave::where('frontend_id', $fid)->first() ?? new StaffLeave();
                $model->fill([
                    'frontend_id' => $fid,
                    'staff_member_id' => $staffMember->id,
                    'staff_name' => $item['staffName'] ?? $staffMember->name,
                    'staff_position' => $item['staffPosition'] ?? $staffMember->designation,
                    'department' => $item['department'] ?? $staffMember->department,
                    'role' => $item['role'] ?? $staffMember->role,
                    'leave_type' => (string) ($item['leaveType'] ?? 'Casual Leave'),
                    'start_date' => (string) ($item['startDate'] ?? now()->toDateString()),
                    'end_date' => (string) ($item['endDate'] ?? now()->toDateString()),
                    'rejoining_date' => $item['rejoiningDate'] ?? null,
                    'days_count' => max(1, (int) ($item['days'] ?? 1)),
                    'reason' => $item['reason'] ?? '',
                    'attachment_name' => $item['attachmentName'] ?? null,
                    'attachment_data_url' => $item['attachmentDataUrl'] ?? null,
                    'status' => (string) ($item['status'] ?? 'Pending'),
                    'reviewed_by' => $item['approvedBy'] ?? null,
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                StaffLeave::whereNotIn('id', $keptIds)->delete();
            }

            return StaffLeave::with('staffMember')->latest()->take(300)->get()->map(fn (StaffLeave $l) => HrStaffSerializer::leaveToFrontend($l))->values()->all();
        });
    }

    public function syncPayroll(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $staffMember = $this->resolveStaffMember($item['staffId'] ?? null, $item['employeeId'] ?? null, $item['staffName'] ?? null);
                if (! $staffMember) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('pay-' . Str::random(8)));
                $model = StaffPayroll::where('frontend_id', $fid)->first() ?? new StaffPayroll();
                $code = (string) ($item['referenceNo'] ?? $model->payroll_code ?? ('PAY-' . strtoupper(Str::random(7))));
                if (! $model->exists && StaffPayroll::where('payroll_code', $code)->exists()) {
                    $code .= '-' . strtoupper(Str::random(3));
                }

                $status = (string) ($item['status'] ?? 'Pending');
                $wasPosted = (bool) $model->financial_posted;

                $base = (float) ($item['baseSalary'] ?? 0);
                $allow = (float) ($item['allowances'] ?? 0);
                $ot = (float) ($item['overtimePay'] ?? 0);
                $bonus = (float) ($item['bonus'] ?? 0);
                $ded = (float) ($item['deduction'] ?? 0);
                $adv = (float) ($item['advanceAdjustment'] ?? 0);
                $net = isset($item['netPayable']) ? (float) $item['netPayable'] : max(0.0, $base + $allow + $ot + $bonus - $ded - $adv);

                $model->fill([
                    'frontend_id' => $fid,
                    'payroll_code' => $code,
                    'staff_member_id' => $staffMember->id,
                    'employee_id' => $item['employeeId'] ?? $staffMember->employee_id,
                    'staff_name' => $item['staffName'] ?? $staffMember->name,
                    'department' => $item['department'] ?? $staffMember->department,
                    'role' => $item['role'] ?? $staffMember->role,
                    'period_month' => (string) ($item['month'] ?? now()->format('Y-m')),
                    'basic_salary' => $base,
                    'allowances' => $allow,
                    'overtime_pay' => $ot,
                    'bonus' => $bonus,
                    'deductions' => $ded,
                    'advance_adjustment' => $adv,
                    'net_salary' => $net,
                    'payment_method' => (string) ($item['paymentMethod'] ?? 'bKash'),
                    'account_number' => $item['accountNumber'] ?? null,
                    'account_id' => $item['accountId'] ?? null,
                    'reference_no' => $code,
                    'status' => $status,
                    'approved_by' => $item['approvedBy'] ?? null,
                    'approved_at' => ! empty($item['approvedAt']) ? Carbon::parse($item['approvedAt']) : null,
                    'paid_at' => $status === 'Paid' ? (! empty($item['paidAt']) ? Carbon::parse($item['paidAt']) : now()) : null,
                    'paid_by' => $status === 'Paid' ? ($item['paidBy'] ?? $actor) : null,
                    'notes' => $item['notes'] ?? null,
                ]);
                $model->save();

                if ($status === 'Paid' && ! $wasPosted && $net > 0) {
                    $this->postPayrollExpense($model, $net, $actor);
                }

                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                StaffPayroll::whereNotIn('id', $keptIds)->delete();
            }

            return StaffPayroll::with('staffMember')->latest()->take(400)->get()->map(fn (StaffPayroll $p) => HrStaffSerializer::payrollToFrontend($p))->values()->all();
        });
    }

    public function syncOperationalTasks(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('TSK-' . Str::random(6)));
                $model = OperationTask::where('frontend_id', $fid)
                    ->when(is_numeric($fid), fn ($q) => $q->orWhere('id', (int) $fid))
                    ->first() ?? new OperationTask();

                $model->fill([
                    'frontend_id' => $fid,
                    'title' => trim((string) ($item['title'] ?? 'Operational Task')),
                    'division' => (string) ($item['division'] ?? 'All'),
                    'assigned_to' => (string) ($item['assignedTo'] ?? 'Operations Desk'),
                    'priority' => (string) ($item['priority'] ?? 'Medium'),
                    'deadline' => (string) ($item['deadline'] ?? now()->toDateString()),
                    'due_date' => ! empty($item['deadline']) ? $item['deadline'] : now()->toDateString(),
                    'status' => (string) ($item['status'] ?? 'Todo'),
                    'notes' => $item['description'] ?? null,
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                OperationTask::whereNotIn('id', $keptIds)->delete();
            }

            return OperationTask::with('assignee')->latest()->take(300)->get()->map(fn (OperationTask $t) => HrStaffSerializer::taskToFrontend($t))->values()->all();
        });
    }

    public function upsertSingleTask(array $item): OperationTask
    {
        $fid = (string) ($item['id'] ?? ('TSK-' . Str::random(6)));
        $model = OperationTask::where('frontend_id', $fid)
            ->when(is_numeric($fid), fn ($q) => $q->orWhere('id', (int) $fid))
            ->first() ?? new OperationTask();

        $model->fill([
            'frontend_id' => $fid,
            'title' => trim((string) ($item['title'] ?? 'Operational Task')),
            'division' => (string) ($item['division'] ?? 'All'),
            'assigned_to' => (string) ($item['assignedTo'] ?? 'Operations Desk'),
            'priority' => (string) ($item['priority'] ?? 'Medium'),
            'deadline' => (string) ($item['deadline'] ?? now()->toDateString()),
            'due_date' => ! empty($item['deadline']) ? $item['deadline'] : now()->toDateString(),
            'status' => (string) ($item['status'] ?? 'Todo'),
            'notes' => $item['description'] ?? null,
        ]);
        $model->save();

        return $model;
    }

    public function syncVacancies(array $items): array
    {
        return $this->syncGenericCollection($items, HrJobVacancy::class, 'vac', function ($m, $item): void {
            $m->fill([
                'title' => (string) ($item['title'] ?? 'Open Role'),
                'department' => (string) ($item['department'] ?? 'Operations'),
                'target_role' => (string) ($item['targetRole'] ?? 'Staff'),
                'openings' => max(1, (int) ($item['openings'] ?? 1)),
                'employment_type' => (string) ($item['employmentType'] ?? 'Full-Time'),
                'location' => $item['location'] ?? null,
                'salary_range' => $item['salaryRange'] ?? null,
                'description' => $item['description'] ?? null,
                'posted_date' => $item['postedDate'] ?? now()->toDateString(),
                'closing_date' => $item['closingDate'] ?? null,
                'status' => (string) ($item['status'] ?? 'Open'),
            ]);
        }, fn ($m) => HrStaffSerializer::vacancyToFrontend($m));
    }

    public function syncCandidates(array $items): array
    {
        return $this->syncGenericCollection($items, HrCandidate::class, 'cand', function ($m, $item): void {
            $m->fill([
                'vacancy_id' => $item['vacancyId'] ?? null,
                'vacancy_title' => $item['vacancyTitle'] ?? null,
                'name' => (string) ($item['name'] ?? 'Candidate'),
                'phone' => $item['phone'] ?? null,
                'email' => $item['email'] ?? null,
                'experience_years' => (float) ($item['experienceYears'] ?? 0),
                'expected_salary' => isset($item['expectedSalary']) ? (float) $item['expectedSalary'] : null,
                'cv_file_name' => $item['cvFileName'] ?? null,
                'cv_data_url' => $item['cvDataUrl'] ?? null,
                'cv_note' => $item['cvNote'] ?? null,
                'interview_date' => $item['interviewDate'] ?? null,
                'interview_time' => $item['interviewTime'] ?? null,
                'interview_mode' => $item['interviewMode'] ?? null,
                'interview_note' => $item['interviewNote'] ?? null,
                'stage' => (string) ($item['stage'] ?? 'Applied'),
                'rejection_reason' => $item['rejectionReason'] ?? null,
                'hired_staff_id' => ! empty($item['hiredStaffId']) ? (int) $item['hiredStaffId'] : null,
                'applied_date' => $item['appliedDate'] ?? now()->toDateString(),
            ]);
        }, fn ($m) => HrStaffSerializer::candidateToFrontend($m));
    }

    public function syncOnboardings(array $items): array
    {
        return $this->syncGenericCollection($items, HrOnboarding::class, 'onb', function ($m, $item): void {
            $m->fill([
                'staff_id' => ! empty($item['staffId']) ? (int) $item['staffId'] : null,
                'staff_name' => (string) ($item['staffName'] ?? 'Staff'),
                'department' => $item['department'] ?? null,
                'assigned_role' => (string) ($item['assignedRole'] ?? 'Staff'),
                'joining_date' => $item['joiningDate'] ?? now()->toDateString(),
                'mentor_name' => $item['mentorName'] ?? null,
                'account_setup_completed' => (bool) ($item['accountSetupCompleted'] ?? false),
                'documents_verified' => (bool) ($item['documentsVerified'] ?? false),
                'training_completed' => (bool) ($item['trainingCompleted'] ?? false),
                'checklist' => $item['checklist'] ?? [],
                'status' => (string) ($item['status'] ?? 'Pending'),
                'notes' => $item['notes'] ?? null,
            ]);
        }, fn ($m) => HrStaffSerializer::onboardingToFrontend($m));
    }

    public function syncTrainings(array $items): array
    {
        return $this->syncGenericCollection($items, HrTraining::class, 'trn', function ($m, $item): void {
            $m->fill([
                'title' => (string) ($item['title'] ?? 'Training Program'),
                'description' => $item['description'] ?? null,
                'category' => (string) ($item['category'] ?? 'Sales & Service'),
                'trainer' => $item['trainer'] ?? null,
                'schedule_date' => $item['scheduleDate'] ?? now()->toDateString(),
                'schedule_time' => $item['scheduleTime'] ?? null,
                'duration' => $item['duration'] ?? null,
                'cost' => max(0, (float) ($item['cost'] ?? 0)),
                'mode' => (string) ($item['mode'] ?? 'In-Person'),
                'materials_note' => $item['materialsNote'] ?? null,
                'material_url' => $item['materialUrl'] ?? null,
                'enrollments' => $item['enrollments'] ?? [],
                'status' => (string) ($item['status'] ?? 'Upcoming'),
            ]);
        }, fn ($m) => HrStaffSerializer::trainingToFrontend($m));
    }

    public function syncEmployeeDocuments(array $items): array
    {
        return $this->syncGenericCollection($items, HrEmployeeDocument::class, 'doc', function ($m, $item): void {
            $m->fill([
                'staff_id' => ! empty($item['staffId']) ? (int) $item['staffId'] : null,
                'staff_name' => (string) ($item['staffName'] ?? 'Staff'),
                'category' => (string) ($item['category'] ?? 'Other'),
                'title' => (string) ($item['title'] ?? 'Document'),
                'description' => $item['description'] ?? null,
                'issue_date' => $item['issueDate'] ?? null,
                'file_name' => $item['fileName'] ?? null,
                'file_data_url' => $item['fileDataUrl'] ?? null,
                'file_size_label' => $item['fileSizeLabel'] ?? null,
                'expiry_date' => $item['expiryDate'] ?? null,
                'visibility' => (string) ($item['visibility'] ?? 'Employee Visible'),
                'emergency_contact_name' => $item['emergencyContactName'] ?? null,
                'emergency_contact_phone' => $item['emergencyContactPhone'] ?? null,
                'emergency_relation' => $item['emergencyRelation'] ?? null,
                'notes' => $item['notes'] ?? null,
                'uploaded_by' => $item['uploadedBy'] ?? 'Admin',
                'uploaded_at' => $item['uploadedAt'] ?? now()->toIso8601String(),
            ]);
        }, fn ($m) => HrStaffSerializer::documentToFrontend($m));
    }

    public function syncProfileRequests(array $items): array
    {
        return $this->syncGenericCollection($items, HrProfileRequest::class, 'preq', function ($m, $item): void {
            $m->fill([
                'staff_id' => ! empty($item['staffId']) ? (int) $item['staffId'] : null,
                'staff_name' => (string) ($item['staffName'] ?? 'Staff'),
                'field' => (string) ($item['field'] ?? 'other'),
                'current_value' => $item['currentValue'] ?? '',
                'requested_value' => (string) ($item['requestedValue'] ?? ''),
                'reason' => $item['reason'] ?? null,
                'status' => (string) ($item['status'] ?? 'Pending'),
                'reviewed_by' => $item['reviewedBy'] ?? null,
                'reviewed_at' => $item['reviewedAt'] ?? null,
            ]);
        }, fn ($m) => HrStaffSerializer::profileRequestToFrontend($m));
    }

    public function syncNotices(array $items): array
    {
        return $this->syncGenericCollection($items, HrNotice::class, 'ntc', function ($m, $item): void {
            $m->fill([
                'title' => (string) ($item['title'] ?? 'Notice'),
                'message' => (string) ($item['message'] ?? ''),
                'priority' => (string) ($item['priority'] ?? 'Normal'),
                'audience' => (string) ($item['audience'] ?? 'All Staff'),
                'published_by' => $item['publishedBy'] ?? 'Admin',
                'published_at' => $item['publishedAt'] ?? now()->toIso8601String(),
            ]);
        }, fn ($m) => HrStaffSerializer::noticeToFrontend($m));
    }

    public function syncHolidays(array $items): array
    {
        return $this->syncGenericCollection($items, HrHoliday::class, 'hol', function ($m, $item): void {
            $m->fill([
                'title' => (string) ($item['title'] ?? 'Holiday'),
                'date' => (string) ($item['date'] ?? now()->toDateString()),
                'type' => (string) ($item['type'] ?? 'Public Holiday'),
                'notes' => $item['notes'] ?? null,
            ]);
        }, fn ($m) => HrStaffSerializer::holidayToFrontend($m));
    }

    public function syncOffboardings(array $items): array
    {
        return $this->syncGenericCollection($items, HrOffboarding::class, 'off', function ($m, $item): void {
            $m->fill([
                'staff_id' => ! empty($item['staffId']) ? (int) $item['staffId'] : null,
                'staff_name' => (string) ($item['staffName'] ?? 'Staff'),
                'staff_role' => $item['staffRole'] ?? 'Staff',
                'department' => $item['department'] ?? null,
                'responsible_hr' => $item['responsibleHr'] ?? null,
                'exit_type' => (string) ($item['exitType'] ?? 'Resignation'),
                'notice_date' => $item['noticeDate'] ?? now()->toDateString(),
                'exit_date' => $item['exitDate'] ?? now()->toDateString(),
                'reason' => $item['reason'] ?? '',
                'exit_interview_date' => $item['exitInterviewDate'] ?? null,
                'exit_interview_notes' => $item['exitInterviewNotes'] ?? null,
                'pending_salary' => max(0, (float) ($item['pendingSalary'] ?? 0)),
                'outstanding_dues' => max(0, (float) ($item['outstandingDues'] ?? 0)),
                'advance_settlement' => max(0, (float) ($item['advanceSettlement'] ?? 0)),
                'company_items' => $item['companyItems'] ?? [],
                'clearance_checklist' => $item['clearanceChecklist'] ?? [],
                'account_access_disabled' => (bool) ($item['accountAccessDisabled'] ?? false),
                'exit_documents_issued' => $item['exitDocumentsIssued'] ?? [],
                'status' => (string) ($item['status'] ?? 'Initiated'),
            ]);
        }, fn ($m) => HrStaffSerializer::offboardingToFrontend($m));
    }

    public function syncCustomRoles(array $items, string $actor = 'Founder'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $keptIds = [];
            foreach ($items as $idx => $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('crole-' . Str::random(8)));
                $name = trim((string) ($item['name'] ?? 'Custom Role ' . $idx));
                $slug = Str::slug($name) ?: ('custom-role-' . $idx);
                $model = HrCustomRole::where('frontend_id', $fid)->first()
                    ?? HrCustomRole::where('role_name', $name)->first()
                    ?? new HrCustomRole();

                $model->fill([
                    'frontend_id' => $fid,
                    'role_name' => $name,
                    'slug' => $slug,
                    'description' => $item['description'] ?? null,
                    'base_role' => (string) ($item['baseRole'] ?? 'Staff'),
                    'allowed_modules' => $item['allowedModules'] ?? [],
                    'allowed_actions' => $item['allowedActions'] ?? [],
                    'granted_permissions' => $item['granularPermissions'] ?? [],
                    'is_active' => true,
                    'created_by' => $item['createdBy'] ?? $actor,
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                HrCustomRole::whereNotIn('id', $keptIds)->delete();
            }

            return HrCustomRole::orderBy('id')->get()->map(fn (HrCustomRole $r) => HrStaffSerializer::customRoleToFrontend($r))->values()->all();
        });
    }

    public function syncPerformanceReviews(array $items): array
    {
        return $this->syncGenericCollection($items, HrPerformanceReview::class, 'perf', function ($m, $item): void {
            $m->fill([
                'staff_id' => ! empty($item['staffId']) ? (int) $item['staffId'] : null,
                'employee_id' => $item['employeeId'] ?? null,
                'staff_name' => (string) ($item['staffName'] ?? 'Staff'),
                'department' => $item['department'] ?? null,
                'role' => (string) ($item['role'] ?? 'Staff'),
                'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                'period_type' => (string) ($item['periodType'] ?? 'Monthly'),
                'period_label' => (string) ($item['periodLabel'] ?? now()->format('Y-m')),
                'reviewer_name' => (string) ($item['reviewerName'] ?? 'Manager'),
                'goals_score' => (int) ($item['goalsScore'] ?? 80),
                'kpi_score' => (int) ($item['kpiScore'] ?? 80),
                'attendance_score' => (int) ($item['attendanceScore'] ?? 80),
                'overall_score' => (int) ($item['overallScore'] ?? 80),
                'rating_label' => (string) ($item['ratingLabel'] ?? 'Good'),
                'goals_summary' => $item['goalsSummary'] ?? null,
                'manager_feedback' => $item['managerFeedback'] ?? null,
                'employee_feedback' => $item['employeeFeedback'] ?? null,
                'achievements' => $item['achievements'] ?? null,
                'improvement_plan' => $item['improvementPlan'] ?? null,
                'status' => (string) ($item['status'] ?? 'Draft'),
                'approved_by' => $item['approvedBy'] ?? null,
                'approved_at' => $item['approvedAt'] ?? null,
            ]);
        }, fn ($m) => HrStaffSerializer::performanceReviewToFrontend($m));
    }

    public function syncActivityLogs(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            foreach (array_slice($items, 0, 100) as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('HRLOG-' . Str::random(8)));
                if (HrActivityLog::where('frontend_id', $fid)->exists()) {
                    continue;
                }
                HrActivityLog::create([
                    'frontend_id' => $fid,
                    'staff_member_id' => ! empty($item['targetStaffId']) && StaffMember::where('id', (int) $item['targetStaffId'])->exists() ? (int) $item['targetStaffId'] : null,
                    'actor_name' => (string) ($item['actorName'] ?? 'Admin'),
                    'actor_role' => (string) ($item['actorRole'] ?? 'Admin'),
                    'action' => (string) ($item['actionType'] ?? 'Staff Event'),
                    'action_type' => (string) ($item['actionType'] ?? 'Staff Event'),
                    'target' => $item['targetStaffName'] ?? null,
                    'target_staff_name' => $item['targetStaffName'] ?? null,
                    'details_text' => (string) ($item['details'] ?? ''),
                    'reason' => $item['reason'] ?? null,
                    'occurred_at' => ! empty($item['timestamp']) ? Carbon::parse($item['timestamp']) : now(),
                ]);
            }

            return HrActivityLog::latest('occurred_at')->take(500)->get()->map(fn (HrActivityLog $l) => HrStaffSerializer::activityLogToFrontend($l))->values()->all();
        });
    }

    private function syncGenericCollection(array $items, string $modelClass, string $prefix, callable $assign, callable $serialize): array
    {
        return DB::transaction(function () use ($items, $modelClass, $prefix, $assign, $serialize): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ($prefix . '-' . Str::random(8)));
                $model = $modelClass::where('frontend_id', $fid)->first() ?? new $modelClass();
                $model->frontend_id = $fid;
                $assign($model, $item);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                $modelClass::whereNotIn('id', $keptIds)->delete();
            }

            return $modelClass::latest()->take(400)->get()->map(fn ($m) => $serialize($m))->values()->all();
        });
    }

    private function resolveStaffMember(mixed $staffId, ?string $employeeId, ?string $staffName): ?StaffMember
    {
        if ($staffId !== null && is_numeric($staffId)) {
            $m = StaffMember::find((int) $staffId);
            if ($m) {
                return $m;
            }
        }
        if ($employeeId) {
            $m = StaffMember::where('employee_id', trim($employeeId))->first();
            if ($m) {
                return $m;
            }
        }
        if ($staffName) {
            $m = StaffMember::where('name', trim($staffName))->first();
            if ($m) {
                return $m;
            }
        }

        return StaffMember::first();
    }

    private function revokeLinkedUserSessions(string $email, bool $deactivateUser = false): void
    {
        $user = User::where('email', strtolower(trim($email)))->first();
        if (! $user) {
            return;
        }
        if ($deactivateUser) {
            $user->update(['is_active' => false]);
        }
        $user->tokens()->delete();
        SecuritySession::where('user_id', (string) $user->id)
            ->where('status', 'Active')
            ->update(['status' => 'Revoked']);
    }

    private function postPayrollExpense(StaffPayroll $payroll, float $net, string $actor): void
    {
        $refNo = 'FIN-PAY-' . $payroll->payroll_code;
        if (FinancialTransaction::where('reference_no', $refNo)->exists()) {
            $payroll->update(['financial_posted' => true]);

            return;
        }

        $account = null;
        if (! empty($payroll->account_id) && is_numeric($payroll->account_id)) {
            $account = BankMfsAccount::find((int) $payroll->account_id);
        }
        if (! $account) {
            $account = BankMfsAccount::where('is_active', true)
                ->where('provider', $payroll->payment_method ?: 'Cash')
                ->orderByDesc('is_default')
                ->first();
        }

        FinancialTransaction::create([
            'reference_no' => $refNo,
            'type' => 'Expense',
            'division' => 'All',
            'category' => 'Payroll',
            'payment_method' => $payroll->payment_method ?: 'Cash',
            'from_account_id' => $account?->id,
            'amount' => $net,
            'fee' => 0,
            'net_amount' => -$net,
            'status' => 'Completed',
            'notes' => "Salary disbursement for {$payroll->staff_name} ({$payroll->period_month})",
            'created_by' => $actor,
            'transacted_at' => $payroll->paid_at ?? now(),
        ]);

        if ($account) {
            $account->decrement('current_balance', $net);
        }

        $payroll->update(['financial_posted' => true]);
    }
}
