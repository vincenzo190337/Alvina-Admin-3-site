<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffPayroll extends Model
{
    protected $fillable = [
        'frontend_id',
        'payroll_code',
        'staff_member_id',
        'employee_id',
        'staff_name',
        'department',
        'role',
        'period_month',
        'basic_salary',
        'allowances',
        'overtime_pay',
        'bonus',
        'deductions',
        'advance_adjustment',
        'net_salary',
        'payment_method',
        'account_number',
        'account_id',
        'reference_no',
        'status',
        'approved_by',
        'approved_at',
        'paid_at',
        'paid_by',
        'notes',
        'financial_posted',
    ];

    protected $casts = [
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
        'financial_posted' => 'boolean',
        'basic_salary' => 'float',
        'allowances' => 'float',
        'overtime_pay' => 'float',
        'bonus' => 'float',
        'deductions' => 'float',
        'advance_adjustment' => 'float',
        'net_salary' => 'float',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }
}
