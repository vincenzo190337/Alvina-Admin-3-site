<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceBudget extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'period',
        'period_type',
        'division',
        'budget_type',
        'category',
        'budget_amount',
        'spent_amount',
        'alert_threshold_percent',
        'owner',
        'notes',
        'status',
    ];

    protected $casts = [
        'budget_amount' => 'decimal:2',
        'spent_amount' => 'decimal:2',
        'alert_threshold_percent' => 'decimal:2',
    ];
}
