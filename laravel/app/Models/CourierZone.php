<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourierZone extends Model
{
    protected $fillable = ['courier_code', 'zone_type', 'district', 'thana_area', 'base_fee', 'cod_pct', 'is_active'];

    protected $casts = [
        'is_active' => 'boolean',
    ];
}
