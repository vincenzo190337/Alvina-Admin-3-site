<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ParlourSlot extends Model
{
    protected $fillable = [
        'artist_id',
        'slot_date',
        'start_time',
        'end_time',
        'capacity',
        'booked_count',
        'is_blocked',
    ];

    protected $casts = [
        'slot_date' => 'date',
        'is_blocked' => 'boolean',
    ];

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'artist_id');
    }
}
