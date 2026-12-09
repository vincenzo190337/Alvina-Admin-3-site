<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyWalkinQueue extends Model
{
    protected $fillable = [
        'queue_number', 'branch_id', 'customer_id', 'customer_name', 'customer_phone',
        'parlour_service_id', 'service_name', 'parlour_artist_id', 'artist_name',
        'room_chair_id', 'status', 'waiting_started_at', 'started_at', 'completed_at',
        'booking_id', 'notes',
    ];

    protected $casts = [
        'waiting_started_at' => 'datetime',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }
}
