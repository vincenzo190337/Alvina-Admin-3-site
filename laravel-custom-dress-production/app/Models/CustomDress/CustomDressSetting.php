<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressSetting extends Model
{
    protected $fillable = [
        'order_prefix', 'invoice_prefix', 'default_karigor_rate',
        'default_tailor_rate', 'default_material_cost',
        'allow_partial_production', 'allow_partial_receiving',
        'require_qc_before_billing', 'require_manual_address_before_billing',
        'allow_over_receiving_with_warning',
    ];

    protected $casts = [
        'default_karigor_rate' => 'decimal:2',
        'default_tailor_rate' => 'decimal:2',
        'default_material_cost' => 'decimal:2',
        'allow_partial_production' => 'boolean',
        'allow_partial_receiving' => 'boolean',
        'require_qc_before_billing' => 'boolean',
        'require_manual_address_before_billing' => 'boolean',
        'allow_over_receiving_with_warning' => 'boolean',
    ];
}
