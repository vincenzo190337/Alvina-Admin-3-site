<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ParlourServiceConsumable extends Model
{
    protected $fillable = [
        'parlour_service_id', 'product_id', 'qty_per_service', 'unit', 'auto_deduct',
    ];

    protected $casts = [
        'qty_per_service' => 'float',
        'auto_deduct' => 'boolean',
    ];

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }
}
