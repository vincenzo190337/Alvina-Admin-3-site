<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceAdvance extends Model
{
    protected $fillable = [
        'frontend_id',
        'advance_code',
        'advance_date',
        'party_type',
        'party_name',
        'party_phone',
        'business_category',
        'total_amount',
        'adjusted_amount',
        'refunded_amount',
        'remaining_balance',
        'payment_method',
        'account_ref',
        'reference_no',
        'status',
        'notes',
        'history',
        'created_by',
    ];

    protected $casts = [
        'advance_date' => 'date',
        'total_amount' => 'decimal:2',
        'adjusted_amount' => 'decimal:2',
        'refunded_amount' => 'decimal:2',
        'remaining_balance' => 'decimal:2',
        'history' => 'array',
    ];
}
