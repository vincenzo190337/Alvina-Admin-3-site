<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OperationTask;
use App\Models\StaffMember;
use App\Services\AuditLogService;
use App\Services\HrStaffSerializer;
use App\Services\HrStaffService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class HrStaffController extends Controller
{
    public function __construct(
        private readonly HrStaffService $hr,
        private readonly AuditLogService $audit
    ) {
    }

    public function index(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            ...HrStaffSerializer::fullBootstrapPayload(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $payload = $request->input('staff');
        if (is_array($payload)) {
            try {
                $staffList = $this->hr->syncStaffBatch($payload, $request->user());

                return response()->json(['ok' => true, 'staff' => $staffList]);
            } catch (RuntimeException $e) {
                return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
            }
        }

        $memberData = is_array($request->input('member')) ? $request->input('member') : $request->all();
        try {
            $member = $this->hr->upsertStaffMember($memberData, $request->user(), true);
            $this->audit->record('hr', 'Save Staff Member', StaffMember::class, $member->id, ['role' => $member->role], $request);

            return response()->json([
                'ok' => true,
                'member' => HrStaffSerializer::staffToFrontend($member),
                'staff' => StaffMember::orderBy('id')->get()->map(fn (StaffMember $m) => HrStaffSerializer::staffToFrontend($m))->values(),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function destroy(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['required', 'integer', 'exists:staff_members,id']]);
        try {
            $this->hr->deleteStaffMember((int) $data['id'], $request->user());
            $this->audit->record('hr', 'Delete Staff Member', StaffMember::class, $data['id'], [], $request);

            return response()->json([
                'ok' => true,
                'staff' => StaffMember::orderBy('id')->get()->map(fn (StaffMember $m) => HrStaffSerializer::staffToFrontend($m))->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 403);
        }
    }

    public function updateStatus(Request $request): JsonResponse
    {
        $staffIds = $request->input('staffIds');
        if (! is_array($staffIds) && $request->filled('staff_id')) {
            $staffIds = [(int) $request->input('staff_id')];
        }

        $targetStatus = (string) ($request->input('targetStatus') ?? $request->input('status') ?? '');
        if (! is_array($staffIds) || count($staffIds) === 0 || ! in_array($targetStatus, ['Active', 'Inactive'], true)) {
            return response()->json(['ok' => false, 'error' => 'staffIds and valid targetStatus are required.'], 422);
        }

        try {
            $res = $this->hr->updateStatus($staffIds, $targetStatus, (string) $request->input('reason', ''), $request->user());
            $this->audit->record('hr', 'Update Staff Status', StaffMember::class, implode(',', $staffIds), ['targetStatus' => $targetStatus], $request);

            return response()->json(['ok' => true, ...$res]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 403);
        }
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $staffId = (int) ($request->input('staffId') ?? $request->input('staff_id') ?? 0);
        $newPassword = (string) ($request->input('newPassword') ?? $request->input('password') ?? '');
        if ($staffId <= 0 || strlen($newPassword) < 6) {
            return response()->json(['ok' => false, 'error' => 'Valid staffId and 6+ character password are required.'], 422);
        }

        try {
            $logs = $this->hr->resetPassword($staffId, $newPassword, $request->user());
            $this->audit->record('hr', 'Reset Staff Password', StaffMember::class, $staffId, [], $request);

            return response()->json(['ok' => true, 'hrActivityLogs' => $logs]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 403);
        }
    }

    public function saveAttendance(Request $request): JsonResponse
    {
        $items = $request->input('attendanceRecords') ?? $request->input('records') ?? [];
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'attendanceRecords array required.'], 422);
        }

        $records = $this->hr->syncAttendance($items);

        return response()->json(['ok' => true, 'attendanceRecords' => $records]);
    }

    public function saveLeaves(Request $request): JsonResponse
    {
        $items = $request->input('leaveRequests') ?? $request->input('records') ?? [];
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'leaveRequests array required.'], 422);
        }

        $records = $this->hr->syncLeaves($items);

        return response()->json(['ok' => true, 'leaveRequests' => $records]);
    }

    public function savePayroll(Request $request): JsonResponse
    {
        $items = $request->input('payrollRecords') ?? $request->input('records') ?? [];
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'payrollRecords array required.'], 422);
        }

        $actor = $request->user()?->name ?? 'Admin';
        $records = $this->hr->syncPayroll($items, $actor);

        return response()->json(['ok' => true, 'payrollRecords' => $records]);
    }

    public function saveCollection(Request $request): JsonResponse
    {
        $payload = $request->all();
        $this->hr->applyPatchCollection($payload, $request->user(), $request->user()?->name ?? 'Admin');

        return response()->json([
            'ok' => true,
            ...HrStaffSerializer::fullBootstrapPayload(),
        ]);
    }

    public function tasks(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'operationalTasks' => OperationTask::with('assignee')->latest()->take(300)->get()
                ->map(fn (OperationTask $t) => HrStaffSerializer::taskToFrontend($t))->values(),
        ]);
    }

    public function saveTask(Request $request): JsonResponse
    {
        if (is_array($request->input('tasks'))) {
            $tasks = $this->hr->syncOperationalTasks($request->input('tasks'));

            return response()->json(['ok' => true, 'operationalTasks' => $tasks]);
        }

        $taskInput = is_array($request->input('task')) ? $request->input('task') : $request->all();
        if (empty($taskInput['title'])) {
            return response()->json(['ok' => false, 'error' => 'Task title is required.'], 422);
        }

        $task = $this->hr->upsertSingleTask($taskInput);

        return response()->json([
            'ok' => true,
            'task' => HrStaffSerializer::taskToFrontend($task),
        ], 201);
    }
}
