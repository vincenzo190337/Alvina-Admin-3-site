<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Shipment extends Model
{
    protected $fillable = [
        'order_id',
        'courier_code',
        'tracking_code',
        'consignment_id',
        'recipient_name',
        'recipient_phone',
        'recipient_address',
        'cod_amount',
        'delivery_charge',
        'courier_status',
        'webhook_verified',
        'shipped_at',
        'delivered_at',
        'raw_response',
    ];

    protected $casts = [
        'webhook_verified' => 'boolean',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
        'raw_response' => 'array',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function claims(): HasMany
    {
        return $this->hasMany(CourierClaim::class);
    }
}
