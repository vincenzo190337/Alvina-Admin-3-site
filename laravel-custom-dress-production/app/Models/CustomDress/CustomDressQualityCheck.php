<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressQualityCheck extends Model
{
    protected $fillable = [
        'qc_code', 'order_id', 'order_item_id', 'qc_date',
        'checked_quantity', 'passed_quantity', 'failed_quantity',
        'status', 'checklist', 'issue_photos', 'rework_destination',
        'checked_by', 'notes',
    ];

    protected $casts = [
        'qc_date' => 'datetime',
        'checklist' => 'array',
        'issue_photos' => 'array',
    ];

    public function order()
    {
        return $this->belongsTo(CustomDressOrder::class, 'order_id');
    }

    public function orderItem()
    {
        return $this->belongsTo(CustomDressOrderItem::class, 'order_item_id');
    }
}
