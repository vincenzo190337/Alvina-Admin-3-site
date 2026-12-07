<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrTraining extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'description',
        'category',
        'trainer',
        'schedule_date',
        'schedule_time',
        'duration',
        'cost',
        'mode',
        'materials_note',
        'material_url',
        'enrollments',
        'status',
    ];

    protected $casts = [
        'cost' => 'float',
        'enrollments' => 'array',
    ];
}
