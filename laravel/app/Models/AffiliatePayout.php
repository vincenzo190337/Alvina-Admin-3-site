<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AffiliatePayout extends Model
{
    protected $fillable = [
        'frontend_id',
        'affiliate_partner_id',
        'affiliate_phone',
        'affiliate_name',
        'amount',
        'method',
        'reference_id',
        'commission_ids',
        'paid_at',
        'paid_by',
    ];

    protected $casts = [
        'amount' => 'float',
        'commission_ids' => 'array',
        'paid_at' => 'datetime',
    ];

    public function partner(): BelongsTo
    {
        return $this->belongsTo(AffiliatePartner::class, 'affiliate_partner_id');
    }
}
