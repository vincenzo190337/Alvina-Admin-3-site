<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerGroup extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'name',
        'description',
        'discount_percent',
        'color',
        'icon',
        'status',
        'created_by',
        'member_phones',
    ];

    protected $casts = [
        'discount_percent' => 'float',
        'member_phones' => 'array',
    ];
}
