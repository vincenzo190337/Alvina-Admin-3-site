<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'store_id',
        'sku',
        'name',
        'division',
        'category',
        'cost_price',
        'selling_price',
        'discount_price',
        'stock_qty',
        'low_stock_threshold',
        'sizes',
        'attributes',
        'status',
    ];

    protected $casts = [
        'sizes' => 'array',
        'attributes' => 'array',
    ];
}
