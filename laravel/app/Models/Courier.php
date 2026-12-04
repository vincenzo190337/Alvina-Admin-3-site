<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Courier extends Model
{
    protected $fillable = [
        'code',
        'name',
        'is_active',
        'is_default',
        'inside_dhaka_fee',
        'sub_dhaka_fee',
        'outside_dhaka_fee',
        'config_meta',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_default' => 'boolean',
        'config_meta' => 'array',
    ];
}
