<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BankMfsAccount extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'kind',
        'account_code',
        'account_name',
        'provider',
        'account_number',
        'branch_or_routing',
        'branch_address',
        'routing_number',
        'swift_code',
        'logo_url',
        'instructions',
        'show_on_website',
        'account_type',
        'current_balance',
        'is_active',
        'is_default',
    ];

    protected $casts = [
        'show_on_website' => 'boolean',
        'current_balance' => 'decimal:2',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function cashMovements(): HasMany
    {
        return $this->hasMany(CashMovement::class);
    }
}
