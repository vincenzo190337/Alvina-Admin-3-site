<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierManifest extends Model
{
    protected $fillable = [
        'manifest_number',
        'manifest_date',
        'courier_code',
        'courier_name',
        'store_id',
        'pickup_location',
        'shipment_ids',
        'shipment_count',
        'total_cod',
        'status',
        'handover_staff',
        'handover_time',
        'handover_confirmed',
        'created_by',
    ];

    protected $casts = [
        'manifest_date' => 'date',
        'shipment_ids' => 'array',
        'total_cod' => 'decimal:2',
        'handover_time' => 'datetime',
        'handover_confirmed' => 'boolean',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }
}
