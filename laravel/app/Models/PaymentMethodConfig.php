<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentMethodConfig extends Model
{
    protected $fillable = [
        'frontend_id',
        'name',
        'type',
        'category',
        'display_order',
        'enabled',
        'show_on_website_checkout',
        'show_on_pos',
        'show_on_manual_order',
        'linked_account_ref',
        'account_number',
        'account_title',
        'instructions',
        'fee_percent',
        'sandbox_mode',
        'has_gateway_credentials',
        'masked_store_id',
        'masked_api_key',
        'last_test_status',
        'last_tested_at',
    ];

    protected $casts = [
        'display_order' => 'integer',
        'enabled' => 'boolean',
        'show_on_website_checkout' => 'boolean',
        'show_on_pos' => 'boolean',
        'show_on_manual_order' => 'boolean',
        'fee_percent' => 'decimal:2',
        'sandbox_mode' => 'boolean',
        'has_gateway_credentials' => 'boolean',
        'last_tested_at' => 'datetime',
    ];
}
