<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_number',
        'invoice_no',
        'store_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'shipping_address',
        'delivery_zone',
        'district',
        'area',
        'delivery_method',
        'division',
        'source',
        'channel_type',
        'status',
        'is_exchange',
        'exchange_parent_order_id',
        'exchange_status',
        'payment_method',
        'payment_status',
        'verified_payment',
        'trx_id',
        'gateway_reference',
        'subtotal',
        'discount',
        'coupon_code',
        'delivery_fee',
        'advance_paid',
        'total_amount',
        'due_amount',
        'courier_name',
        'courier_service',
        'tracking_code',
        'courier_consignment_id',
        'courier_status',
        'courier_sent_at',
        'notes',
        'meta',
        'landing_page_id',
        'ab_variant',
        'utm_source',
        'utm_campaign',
        'created_by',
        'deleted_by',
    ];

    protected $casts = [
        'is_exchange' => 'boolean',
        'verified_payment' => 'boolean',
        'courier_sent_at' => 'datetime',
        'meta' => 'array',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function shipment(): HasOne
    {
        return $this->hasOne(Shipment::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public function exchanges(): HasMany
    {
        return $this->hasMany(OrderExchange::class, 'original_order_id');
    }

    public function parentOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'exchange_parent_order_id');
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class);
    }

    public function courierReturns(): HasMany
    {
        return $this->hasMany(CourierReturn::class);
    }

    public function feedback(): HasMany
    {
        return $this->hasMany(CustomerFeedback::class);
    }

    public function returnRefunds(): HasMany
    {
        return $this->hasMany(ReturnRefund::class);
    }

    public function deliveryExceptions(): HasMany
    {
        return $this->hasMany(CourierDeliveryException::class);
    }
}
