<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AffiliateCommission extends Model
{
    protected $fillable = [
        'frontend_id',
        'affiliate_partner_id',
        'affiliate_code',
        'affiliate_customer_id',
        'affiliate_name',
        'affiliate_phone',
        'order_id',
        'order_number',
        'order_amount',
        'commission_amount',
        'status',
        'approved_at',
        'paid_at',
        'cancellation_reason',
    ];

    protected $casts = [
        'order_amount' => 'float',
        'commission_amount' => 'float',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function partner(): BelongsTo
    {
        return $this->belongsTo(AffiliatePartner::class, 'affiliate_partner_id');
    }
}
