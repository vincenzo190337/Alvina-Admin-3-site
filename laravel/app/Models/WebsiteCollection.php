<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WebsiteCollection extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'division',
        'product_ids',
        'banner_image_url',
        'is_active',
    ];

    protected $casts = [
        'product_ids' => 'array',
        'is_active' => 'boolean',
    ];
}
