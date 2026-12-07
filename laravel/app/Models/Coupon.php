<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = [
        'code',
        'title',
        'description',
        'division',
        'discount_type',
        'discount_value',
        'min_order_value',
        'max_order_amount',
        'max_discount_amount',
        'free_delivery',
        'scope',
        'applicable_product_ids',
        'applicable_categories',
        'allowed_customer_phones',
        'allowed_membership_tiers',
        'customer_group_ids',
        'allowed_segment_ids',
        'usage_limit',
        'per_customer_limit',
        'used_count',
        'starts_at',
        'expires_at',
        'scheduled_at',
        'is_draft',
        'status',
        'usage_history',
    ];

    protected $casts = [
        'discount_value' => 'float',
        'min_order_value' => 'float',
        'max_order_amount' => 'float',
        'max_discount_amount' => 'float',
        'free_delivery' => 'boolean',
        'is_draft' => 'boolean',
        'applicable_product_ids' => 'array',
        'applicable_categories' => 'array',
        'allowed_customer_phones' => 'array',
        'allowed_membership_tiers' => 'array',
        'customer_group_ids' => 'array',
        'allowed_segment_ids' => 'array',
        'usage_history' => 'array',
        'starts_at' => 'datetime',
        'expires_at' => 'datetime',
        'scheduled_at' => 'datetime',
    ];
}
