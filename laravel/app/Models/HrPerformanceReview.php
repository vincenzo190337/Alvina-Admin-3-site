<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrPerformanceReview extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_id',
        'employee_id',
        'staff_name',
        'department',
        'role',
        'business_category',
        'period_type',
        'period_label',
        'reviewer_name',
        'goals_score',
        'kpi_score',
        'attendance_score',
        'overall_score',
        'rating_label',
        'goals_summary',
        'manager_feedback',
        'employee_feedback',
        'achievements',
        'improvement_plan',
        'status',
        'approved_by',
        'approved_at',
    ];

    protected $casts = [
        'staff_id' => 'integer',
        'goals_score' => 'integer',
        'kpi_score' => 'integer',
        'attendance_score' => 'integer',
        'overall_score' => 'integer',
    ];
}
