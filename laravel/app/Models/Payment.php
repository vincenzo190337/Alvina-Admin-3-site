<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    protected $fillable = [
        'payment_ref',
        'payable_type',
        'payable_id',
        'customer_id',
        'method',
        'gateway_trx_id',
        'sender_phone',
        'idempotency_key',
        'amount',
        'currency',
        'is_advance',
        'callback_verified',
        'raw_callback',
        'status',
        'verified_by',
        'verified_at',
        'verification_note',
        'paid_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'is_advance' => 'boolean',
        'callback_verified' => 'boolean',
        'raw_callback' => 'array',
        'verified_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(PaymentRefund::class);
    }
}
