<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceIncomeEntry extends Model
{
    protected $fillable = [
        'frontend_id',
        'income_code',
        'income_date',
        'title',
        'category_id',
        'category_name',
        'business_category',
        'source_party',
        'payment_method',
        'account_ref',
        'amount',
        'reference_no',
        'attachment_name',
        'attachment_url',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'income_date' => 'date',
        'amount' => 'decimal:2',
    ];
}
