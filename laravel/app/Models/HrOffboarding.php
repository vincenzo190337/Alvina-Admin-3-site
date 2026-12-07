<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrOffboarding extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_id',
        'staff_name',
        'staff_role',
        'department',
        'responsible_hr',
        'exit_type',
        'notice_date',
        'exit_date',
        'reason',
        'exit_interview_date',
        'exit_interview_notes',
        'pending_salary',
        'outstanding_dues',
        'advance_settlement',
        'company_items',
        'clearance_checklist',
        'account_access_disabled',
        'exit_documents_issued',
        'status',
    ];

    protected $casts = [
        'staff_id' => 'integer',
        'pending_salary' => 'float',
        'outstanding_dues' => 'float',
        'advance_settlement' => 'float',
        'company_items' => 'array',
        'clearance_checklist' => 'array',
        'account_access_disabled' => 'boolean',
        'exit_documents_issued' => 'array',
    ];
}
