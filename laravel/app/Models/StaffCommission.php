<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffCommission extends Model
{
    protected $fillable = [
        'staff_member_id',
        'source_type',
        'source_id',
        'base_amount',
        'commission_rate_pct',
        'commission_amount',
        'status',
    ];

    protected $casts = [
        'base_amount' => 'decimal:2',
        'commission_rate_pct' => 'decimal:2',
        'commission_amount' => 'decimal:2',
    ];

    public function staffMember(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class);
    }
}
