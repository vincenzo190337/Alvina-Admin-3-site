<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ParlourArtist extends Model
{
    protected $fillable = [
        'staff_member_id',
        'name_en',
        'name_bn',
        'specialty',
        'bio',
        'avatar_url',
        'branch_name',
        'working_days',
        'is_active',
    ];

    protected $casts = [
        'working_days' => 'array',
        'is_active' => 'boolean',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }

    public function slots(): HasMany
    {
        return $this->hasMany(ParlourSlot::class, 'artist_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class, 'parlour_artist_id');
    }
}
