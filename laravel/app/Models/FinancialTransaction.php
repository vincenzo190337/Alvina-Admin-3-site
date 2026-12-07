<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinancialTransaction extends Model
{
    protected $fillable = [
        'frontend_id',
        'reference_no',
        'type',
        'division',
        'party_name',
        'party_phone',
        'reference_type',
        'reference_id',
        'order_id',
        'reference_number',
        'category',
        'payment_method',
        'account_ref',
        'account_name',
        'from_account_id',
        'to_account_id',
        'amount',
        'fee',
        'net_amount',
        'status',
        'trx_id',
        'notes',
        'receipt_name',
        'receipt_url',
        'created_by',
        'edited_by',
        'edited_at',
        'reversed_at',
        'reversed_by',
        'transacted_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'fee' => 'decimal:2',
        'net_amount' => 'decimal:2',
        'transacted_at' => 'datetime',
        'edited_at' => 'datetime',
        'reversed_at' => 'datetime',
    ];
}
