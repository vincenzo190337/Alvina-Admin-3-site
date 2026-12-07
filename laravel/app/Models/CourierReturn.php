<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierReturn extends Model
{
    protected $fillable = [
        'return_code',
        'shipment_id',
        'order_id',
        'order_number',
        'courier_code',
        'courier_name',
        'original_consignment_id',
        'return_consignment_id',
        'customer_name',
        'customer_phone',
        'return_type',
        'reason',
        'status',
        'return_date',
        'assigned_receiving_staff',
        'received_by',
        'received_at',
        'linked_exchange_id',
        'history',
    ];

    protected $casts = [
        'return_date' => 'date',
        'received_at' => 'datetime',
        'history' => 'array',
    ];

    public function shipment(): BelongsTo
    {
        return $this->belongsTo(Shipment::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
