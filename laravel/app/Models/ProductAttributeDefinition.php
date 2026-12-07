<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductAttributeDefinition extends Model
{
    protected $fillable = [
        'type',
        'division',
        'name',
        'code',
        'meta',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'meta' => 'array',
        'is_active' => 'boolean',
    ];
}
