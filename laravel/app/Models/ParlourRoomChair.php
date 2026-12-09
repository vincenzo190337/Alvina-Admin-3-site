<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ParlourRoomChair extends Model
{
    protected $table = 'parlour_rooms_chairs';

    protected $fillable = [
        'branch_id', 'code', 'name', 'kind', 'floor_zone', 'status',
        'assigned_artist_id', 'notes', 'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function assignedArtist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'assigned_artist_id');
    }
}
