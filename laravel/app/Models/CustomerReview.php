<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerReview extends Model
{
    protected $fillable = [
        'division',
        'product_id',
        'parlour_service_id',
        'customer_id',
        'customer_name',
        'rating',
        'comment',
        'status',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function parlourService(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
