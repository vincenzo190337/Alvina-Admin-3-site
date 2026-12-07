<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApiErrorLog extends Model
{
    protected $fillable = [
        'source',
        'endpoint',
        'status_code',
        'message',
        'context',
        'status',
        'resolved_by',
        'resolved_at',
    ];

    protected $casts = [
        'context' => 'array',
        'resolved_at' => 'datetime',
    ];
}
