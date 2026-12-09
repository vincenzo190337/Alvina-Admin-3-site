<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyPackageUsage extends Model
{
    protected $fillable = [
        'customer_package_id', 'beauty_booking_id', 'sessions_deducted',
        'actor_name', 'notes', 'used_at',
    ];

    protected $casts = [
        'used_at' => 'datetime',
    ];

    public function customerPackage(): BelongsTo
    {
        return $this->belongsTo(BeautyCustomerPackage::class, 'customer_package_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class, 'beauty_booking_id');
    }
}
