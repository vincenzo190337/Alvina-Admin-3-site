<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ParlourService extends Model
{
    protected $fillable = [
        'slug',
        'category_name',
        'name_en',
        'name_bn',
        'short_desc_en',
        'short_desc_bn',
        'full_desc_en',
        'full_desc_bn',
        'images',
        'duration_minutes',
        'buffer_minutes',
        'price',
        'original_price',
        'advance_required',
        'advance_amount',
        'is_bridal',
        'is_active',
    ];

    protected $casts = [
        'images' => 'array',
        'advance_required' => 'boolean',
        'is_bridal' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function bookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class, 'parlour_service_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(CustomerReview::class, 'parlour_service_id');
    }
}
