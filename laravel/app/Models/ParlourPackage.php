<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ParlourPackage extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'frontend_id',
        'slug',
        'package_code',
        'name_en',
        'name_bn',
        'tagline_en',
        'tagline_bn',
        'description_en',
        'description_bn',
        'terms',
        'image',
        'service_ids',
        'compatible_addon_ids',
        'price',
        'discount_price',
        'total_duration_minutes',
        'total_sessions',
        'validity_days',
        'buffer_minutes',
        'branch_ids',
        'booking_mode',
        'advance_payment_required',
        'advance_amount_value',
        'status',
        'start_date',
        'end_date',
        'is_featured',
        'is_bridal',
        'description',
        'is_active',
        'sold_count',
    ];

    protected $casts = [
        'service_ids' => 'array',
        'compatible_addon_ids' => 'array',
        'branch_ids' => 'array',
        'advance_payment_required' => 'boolean',
        'is_featured' => 'boolean',
        'is_bridal' => 'boolean',
        'is_active' => 'boolean',
        'price' => 'float',
        'discount_price' => 'float',
        'advance_amount_value' => 'float',
        'total_sessions' => 'integer',
        'validity_days' => 'integer',
        'sold_count' => 'integer',
    ];

    public function bookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class, 'parlour_package_id');
    }

    public function customerPackages(): HasMany
    {
        return $this->hasMany(BeautyCustomerPackage::class, 'parlour_package_id');
    }
}
