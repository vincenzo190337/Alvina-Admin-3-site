<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReferralReferrer extends Model
{
    protected $fillable = [
        'frontend_id',
        'customer_id',
        'referrer_name',
        'referrer_phone',
        'referral_code',
        'referral_link',
        'total_clicks',
        'successful_referrals',
        'pending_referrals',
        'rejected_referrals',
        'total_discount_earned',
        'total_discount_used',
        'available_discount',
        'status',
        'usage_limit',
        'expiry_date',
        'reward_percent',
    ];

    protected $casts = [
        'total_discount_earned' => 'float',
        'total_discount_used' => 'float',
        'available_discount' => 'float',
        'reward_percent' => 'float',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
