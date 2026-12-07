<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaxRule extends Model
{
    protected $fillable = [
        'frontend_id',
        'name',
        'tax_code',
        'division',
        'applies_to',
        'registration_bin',
        'rate_pct',
        'is_inclusive',
        'is_active',
        'notes',
    ];

    protected $casts = [
        'rate_pct' => 'decimal:2',
        'is_inclusive' => 'boolean',
        'is_active' => 'boolean',
    ];
}
