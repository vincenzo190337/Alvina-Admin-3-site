<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourierApiLog extends Model
{
    protected $fillable = [
        'courier_code',
        'endpoint',
        'method',
        'request_payload',
        'response_status',
        'response_body',
        'status',
        'duration_ms',
    ];

    protected $casts = [
        'request_payload' => 'array',
        'response_body' => 'array',
    ];
}
