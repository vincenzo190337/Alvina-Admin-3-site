<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CashMovement extends Model
{
    protected $fillable = [
        'frontend_id',
        'reference_no',
        'store_id',
        'bank_mfs_account_id',
        'bank_account_ref',
        'direction',
        'movement_type',
        'business_category',
        'category',
        'amount',
        'counterparty',
        'notes',
        'actor_name',
        'occurred_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'occurred_at' => 'datetime',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(BankMfsAccount::class, 'bank_mfs_account_id');
    }
}
