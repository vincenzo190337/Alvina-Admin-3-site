<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffLeave extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_member_id',
        'staff_name',
        'staff_position',
        'department',
        'role',
        'leave_type',
        'start_date',
        'end_date',
        'rejoining_date',
        'days_count',
        'reason',
        'attachment_name',
        'attachment_data_url',
        'status',
        'reviewed_by',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'days_count' => 'integer',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }
}
