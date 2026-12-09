<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ParlourArtist extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'frontend_id',
        'staff_member_id',
        'employee_id',
        'name_en',
        'name_bn',
        'designation_en',
        'designation_bn',
        'role_title',
        'phone',
        'email',
        'joining_date',
        'specialty',
        'specializations_en',
        'specializations_bn',
        'skills_en',
        'skills_bn',
        'experience_years',
        'experience_label',
        'bio',
        'bio_bn',
        'assigned_service_ids',
        'branch_ids',
        'rating',
        'review_count',
        'portfolio_images',
        'avatar_url',
        'branch_name',
        'room_chair_default',
        'working_days',
        'working_hours',
        'break_windows',
        'unavailable_dates',
        'holidays',
        'availability_status',
        'commission_percent',
        'commission_type',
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
        'break_windows' => 'array',
        'unavailable_dates' => 'array',
        'holidays' => 'array',
        'joining_date' => 'date',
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
