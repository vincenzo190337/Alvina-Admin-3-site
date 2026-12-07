<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityAuditLog;
use App\Models\StaffAttendance;
use App\Models\StaffCommission;
use App\Models\StaffLeave;
use App\Models\StaffMember;
use App\Models\StaffPayroll;
use App\Models\StaffShift;
use App\Models\Store;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminHrController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index()
    {
        return view('admin.hr.index', [
            'staff' => StaffMember::latest()->paginate(25),
            'adminUsers' => User::orderBy('id')->get(),
            'attendances' => StaffAttendance::with('staff')->latest('work_date')->take(30)->get(),
            'leaves' => StaffLeave::with('staff')->latest()->take(20)->get(),
            'payrolls' => StaffPayroll::with('staff')->latest()->take(20)->get(),
        ]);
    }

    public function overview()
    {
        return $this->index();
    }

    public function staffDirectory()
    {
        return view('admin.hr.staff', [
            'staff' => StaffMember::latest()->paginate(25),
            'adminUsers' => User::orderBy('id')->get(),
        ]);
    }

    public function showStaff(StaffMember $staff)
    {
        return view('admin.hr.staff-show', [
            'member' => $staff->load(['attendances', 'leaves', 'payrolls', 'shifts', 'commissions']),
        ]);
    }

    public function updateStaff(Request $request, StaffMember $staff)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', 'string', 'max:60'],
            'department' => ['nullable', 'string', 'max:80'],
            'designation' => ['nullable', 'string', 'max:80'],
            'basic_salary' => ['nullable', 'numeric', 'min:0'],
        ]);

        $staff->update($data);
        User::where('email', $staff->email)->update([
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'role' => $data['role'],
        ]);

        return back()->with('success', "Updated staff profile for {$staff->name}.");
    }

    public function toggleStaffStatus(StaffMember $staff)
    {
        $next = $staff->status === 'Active' ? 'Inactive' : 'Active';
        $staff->update(['status' => $next]);
        User::where('email', $staff->email)->update(['is_active' => $next === 'Active']);

        return back()->with('success', "{$staff->name} status updated to {$next}.");
    }

    public function resetStaffPassword(Request $request, StaffMember $staff)
    {
        $data = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $staff->update(['password_hash' => Hash::make($data['password'])]);
        User::where('email', $staff->email)->update(['password' => $data['password']]);

        return back()->with('success', "Password reset for {$staff->name}.");
    }

    public function recruitment()
    {
        return view('admin.hr.recruitment', [
            'notes' => SystemSetting::where('key', 'hr_recruitment_pipeline')->value('value')['items'] ?? [],
        ]);
    }

    public function storeRecruitmentNote(Request $request)
    {
        $data = $request->validate([
            'candidate_name' => ['required', 'string', 'max:140'],
            'role' => ['required', 'string', 'max:80'],
            'phone' => ['required', 'string', 'max:30'],
            'stage' => ['required', 'in:Applied,Screening,Interview,Offered,Hired,Rejected'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'hr_recruitment_pipeline']);
        $setting->section = 'hr';
        $items = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
        array_unshift($items, array_merge($data, ['id' => (string) Str::uuid(), 'created_at' => now()->toIso8601String()]));
        $setting->value = ['items' => array_slice($items, 0, 100)];
        $setting->save();

        return back()->with('success', 'Recruitment candidate saved.');
    }

    public function rolesPermissions()
    {
        return view('admin.hr.roles-permissions', [
            'users' => User::orderBy('id')->get(),
            'staff' => StaffMember::orderBy('name')->get(),
        ]);
    }

    public function savePermissions(Request $request)
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', 'string', 'max:60'],
            'permissions' => ['nullable', 'array'],
        ]);

        $user = User::findOrFail((int) $data['user_id']);
        $user->update([
            'role' => $data['role'],
            'granted_permissions' => $data['permissions'] ?? [],
        ]);
        StaffMember::where('email', $user->email)->update([
            'role' => $data['role'],
            'granted_permissions' => $data['permissions'] ?? [],
        ]);

        return back()->with('success', "Updated permissions for {$user->name}.");
    }

    public function attendance()
    {
        return view('admin.hr.attendance', [
            'staff' => StaffMember::where('status', 'Active')->orderBy('name')->get(),
            'attendances' => StaffAttendance::with('staff')->latest('work_date')->paginate(30),
        ]);
    }

    public function leaves()
    {
        return view('admin.hr.leaves', [
            'staff' => StaffMember::where('status', 'Active')->orderBy('name')->get(),
            'leaves' => StaffLeave::with('staff')->latest()->paginate(25),
        ]);
    }

    public function storeLeave(Request $request)
    {
        $data = $request->validate([
            'staff_member_id' => ['required', 'integer', 'exists:staff_members,id'],
            'leave_type' => ['required', 'in:Casual,Sick,Annual,Unpaid'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        StaffLeave::create(array_merge($data, ['status' => 'Pending']));

        return back()->with('success', 'Leave request submitted.');
    }

    public function decideLeave(Request $request, StaffLeave $leave)
    {
        $data = $request->validate(['status' => ['required', 'in:Approved,Rejected']]);
        $leave->update([
            'status' => $data['status'],
            'approved_by' => $request->user()?->name ?? 'Admin',
        ]);

        return back()->with('success', "Leave {$data['status']}.");
    }

    public function shifts()
    {
        return view('admin.hr.shifts', [
            'shifts' => StaffShift::with(['staffMember', 'store'])->latest()->paginate(25),
            'staff' => StaffMember::where('status', 'Active')->orderBy('name')->get(),
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function storeShift(Request $request)
    {
        $data = $request->validate([
            'staff_member_id' => ['required', 'integer', 'exists:staff_members,id'],
            'store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'shift_name' => ['required', 'string', 'max:80'],
            'start_time' => ['required', 'string', 'max:20'],
            'end_time' => ['required', 'string', 'max:20'],
            'days_of_week' => ['nullable', 'array'],
        ]);

        StaffShift::create(array_merge($data, ['is_active' => true]));

        return back()->with('success', 'Shift schedule assigned.');
    }

    public function payroll()
    {
        return view('admin.hr.payroll', [
            'staff' => StaffMember::orderBy('name')->get(),
            'payrolls' => StaffPayroll::with('staff')->latest()->paginate(25),
        ]);
    }

    public function markPayrollPaid(StaffPayroll $payroll)
    {
        $payroll->update(['status' => 'Paid', 'paid_at' => now()]);

        return back()->with('success', "Payroll {$payroll->payroll_code} marked Paid.");
    }

    public function commissions()
    {
        return view('admin.hr.commissions', [
            'commissions' => StaffCommission::with('staffMember')->latest()->paginate(25),
        ]);
    }

    public function performanceTraining()
    {
        return view('admin.hr.performance', [
            'staff' => StaffMember::orderBy('name')->get(),
        ]);
    }

    public function documentsEss()
    {
        return view('admin.hr.documents', [
            'staff' => StaffMember::orderBy('name')->get(),
        ]);
    }

    public function activityReports()
    {
        return view('admin.hr.reports', [
            'logs' => ActivityAuditLog::orderByDesc('occurred_at')->paginate(35),
        ]);
    }

    public function storeStaff(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'string', 'max:40', 'unique:staff_members,employee_id'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:staff_members,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', 'string', 'max:60'],
            'department' => ['nullable', 'string', 'max:80'],
            'designation' => ['nullable', 'string', 'max:80'],
            'basic_salary' => ['nullable', 'numeric', 'min:0'],
            'password' => ['required', 'string', 'min:8'],
            'granted_permissions' => ['nullable', 'array'],
        ]);

        $staff = StaffMember::create([
            'employee_id' => $data['employee_id'],
            'name' => $data['name'],
            'email' => strtolower($data['email']),
            'phone' => $data['phone'] ?? null,
            'role' => $data['role'],
            'department' => $data['department'] ?? 'Operations',
            'designation' => $data['designation'] ?? $data['role'],
            'basic_salary' => (float) ($data['basic_salary'] ?? 0),
            'granted_permissions' => $data['granted_permissions'] ?? [],
            'status' => 'Active',
            'password_hash' => Hash::make($data['password']),
        ]);

        User::updateOrCreate(
            ['email' => strtolower($data['email'])],
            [
                'name' => $data['name'],
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'],
                'granted_permissions' => $data['granted_permissions'] ?? [],
                'is_active' => true,
                'password' => $data['password'],
            ]
        );

        $this->audit->record('hr', 'Staff Member Added', StaffMember::class, $staff->id, ['employee_id' => $staff->employee_id], $request);

        return back()->with('success', "Staff member {$staff->name} added.");
    }

    public function recordAttendance(Request $request)
    {
        $data = $request->validate([
            'staff_member_id' => ['required', 'integer', 'exists:staff_members,id'],
            'work_date' => ['required', 'date'],
            'status' => ['required', 'in:Present,Absent,Late,On Leave'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        StaffAttendance::updateOrCreate(
            ['staff_member_id' => $data['staff_member_id'], 'work_date' => $data['work_date']],
            ['status' => $data['status'], 'check_in_at' => now(), 'notes' => $data['notes'] ?? null]
        );

        return back()->with('success', 'Attendance recorded.');
    }

    public function generatePayroll(Request $request)
    {
        $data = $request->validate([
            'staff_member_id' => ['required', 'integer', 'exists:staff_members,id'],
            'period_month' => ['required', 'string', 'max:20'],
            'allowances' => ['nullable', 'numeric', 'min:0'],
            'deductions' => ['nullable', 'numeric', 'min:0'],
        ]);

        $member = StaffMember::findOrFail((int) $data['staff_member_id']);
        $basic = (float) ($member->basic_salary ?? 0);
        $allow = (float) ($data['allowances'] ?? 0);
        $deduct = (float) ($data['deductions'] ?? 0);

        StaffPayroll::create([
            'payroll_code' => 'PAY-' . strtoupper(Str::random(7)),
            'staff_member_id' => $member->id,
            'period_month' => $data['period_month'],
            'basic_salary' => $basic,
            'allowances' => $allow,
            'deductions' => $deduct,
            'net_salary' => max(0, $basic + $allow - $deduct),
            'status' => 'Pending',
        ]);

        return back()->with('success', 'Payroll sheet generated.');
    }
}
