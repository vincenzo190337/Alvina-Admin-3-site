<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CashierSession extends Model
{
    protected $fillable = [
        'session_no',
        'store_id',
        'cashier_user_id',
        'staff_name',
        'staff_type',
        'cashier_role',
        'shift_label',
        'opening_cash',
        'expected_cash',
        'closing_cash',
        'cash_deposits',
        'adjustments',
        'sold_order_ids',
        'status',
        'approved_by',
        'opened_at',
        'closed_at',
    ];

    protected $casts = [
        'opening_cash' => 'decimal:2',
        'expected_cash' => 'decimal:2',
        'closing_cash' => 'decimal:2',
        'cash_deposits' => 'array',
        'adjustments' => 'array',
        'sold_order_ids' => 'array',
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_user_id');
    }
}
