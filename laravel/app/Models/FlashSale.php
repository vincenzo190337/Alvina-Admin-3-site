<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FlashSale extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'discount_percent',
        'start_time',
        'end_time',
        'applicable_category',
        'status',
    ];

    protected $casts = [
        'discount_percent' => 'float',
    ];
}
