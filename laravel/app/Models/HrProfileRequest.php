<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrProfileRequest extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_id',
        'staff_name',
        'field',
        'current_value',
        'requested_value',
        'reason',
        'status',
        'reviewed_by',
        'reviewed_at',
    ];

    protected $casts = [
        'staff_id' => 'integer',
    ];
}
