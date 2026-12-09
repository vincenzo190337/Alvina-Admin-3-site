<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ParlourServiceCombo extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'frontend_id', 'combo_name', 'combo_name_bn', 'included_service_ids',
        'total_duration_minutes', 'individual_total_price', 'combo_price',
        'discount_amount', 'valid_from', 'valid_until', 'status', 'is_active',
    ];

    protected $casts = [
        'included_service_ids' => 'array',
        'valid_from' => 'date',
        'valid_until' => 'date',
        'individual_total_price' => 'float',
        'combo_price' => 'float',
        'discount_amount' => 'float',
        'is_active' => 'boolean',
    ];
}
