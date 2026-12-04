<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingTemplate extends Model
{
    protected $fillable = [
        'name',
        'category',
        'website_section',
        'description',
        'thumbnail',
        'is_default',
        'blocks',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'blocks' => 'array',
    ];
}
