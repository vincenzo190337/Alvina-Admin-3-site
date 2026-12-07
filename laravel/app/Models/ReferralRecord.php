<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReferralRecord extends Model
{
    protected $fillable = [
        'frontend_id',
        'referrer_customer_id',
        'referred_customer_id',
        'order_id',
        'referrer_name',
        'referrer_phone',
        'referred_customer_name',
        'referred_customer_phone',
        'referral_code',
        'order_amount',
        'commission_amount',
        'reward_points',
        'status',
        'rejection_reason',
        'credited_at',
        'delivered_at',
        'rewarded_at',
        'paid_at',
    ];

    protected $casts = [
        'order_amount' => 'float',
        'commission_amount' => 'float',
        'credited_at' => 'datetime',
        'delivered_at' => 'datetime',
        'rewarded_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'referrer_customer_id');
    }

    public function referred(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'referred_customer_id');
    }
}
