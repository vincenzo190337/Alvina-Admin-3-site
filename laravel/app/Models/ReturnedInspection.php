<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnedInspection extends Model
{
    protected $fillable = [
        'inspection_code',
        'order_exchange_id',
        'exchange_number',
        'order_id',
        'order_number',
        'product_id',
        'product_name',
        'sku',
        'size',
        'color',
        'qty',
        'condition',
        'stock_reentered',
        'warehouse_name',
        'inspected_by',
        'inspected_at',
        'approved_by',
        'approved_at',
        'note',
    ];

    protected $casts = [
        'stock_reentered' => 'boolean',
        'inspected_at' => 'datetime',
        'approved_at' => 'datetime',
    ];

    public function exchange(): BelongsTo
    {
        return $this->belongsTo(OrderExchange::class, 'order_exchange_id');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
