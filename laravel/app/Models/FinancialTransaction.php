<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinancialTransaction extends Model
{
    protected $fillable = [
        'reference_no',
        'type',
        'division',
        'category',
        'payment_method',
        'amount',
        'fee',
        'net_amount',
        'status',
        'notes',
        'created_by',
        'transacted_at',
    ];

    protected $casts = [
        'transacted_at' => 'datetime',
    ];
}
