<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnRefund extends Model
{
    protected $fillable = [
        'return_ref_id',
        'order_id',
        'order_number',
        'customer_id',
        'customer_name',
        'customer_phone',
        'product_name',
        'product_code',
        'quantity',
        'division',
        'items',
        'refund_amount',
        'refund_method',
        'reason',
        'status',
        'workflow_status',
        'parcel_status',
        'product_condition',
        'inventory_processed',
        'source',
        'approved_by',
        'received_at',
        'accepted_at',
        'rejected_at',
        'rejection_reason',
    ];

    protected $casts = [
        'items' => 'array',
        'refund_amount' => 'decimal:2',
        'inventory_processed' => 'boolean',
        'received_at' => 'datetime',
        'accepted_at' => 'datetime',
        'rejected_at' => 'datetime',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
