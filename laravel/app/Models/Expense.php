<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    protected $fillable = [
        'expense_no',
        'division',
        'category',
        'title',
        'vendor',
        'amount',
        'payment_method',
        'account_id',
        'expense_date',
        'receipt_url',
        'notes',
        'approved_by',
    ];

    protected $casts = [
        'expense_date' => 'date',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }
}
