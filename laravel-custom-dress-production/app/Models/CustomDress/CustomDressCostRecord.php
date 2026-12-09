<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressCostRecord extends Model
{
    protected $fillable = [
        'order_id', 'order_item_id', 'selling_revenue', 'material_cost',
        'karigor_cost', 'tailor_cost', 'accessories_cost',
        'other_production_cost', 'total_direct_cost', 'gross_margin',
        'gross_margin_percent', 'notes',
    ];

    protected $casts = [
        'selling_revenue' => 'decimal:2',
        'material_cost' => 'decimal:2',
        'karigor_cost' => 'decimal:2',
        'tailor_cost' => 'decimal:2',
        'accessories_cost' => 'decimal:2',
        'other_production_cost' => 'decimal:2',
        'total_direct_cost' => 'decimal:2',
        'gross_margin' => 'decimal:2',
        'gross_margin_percent' => 'decimal:2',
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
