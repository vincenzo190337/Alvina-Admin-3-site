<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressOrderItem extends Model
{
    protected $fillable = [
        'order_id', 'design_id', 'design_code', 'design_name', 'image_url',
        'quantity', 'dress_size', 'pant_size', 'pant_length', 'custom_measurements',
        'unit_price', 'line_total', 'material_cost_per_piece',
        'karigor_rate_snapshot', 'tailor_rate_snapshot',
        'karigor_assigned_qty', 'karigor_sent_qty', 'karigor_accepted_qty', 'karigor_rejected_qty',
        'tailor_assigned_qty', 'tailor_sent_qty', 'tailor_accepted_qty', 'tailor_rejected_qty',
        'qc_approved_qty', 'qc_rejected_qty', 'invoiced_qty', 'item_status', 'notes',
    ];

    protected $casts = [
        'unit_price' => 'decimal:2',
        'line_total' => 'decimal:2',
        'material_cost_per_piece' => 'decimal:2',
        'karigor_rate_snapshot' => 'decimal:2',
        'tailor_rate_snapshot' => 'decimal:2',
    ];

    public function order()
    {
        return $this->belongsTo(CustomDressOrder::class, 'order_id');
    }

    public function design()
    {
        return $this->belongsTo(CustomDressDesign::class, 'design_id');
    }

    public function productionAssignments()
    {
        return $this->hasMany(CustomDressProductionAssignment::class, 'order_item_id');
    }

    public function tailorAssignments()
    {
        return $this->hasMany(CustomDressTailorAssignment::class, 'order_item_id');
    }

    public function qualityChecks()
    {
        return $this->hasMany(CustomDressQualityCheck::class, 'order_item_id');
    }

    public function costRecord()
    {
        return $this->hasOne(CustomDressCostRecord::class, 'order_item_id');
    }
}
