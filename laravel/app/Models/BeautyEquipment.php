<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautyEquipment extends Model
{
    use SoftDeletes;

    protected $table = 'beauty_equipment';

    protected $fillable = [
        'equipment_code', 'name', 'category', 'brand_model', 'serial_number',
        'room_chair_id', 'purchase_date', 'warranty_expiry', 'next_service_date',
        'condition_status', 'notes',
    ];

    protected $casts = [
        'purchase_date' => 'date',
        'warranty_expiry' => 'date',
        'next_service_date' => 'date',
    ];

    public function roomChair(): BelongsTo
    {
        return $this->belongsTo(ParlourRoomChair::class, 'room_chair_id');
    }

    public function sterilizationRecords(): HasMany
    {
        return $this->hasMany(BeautySterilizationRecord::class, 'equipment_id');
    }

    public function maintenanceRecords(): HasMany
    {
        return $this->hasMany(BeautyMaintenanceRecord::class, 'equipment_id');
    }
}
