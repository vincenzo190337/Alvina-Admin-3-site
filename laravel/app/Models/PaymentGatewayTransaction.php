<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentGatewayTransaction extends Model
{
    protected $fillable = [
        'trx_ref',
        'order_id',
        'beauty_booking_id',
        'provider',
        'merchant_invoice_id',
        'gateway_payment_id',
        'gateway_trx_id',
        'amount',
        'currency',
        'status',
        'gateway_payload',
        'verified_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'gateway_payload' => 'array',
        'verified_at' => 'datetime',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function beautyBooking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class);
    }
}
