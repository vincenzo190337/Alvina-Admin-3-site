<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityAuditLog extends Model
{
    protected $fillable = [
        'actor_id',
        'actor_name',
        'actor_role',
        'module',
        'action',
        'subject_type',
        'subject_id',
        'changes',
        'ip_address',
        'occurred_at',
    ];

    protected $casts = [
        'changes' => 'array',
        'occurred_at' => 'datetime',
    ];
}
