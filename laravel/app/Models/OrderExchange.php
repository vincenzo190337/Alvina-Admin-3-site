<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderExchange extends Model
{
    protected $fillable = [
        'exchange_code',
        'original_order_id',
        'replacement_order_id',
        'customer_id',
        'reason',
        'original_total',
        'replacement_total',
        'price_difference',
        'status',
        'replacement_shipped_at',
        'original_received_by',
        'original_received_at',
        'notes',
    ];

    protected $casts = [
        'replacement_shipped_at' => 'datetime',
        'original_received_at' => 'datetime',
    ];

    public function originalOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'original_order_id');
    }

    public function replacementOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'replacement_order_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
