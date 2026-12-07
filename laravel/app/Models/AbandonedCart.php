<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AbandonedCart extends Model
{
    protected $fillable = [
        'session_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'division',
        'items',
        'meta',
        'cart_total',
        'reminder_status',
        'last_reminded_at',
        'converted_order_id',
    ];

    protected $casts = [
        'items' => 'array',
        'meta' => 'array',
        'last_reminded_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function convertedOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'converted_order_id');
    }
}
