<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaxRecord extends Model
{
    protected $fillable = [
        'frontend_id',
        'period',
        'rule_id',
        'rule_name',
        'rate_percent',
        'taxable_sales',
        'tax_collected',
        'input_tax_credit',
        'net_payable',
        'challan_ref',
        'filed_at',
        'status',
        'notes',
    ];

    protected $casts = [
        'rate_percent' => 'decimal:2',
        'taxable_sales' => 'decimal:2',
        'tax_collected' => 'decimal:2',
        'input_tax_credit' => 'decimal:2',
        'net_payable' => 'decimal:2',
    ];
}
