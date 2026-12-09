<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyComplaint extends Model
{
    protected $fillable = [
        'ticket_no', 'customer_id', 'customer_name', 'customer_phone',
        'beauty_booking_id', 'category', 'severity', 'subject', 'description',
        'assigned_to', 'resolution_notes', 'status', 'resolved_at',
    ];

    protected $casts = [
        'resolved_at' => 'datetime',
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
