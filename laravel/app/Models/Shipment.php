<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Shipment extends Model
{
    protected $fillable = [
        'order_id',
        'order_number',
        'manifest_id',
        'pickup_request_id',
        'linked_exchange_id',
        'exchange_leg',
        'exchange_delivery_locked',
        'courier_code',
        'courier_name',
        'tracking_code',
        'consignment_id',
        'recipient_name',
        'recipient_phone',
        'recipient_address',
        'district',
        'area',
        'parcel_weight_kg',
        'cod_amount',
        'delivery_charge',
        'courier_status',
        'shipment_date',
        'pickup_date',
        'provider_raw_status',
        'webhook_verified',
        'shipped_at',
        'delivered_at',
        'last_tracking_update',
        'last_sync_timestamp',
        'booked_by',
        'courier_remarks',
        'sync_error_details',
        'raw_response',
        'timeline',
    ];

    protected $casts = [
        'webhook_verified' => 'boolean',
        'exchange_delivery_locked' => 'boolean',
        'parcel_weight_kg' => 'decimal:2',
        'cod_amount' => 'decimal:2',
        'delivery_charge' => 'decimal:2',
        'shipment_date' => 'date',
        'pickup_date' => 'date',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
        'last_tracking_update' => 'datetime',
        'last_sync_timestamp' => 'datetime',
        'raw_response' => 'array',
        'timeline' => 'array',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function claims(): HasMany
    {
        return $this->hasMany(CourierClaim::class);
    }

    public function courierReturns(): HasMany
    {
        return $this->hasMany(CourierReturn::class);
    }
}
