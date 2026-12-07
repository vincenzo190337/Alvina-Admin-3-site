<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParlourCategory extends Model
{
    protected $fillable = [
        'frontend_id',
        'slug',
        'name_en',
        'name_bn',
        'description_en',
        'description_bn',
        'image',
        'icon_name',
        'is_featured',
        'seo_title',
        'seo_description',
        'is_active',
        'sort_order',
        'subcategories',
    ];

    protected $casts = [
        'is_featured' => 'boolean',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
        'subcategories' => 'array',
    ];
}
