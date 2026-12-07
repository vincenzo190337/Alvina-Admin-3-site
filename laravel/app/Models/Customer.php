<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Customer extends Authenticatable
{
    use HasApiTokens;

    protected $fillable = [
        'customer_code',
        'name',
        'phone',
        'alt_phone',
        'email',
        'avatar_url',
        'password_hash',
        'phone_verified_at',
        'address',
        'district',
        'city',
        'area',
        'postal_code',
        'customer_type',
        'preferred_category',
        'segment',
        'tags',
        'group_ids',
        'status',
        'status_overridden',
        'source',
        'risk_level',
        'fraud_risk_score',
        'risk_score',
        'risk_reviewed_by',
        'risk_reviewed_at',
        'risk_review_note',
        'is_blacklisted',
        'archived_at',
        'archived_by',
        'registered_at',
        'last_order_date',
        'last_login_at',
        'last_activity_at',
        'birthday',
        'wedding_anniversary',
        'notes',
        'saved_addresses',
        'wishlist_product_ids',
        'recently_viewed_product_ids',
        'notification_preferences',
        'total_orders',
        'delivered_count',
        'cancelled_count',
        'returned_count',
        'total_spent',
        'loyalty_points',
        'membership_tier_id',
        'membership_expires_at',
        'lifetime_points_earned',
        'loyalty_last_used_at',
        'store_id_ref',
        'referral_code',
        'referred_by_customer_id',
        'is_affiliate',
        'is_registered',
        'external_orders_count',
        'external_total_spent',
        'external_last_order_date',
        'external_notes',
        'import_batch_id',
    ];

    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    protected $casts = [
        'is_blacklisted' => 'boolean',
        'status_overridden' => 'boolean',
        'is_affiliate' => 'boolean',
        'is_registered' => 'boolean',
        'phone_verified_at' => 'datetime',
        'risk_reviewed_at' => 'datetime',
        'archived_at' => 'datetime',
        'registered_at' => 'datetime',
        'last_order_date' => 'datetime',
        'last_login_at' => 'datetime',
        'last_activity_at' => 'datetime',
        'membership_expires_at' => 'datetime',
        'loyalty_last_used_at' => 'datetime',
        'tags' => 'array',
        'group_ids' => 'array',
        'saved_addresses' => 'array',
        'wishlist_product_ids' => 'array',
        'recently_viewed_product_ids' => 'array',
        'notification_preferences' => 'array',
        'total_spent' => 'float',
        'external_total_spent' => 'float',
    ];

    public function getAuthPassword(): string
    {
        return (string) $this->password_hash;
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function beautyBookings(): HasMany
    {
        return $this->hasMany(BeautyBooking::class);
    }

    public function loyaltyLedgers(): HasMany
    {
        return $this->hasMany(LoyaltyLedger::class);
    }

    public function wishlists(): HasMany
    {
        return $this->hasMany(Wishlist::class);
    }

    public function referredBy(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'referred_by_customer_id');
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(CustomerAlert::class);
    }

    public function customerNotes(): HasMany
    {
        return $this->hasMany(CustomerNote::class);
    }

    public function feedback(): HasMany
    {
        return $this->hasMany(CustomerFeedback::class);
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class);
    }
}
