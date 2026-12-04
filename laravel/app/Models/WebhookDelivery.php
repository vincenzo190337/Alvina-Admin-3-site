<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WebhookDelivery extends Model
{
    protected $fillable = [
        'delivery_id',
        'event',
        'destination_url',
        'idempotency_key',
        'http_status',
        'attempts',
        'status',
        'error_message',
    ];
}
