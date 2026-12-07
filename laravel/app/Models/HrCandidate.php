<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrCandidate extends Model
{
    protected $fillable = [
        'frontend_id',
        'vacancy_id',
        'vacancy_title',
        'name',
        'phone',
        'email',
        'experience_years',
        'expected_salary',
        'cv_file_name',
        'cv_data_url',
        'cv_note',
        'interview_date',
        'interview_time',
        'interview_mode',
        'interview_note',
        'stage',
        'rejection_reason',
        'hired_staff_id',
        'applied_date',
    ];

    protected $casts = [
        'experience_years' => 'float',
        'expected_salary' => 'float',
        'hired_staff_id' => 'integer',
    ];
}
