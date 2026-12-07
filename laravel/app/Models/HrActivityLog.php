<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HrActivityLog extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_member_id',
        'actor_name',
        'actor_role',
        'action',
        'action_type',
        'target',
        'target_staff_name',
        'details',
        'details_text',
        'reason',
        'ip_address',
        'occurred_at',
    ];

    protected $casts = [
        'details' => 'array',
        'occurred_at' => 'datetime',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }
}
