<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DiscountReference extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'title',
        'reference_code',
        'reference_name',
        'discount_type',
        'discount_value',
        'valid_from',
        'valid_to',
        'note',
        'status',
    ];

    protected $casts = [
        'discount_value' => 'float',
    ];
}
