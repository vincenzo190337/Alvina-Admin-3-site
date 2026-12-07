<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerReview extends Model
{
    protected $fillable = [
        'frontend_id',
        'division',
        'review_source',
        'product_id',
        'parlour_service_id',
        'beauty_service_ref_id',
        'beauty_booking_id',
        'beauty_booking_number',
        'customer_id',
        'customer_name',
        'customer_phone',
        'rating',
        'title',
        'comment',
        'reply',
        'status',
        'reported_count',
        'verified_purchase',
        'photos',
        'review_date',
    ];

    protected $casts = [
        'rating' => 'integer',
        'reported_count' => 'integer',
        'verified_purchase' => 'boolean',
        'photos' => 'array',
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
