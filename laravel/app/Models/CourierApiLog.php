<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourierApiLog extends Model
{
    protected $fillable = [
        'courier_code',
        'operation',
        'order_id',
        'order_number',
        'idempotency_key',
        'retry_count',
        'endpoint',
        'method',
        'request_payload',
        'response_status',
        'response_body',
        'status',
        'duration_ms',
        'error_message',
    ];

    protected $casts = [
        'request_payload' => 'array',
        'response_body' => 'array',
    ];
}
