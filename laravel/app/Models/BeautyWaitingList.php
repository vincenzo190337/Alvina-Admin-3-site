<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyWaitingList extends Model
{
    protected $fillable = [
        'customer_id', 'customer_name', 'contact_number', 'parlour_service_id',
        'requested_service', 'preferred_artist_id', 'preferred_artist_name',
        'preferred_date', 'preferred_time', 'waiting_status', 'converted_booking_id', 'notes',
    ];

    protected $casts = [
        'preferred_date' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function preferredArtist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'preferred_artist_id');
    }
}
