<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrLeaveQuota extends Model
{
    protected $fillable = [
        'role_or_grade',
        'year',
        'casual_days',
        'sick_days',
        'annual_days',
        'unpaid_max_days',
        'carry_forward_enabled',
    ];

    protected $casts = [
        'carry_forward_enabled' => 'boolean',
    ];
}
