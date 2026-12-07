<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Account extends Model
{
    protected $fillable = [
        'frontend_id',
        'code',
        'name',
        'type',
        'sub_type',
        'parent_account_id',
        'parent_account_name',
        'linked_bank_mfs_id',
        'normal_balance',
        'opening_balance',
        'description',
        'current_balance',
        'is_active',
        'is_system_default',
    ];

    protected $casts = [
        'opening_balance' => 'decimal:2',
        'current_balance' => 'decimal:2',
        'is_active' => 'boolean',
        'is_system_default' => 'boolean',
    ];

    public function journalLines(): HasMany
    {
        return $this->hasMany(JournalEntryLine::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
