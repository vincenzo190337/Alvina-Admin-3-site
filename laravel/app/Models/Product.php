<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'store_id',
        'sku',
        'barcode',
        'batch_number',
        'expiry_date',
        'name',
        'slug',
        'division',
        'parlour_consumable',
        'category',
        'brand',
        'short_description',
        'description',
        'cost_price',
        'selling_price',
        'discount_price',
        'stock_qty',
        'unit_label',
        'low_stock_threshold',
        'sizes',
        'attributes',
        'images',
        'ingredients',
        'skin_type',
        'routine_step',
        'status',
        'show_on_website',
        'is_featured',
    ];

    protected $casts = [
        'sizes' => 'array',
        'attributes' => 'array',
        'images' => 'array',
        'expiry_date' => 'date',
        'parlour_consumable' => 'boolean',
        'show_on_website' => 'boolean',
        'is_featured' => 'boolean',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(CustomerReview::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }
}
