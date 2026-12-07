<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrJobVacancy extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'department',
        'target_role',
        'openings',
        'employment_type',
        'location',
        'salary_range',
        'description',
        'posted_date',
        'closing_date',
        'status',
    ];

    protected $casts = [
        'openings' => 'integer',
    ];
}
