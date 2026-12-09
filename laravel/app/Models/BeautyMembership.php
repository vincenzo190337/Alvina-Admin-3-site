<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautyMembership extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'membership_code', 'customer_id', 'customer_name', 'customer_phone',
        'tier_name', 'fee', 'discount_percent', 'benefits', 'start_date',
        'end_date', 'status', 'invoice_id',
    ];

    protected $casts = [
        'benefits' => 'array',
        'start_date' => 'date',
        'end_date' => 'date',
        'fee' => 'float',
        'discount_percent' => 'float',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
