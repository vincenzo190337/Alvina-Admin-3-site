<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JournalEntry extends Model
{
    protected $fillable = [
        'frontend_id',
        'entry_no',
        'entry_date',
        'reference',
        'source_ref_id',
        'reference_type',
        'reference_id',
        'division',
        'description',
        'status',
        'total_debit',
        'total_credit',
        'created_by',
        'posted_at',
        'reversed_at',
    ];

    protected $casts = [
        'entry_date' => 'date',
        'total_debit' => 'decimal:2',
        'total_credit' => 'decimal:2',
        'posted_at' => 'datetime',
        'reversed_at' => 'datetime',
    ];

    public function lines(): HasMany
    {
        return $this->hasMany(JournalEntryLine::class);
    }
}
