<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourierClaim extends Model
{
    protected $fillable = [
        'claim_no',
        'courier_code',
        'shipment_id',
        'order_id',
        'claim_type',
        'claimed_amount',
        'approved_amount',
        'status',
        'evidence_urls',
        'notes',
        'resolved_at',
    ];

    protected $casts = [
        'evidence_urls' => 'array',
        'resolved_at' => 'datetime',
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
