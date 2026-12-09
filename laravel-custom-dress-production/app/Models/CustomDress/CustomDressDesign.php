<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomDressDesign extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'design_code', 'design_name', 'category', 'fabric_type', 'work_type',
        'image_url', 'default_sizes', 'pant_options', 'default_selling_price',
        'default_material_cost', 'default_karigor_rate', 'default_tailor_rate',
        'estimated_production_days', 'status', 'notes',
    ];

    protected $casts = [
        'default_sizes' => 'array',
        'pant_options' => 'array',
        'default_selling_price' => 'decimal:2',
        'default_material_cost' => 'decimal:2',
        'default_karigor_rate' => 'decimal:2',
        'default_tailor_rate' => 'decimal:2',
    ];

    public function orderItems()
    {
        return $this->hasMany(CustomDressOrderItem::class, 'design_id');
    }
}
