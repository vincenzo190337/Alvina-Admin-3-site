<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GiftCard extends Model
{
    protected $fillable = [
        'frontend_id',
        'code',
        'customer_id',
        'customer_name',
        'customer_phone',
        'balance',
        'original_amount',
        'issued_date',
        'expiry_date',
        'status',
        'redemption_history',
    ];

    protected $casts = [
        'balance' => 'float',
        'original_amount' => 'float',
        'redemption_history' => 'array',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
