<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParlourAddon extends Model
{
    protected $fillable = [
        'frontend_id',
        'name_en',
        'name_bn',
        'description_en',
        'description_bn',
        'price',
        'duration_minutes',
        'compatible_category_ids',
        'compatible_service_ids',
        'is_active',
    ];

    protected $casts = [
        'price' => 'float',
        'duration_minutes' => 'integer',
        'compatible_category_ids' => 'array',
        'compatible_service_ids' => 'array',
        'is_active' => 'boolean',
    ];
}
