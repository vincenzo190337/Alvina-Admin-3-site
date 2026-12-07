<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffAttendance extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_member_id',
        'employee_id',
        'staff_name',
        'staff_position',
        'department',
        'role',
        'work_date',
        'check_in_at',
        'check_out_at',
        'time_in',
        'time_out',
        'total_minutes',
        'total_duration_label',
        'late_minutes',
        'shift_name',
        'status',
        'notes',
        'correction_note',
        'approved_by',
    ];

    protected $casts = [
        'work_date' => 'date',
        'check_in_at' => 'datetime',
        'check_out_at' => 'datetime',
        'total_minutes' => 'integer',
        'late_minutes' => 'integer',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }
}
