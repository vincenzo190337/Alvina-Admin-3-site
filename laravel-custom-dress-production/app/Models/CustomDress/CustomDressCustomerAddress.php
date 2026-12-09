<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressCustomerAddress extends Model
{
    protected $fillable = [
        'crm_customer_id', 'phone', 'customer_name', 'label',
        'area_zone', 'full_address', 'thana_upazila', 'district',
        'is_default', 'confirmed_at', 'confirmed_by',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'confirmed_at' => 'datetime',
    ];
}
