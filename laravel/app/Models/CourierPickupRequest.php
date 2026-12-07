<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierPickupRequest extends Model
{
    protected $fillable = [
        'request_code',
        'courier_code',
        'courier_name',
        'pickup_mode',
        'pickup_location',
        'pickup_address',
        'pickup_contact',
        'pickup_phone',
        'shipment_ids',
        'store_id',
        'parcel_count',
        'pickup_date',
        'status',
        'notes',
        'failure_reason',
        'created_by',
    ];

    protected $casts = [
        'pickup_date' => 'date',
        'shipment_ids' => 'array',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }
}
