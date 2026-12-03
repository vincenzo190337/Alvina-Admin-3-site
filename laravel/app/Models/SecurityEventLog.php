<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SecurityEventLog extends Model
{
    protected $fillable = [
        'event_id',
        'action',
        'actor',
        'detail',
        'ip_address',
        'occurred_at',
    ];

    protected $casts = [
        'occurred_at' => 'datetime',
    ];
}
