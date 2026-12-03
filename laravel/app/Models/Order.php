<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_number',
        'store_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'shipping_address',
        'division',
        'source',
        'status',
        'payment_method',
        'payment_status',
        'trx_id',
        'subtotal',
        'discount',
        'delivery_fee',
        'advance_paid',
        'total_amount',
        'courier_name',
        'tracking_code',
        'notes',
        'created_by',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
