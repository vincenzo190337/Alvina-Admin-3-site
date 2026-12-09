<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautySterilizationRecord extends Model
{
    protected $fillable = [
        'batch_code', 'equipment_id', 'tools_summary', 'method',
        'duration_minutes', 'chemical_used', 'performed_by', 'verified_by',
        'status', 'sterilized_at', 'notes',
    ];

    protected $casts = [
        'sterilized_at' => 'datetime',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(BeautyEquipment::class, 'equipment_id');
    }
}
