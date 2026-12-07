<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinanceAccountTransfer extends Model
{
    protected $fillable = [
        'frontend_id',
        'transfer_code',
        'transfer_date',
        'from_account_id',
        'from_account_ref',
        'from_account_name',
        'to_account_id',
        'to_account_ref',
        'to_account_name',
        'amount',
        'fee',
        'reference_no',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'transfer_date' => 'date',
        'amount' => 'decimal:2',
        'fee' => 'decimal:2',
    ];

    public function fromAccount(): BelongsTo
    {
        return $this->belongsTo(BankMfsAccount::class, 'from_account_id');
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(BankMfsAccount::class, 'to_account_id');
    }
}
