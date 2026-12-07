<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ParlourArtist extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_member_id',
        'name_en',
        'name_bn',
        'designation_en',
        'designation_bn',
        'role_title',
        'phone',
        'email',
        'specialty',
        'specializations_en',
        'specializations_bn',
        'skills_en',
        'skills_bn',
        'experience_years',
        'bio',
        'bio_bn',
        'assigned_service_ids',
        'branch_ids',
        'rating',
        'review_count',
        'portfolio_images',
        'avatar_url',
        'branch_name',
        'working_days',
        'working_hours',
        'unavailable_dates',
        'holidays',
        'availability_status',
        'commission_percent',
        'is_booking_enabled',
        'is_active',
    ];

    protected $casts = [
        'specializations_en' => 'array',
        'specializations_bn' => 'array',
        'skills_en' => 'array',
        'skills_bn' => 'array',
        'assigned_service_ids' => 'array',
        'branch_ids' => 'array',
        'portfolio_images' => 'array',
        'working_days' => 'array',
        'working_hours' => 'array',
        'unavailable_dates' => 'array',
        'holidays' => 'array',
        'rating' => 'float',
        'commission_percent' => 'float',
        'is_booking_enabled' => 'boolean',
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
