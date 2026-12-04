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
        'email',
        'password_hash',
        'phone_verified_at',
        'address',
        'district',
        'area',
        'segment',
        'risk_level',
        'is_blacklisted',
        'total_orders',
        'delivered_count',
        'cancelled_count',
        'total_spent',
        'loyalty_points',
        'referral_code',
        'referred_by_customer_id',
    ];

    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    protected $casts = [
        'is_blacklisted' => 'boolean',
        'phone_verified_at' => 'datetime',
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
}
