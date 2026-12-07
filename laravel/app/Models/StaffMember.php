<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StaffMember extends Model
{
    protected $fillable = [
        'employee_id',
        'store_id',
        'name',
        'email',
        'phone',
        'role',
        'custom_role_name',
        'department',
        'designation',
        'employment_type',
        'joining_date',
        'reporting_manager',
        'work_location',
        'business_category',
        'branch_id',
        'date_of_birth',
        'gender',
        'nid_number',
        'present_address',
        'permanent_address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_relation',
        'profile_photo',
        'internal_notes',
        'granted_permissions',
        'permissions_matrix',
        'status',
        'is_active_status',
        'deactivation_reason',
        'deactivated_by',
        'deactivated_at',
        'activated_by',
        'activated_at',
        'last_login_at',
        'last_active_at',
        'last_inactive_at',
        'salary_amount',
        'allowances',
        'payment_method',
        'payment_account_number',
        'shift_name',
        'shift_start_time',
        'shift_end_time',
        'invitation_status',
        'invited_at',
        'is_draft',
        'allowed_page_ids',
        'is_verified',
        'verification_code',
        'documents',
        'password_hash',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected $casts = [
        'granted_permissions' => 'array',
        'permissions_matrix' => 'array',
        'allowed_page_ids' => 'array',
        'documents' => 'array',
        'joining_date' => 'date',
        'last_login_at' => 'datetime',
        'last_active_at' => 'datetime',
        'last_inactive_at' => 'datetime',
        'deactivated_at' => 'datetime',
        'activated_at' => 'datetime',
        'invited_at' => 'datetime',
        'is_active_status' => 'boolean',
        'is_draft' => 'boolean',
        'is_verified' => 'boolean',
        'salary_amount' => 'float',
        'allowances' => 'float',
    ];

    public function store(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(StaffAttendance::class);
    }

    public function leaves(): HasMany
    {
        return $this->hasMany(StaffLeave::class);
    }

    public function payrolls(): HasMany
    {
        return $this->hasMany(StaffPayroll::class);
    }

    public function shifts(): HasMany
    {
        return $this->hasMany(StaffShift::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(StaffCommission::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(HrActivityLog::class);
    }
}
