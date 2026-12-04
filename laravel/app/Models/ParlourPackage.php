<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ParlourPackage extends Model
{
    protected $fillable = [
        'slug',
        'name_en',
        'name_bn',
        'service_ids',
        'price',
        'discount_price',
        'description',
        'is_active',
    ];

    protected $casts = [
        'service_ids' => 'array',
        'is_active' => 'boolean',
    ];

    public function bookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class, 'parlour_package_id');
    }
}
