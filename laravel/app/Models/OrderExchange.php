<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderExchange extends Model
{
    protected $fillable = [
        'exchange_code',
        'store_id',
        'original_order_id',
        'replacement_order_id',
        'exchange_count_number',
        'previous_exchange_id',
        'exchange_type',
        'customer_id',
        'reason',
        'returned_items',
        'replacement_items',
        'receiving_check',
        'consignments',
        'original_total',
        'replacement_total',
        'price_difference',
        'delivery_fee',
        'delivery_fee_payer',
        'delivery_man_id',
        'delivery_man_name',
        'status',
        'two_way_status',
        'delivery_status_locked',
        'received_accepted',
        'replacement_shipped_at',
        'accepted_by',
        'accepted_at',
        'original_received_by',
        'original_received_at',
        'received_by',
        'completed_by',
        'completed_at',
        'inspection_result',
        'notes',
    ];

    protected $casts = [
        'returned_items' => 'array',
        'replacement_items' => 'array',
        'receiving_check' => 'array',
        'consignments' => 'array',
        'delivery_status_locked' => 'boolean',
        'received_accepted' => 'boolean',
        'replacement_shipped_at' => 'datetime',
        'accepted_at' => 'datetime',
        'original_received_at' => 'datetime',
        'completed_at' => 'datetime',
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
