<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrOnboarding extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_id',
        'staff_name',
        'department',
        'assigned_role',
        'joining_date',
        'mentor_name',
        'account_setup_completed',
        'documents_verified',
        'training_completed',
        'checklist',
        'status',
        'notes',
    ];

    protected $casts = [
        'staff_id' => 'integer',
        'account_setup_completed' => 'boolean',
        'documents_verified' => 'boolean',
        'training_completed' => 'boolean',
        'checklist' => 'array',
    ];
}
