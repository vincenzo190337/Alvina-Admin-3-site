<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ShowroomSale extends Model
{
    protected $fillable = [
        'invoice_no',
        'store_id',
        'customer_id',
        'cashier_user_id',
        'customer_name',
        'customer_phone',
        'subtotal',
        'discount',
        'tax_amount',
        'total_amount',
        'paid_amount',
        'payment_method',
        'items',
        'sold_at',
    ];

    protected $casts = [
        'items' => 'array',
        'sold_at' => 'datetime',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
