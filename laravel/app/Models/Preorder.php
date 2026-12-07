<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Preorder extends Model
{
    protected $fillable = [
        'preorder_code',
        'store_id',
        'customer_id',
        'customer',
        'phone',
        'category',
        'product_name',
        'design',
        'size',
        'booking_date',
        'expected_date',
        'advance_paid',
        'total_price',
        'due_amount',
        'status',
        'type',
        'source',
        'dress_fabric',
        'customer_address',
        'created_by',
        'converted_order_id',
        'note',
    ];

    protected $casts = [
        'advance_paid' => 'decimal:2',
        'total_price' => 'decimal:2',
        'due_amount' => 'decimal:2',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function customerAccount(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }
}
