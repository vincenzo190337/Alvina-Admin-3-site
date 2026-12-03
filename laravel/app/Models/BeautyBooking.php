<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BeautyBooking extends Model
{
    protected $fillable = [
        'booking_code',
        'customer_id',
        'customer_name',
        'customer_phone',
        'service_name',
        'specialist_name',
        'booking_date',
        'time_slot',
        'service_fee',
        'advance_paid',
        'status',
        'notes',
    ];

    protected $casts = [
        'booking_date' => 'date',
    ];
}
