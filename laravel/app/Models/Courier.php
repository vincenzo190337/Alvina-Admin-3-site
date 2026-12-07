<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Courier extends Model
{
    protected $fillable = [
        'code',
        'name',
        'courier_type',
        'contact',
        'service_coverage',
        'cod_available',
        'is_active',
        'is_default',
        'inside_dhaka_fee',
        'sub_dhaka_fee',
        'outside_dhaka_fee',
        'return_charge',
        'pickup_address',
        'pickup_contact',
        'pickup_phone',
        'service_areas',
        'webhook_url',
        'connection_status',
        'last_sync_at',
        'config_meta',
    ];

    protected $casts = [
        'cod_available' => 'boolean',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
        'inside_dhaka_fee' => 'decimal:2',
        'sub_dhaka_fee' => 'decimal:2',
        'outside_dhaka_fee' => 'decimal:2',
        'return_charge' => 'decimal:2',
        'service_areas' => 'array',
        'last_sync_at' => 'datetime',
        'config_meta' => 'array',
    ];
}
