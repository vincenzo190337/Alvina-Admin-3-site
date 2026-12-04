<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourierFraudCheck extends Model
{
    protected $fillable = [
        'phone',
        'provider',
        'total_parcels',
        'delivered_parcels',
        'cancelled_parcels',
        'success_ratio_pct',
        'courier_breakdown',
        'status',
        'checked_at',
    ];

    protected $casts = [
        'courier_breakdown' => 'array',
        'checked_at' => 'datetime',
    ];
}
