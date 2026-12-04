<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyBooking extends Model
{
    protected $fillable = [
        'booking_code',
        'customer_id',
        'customer_name',
        'customer_phone',
        'service_name',
        'parlour_service_id',
        'parlour_package_id',
        'parlour_artist_id',
        'parlour_slot_id',
        'specialist_name',
        'booking_date',
        'time_slot',
        'service_fee',
        'advance_paid',
        'payment_status',
        'coupon_code',
        'discount_amount',
        'total_amount',
        'remaining_amount',
        'status',
        'source',
        'notes',
    ];

    protected $casts = [
        'booking_date' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ParlourPackage::class, 'parlour_package_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(ParlourSlot::class, 'parlour_slot_id');
    }
}
