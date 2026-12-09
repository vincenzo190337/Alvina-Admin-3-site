<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyMaintenanceRecord extends Model
{
    protected $fillable = [
        'record_no', 'equipment_id', 'record_type', 'issue_or_service',
        'vendor_or_technician', 'cost', 'scheduled_date', 'completed_date',
        'status', 'notes',
    ];

    protected $casts = [
        'cost' => 'float',
        'scheduled_date' => 'date',
        'completed_date' => 'date',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(BeautyEquipment::class, 'equipment_id');
    }
}
