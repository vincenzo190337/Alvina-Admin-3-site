<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'expense_no',
        'division',
        'category',
        'category_id',
        'title',
        'vendor',
        'amount',
        'payment_method',
        'account_id',
        'account_ref',
        'expense_date',
        'receipt_no',
        'receipt_url',
        'attachment_url',
        'receipt_file_name',
        'receipt_data_url',
        'status',
        'approval_status',
        'notes',
        'approved_by',
        'approval_date',
        'rejection_reason',
        'created_by',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'expense_date' => 'date',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }
}
