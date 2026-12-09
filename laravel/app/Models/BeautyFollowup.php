<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyFollowup extends Model
{
    protected $fillable = [
        'customer_id', 'customer_name', 'customer_phone', 'beauty_booking_id',
        'due_date', 'channel', 'notes', 'assigned_to', 'status', 'completed_at',
    ];

    protected $casts = [
        'due_date' => 'date',
        'completed_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class, 'beauty_booking_id');
    }
}
