<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierDeliveryException extends Model
{
    protected $fillable = [
        'exception_code',
        'case_kind',
        'order_id',
        'order_number',
        'shipment_id',
        'courier_code',
        'courier_name',
        'customer_name',
        'customer_phone',
        'exception_type',
        'reason',
        'attempt_count',
        'last_attempt_at',
        'contact_status',
        'next_action',
        'assigned_staff',
        'resolution_status',
        'resolution_notes',
        'resolution_history',
    ];

    protected $casts = [
        'last_attempt_at' => 'datetime',
        'resolution_history' => 'array',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function shipment(): BelongsTo
    {
        return $this->belongsTo(Shipment::class);
    }
}
