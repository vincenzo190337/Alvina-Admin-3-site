<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnInventoryHistory extends Model
{
    protected $table = 'return_inventory_history';

    protected $fillable = [
        'history_ref_id',
        'return_refund_id',
        'return_ref_id',
        'order_id',
        'order_number',
        'product_id',
        'product_name',
        'product_code',
        'category',
        'inventory_type',
        'return_quantity',
        'stock_before',
        'stock_added',
        'stock_after',
        'damaged_added',
        'quarantine_added',
        'product_condition',
        'accepted_by',
        'accepted_at',
    ];

    protected $casts = [
        'accepted_at' => 'datetime',
    ];

    public function returnRefund(): BelongsTo
    {
        return $this->belongsTo(ReturnRefund::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
