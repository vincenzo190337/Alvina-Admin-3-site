<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ParlourService extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'frontend_id',
        'slug',
        'service_code',
        'category_name',
        'category_id',
        'category_slug',
        'subcategory_id',
        'subcategory_name_en',
        'subcategory_name_bn',
        'name_en',
        'name_bn',
        'short_desc_en',
        'short_desc_bn',
        'full_desc_en',
        'full_desc_bn',
        'images',
        'video_url',
        'benefits_en',
        'benefits_bn',
        'procedure_en',
        'procedure_bn',
        'prep_instructions_en',
        'prep_instructions_bn',
        'aftercare_en',
        'aftercare_bn',
        'suitable_for_en',
        'suitable_for_bn',
        'important_notes_en',
        'important_notes_bn',
        'duration_minutes',
        'buffer_minutes',
        'pricing_mode',
        'price',
        'original_price',
        'price_tiers',
        'addon_ids',
        'eligible_staff_ids',
        'required_equipment',
        'required_consumables',
        'branch_ids',
        'booking_mode',
        'online_booking_enabled',
        'advance_required',
        'advance_amount_type',
        'advance_amount',
        'is_popular',
        'is_featured',
        'is_new',
        'is_offer',
        'offer_badge_en',
        'offer_badge_bn',
        'is_bridal',
        'status',
        'publication_status',
        'sort_order',
        'is_active',
        'rating',
        'review_count',
        'booking_count',
        'related_service_ids',
        'seo_title',
        'seo_description',
        'seo_image',
    ];

    protected $casts = [
        'images' => 'array',
        'benefits_en' => 'array',
        'benefits_bn' => 'array',
        'procedure_en' => 'array',
        'procedure_bn' => 'array',
        'price_tiers' => 'array',
        'addon_ids' => 'array',
        'eligible_staff_ids' => 'array',
        'required_equipment' => 'array',
        'required_consumables' => 'array',
        'branch_ids' => 'array',
        'related_service_ids' => 'array',
        'online_booking_enabled' => 'boolean',
        'advance_required' => 'boolean',
        'is_popular' => 'boolean',
        'is_featured' => 'boolean',
        'is_new' => 'boolean',
        'is_offer' => 'boolean',
        'is_bridal' => 'boolean',
        'is_active' => 'boolean',
        'price' => 'float',
        'original_price' => 'float',
        'advance_amount' => 'float',
        'rating' => 'float',
    ];

    public function bookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class, 'parlour_service_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(CustomerReview::class, 'parlour_service_id');
    }

    public function consumables(): HasMany
    {
        return $this->hasMany(ParlourServiceConsumable::class, 'parlour_service_id');
    }
}
