<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SecuritySession extends Model
{
    protected $fillable = [
        'session_id',
        'user_id',
        'user_name',
        'role',
        'device',
        'browser',
        'ip_address',
        'status',
        'trusted',
        'login_at',
        'last_activity_at',
    ];

    protected $casts = [
        'trusted' => 'boolean',
        'login_at' => 'datetime',
        'last_activity_at' => 'datetime',
    ];
}
