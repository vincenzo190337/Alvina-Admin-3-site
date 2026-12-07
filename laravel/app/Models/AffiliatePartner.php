<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AffiliatePartner extends Model
{
    protected $fillable = [
        'frontend_id',
        'customer_id',
        'name',
        'phone',
        'affiliate_code',
        'commission_rate',
        'referred_orders_count',
        'total_sales_generated',
        'earnings_balance',
        'paid_earnings',
        'status',
    ];

    protected $casts = [
        'commission_rate' => 'float',
        'total_sales_generated' => 'float',
        'earnings_balance' => 'float',
        'paid_earnings' => 'float',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(AffiliateCommission::class);
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(AffiliatePayout::class);
    }
}
