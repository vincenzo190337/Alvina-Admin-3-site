<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ParlourBranch extends Model
{
    protected $fillable = [
        'frontend_id',
        'name_en',
        'name_bn',
        'code',
        'address_en',
        'address_bn',
        'area_en',
        'area_bn',
        'city',
        'phone',
        'whatsapp',
        'map_url',
        'description_en',
        'description_bn',
        'images',
        'available_service_ids',
        'assigned_staff_ids',
        'max_concurrent_bookings',
        'opening_hours',
        'holidays',
        'special_hours',
        'blocked_slots',
        'payment_settings',
        'reschedule_min_notice_hours',
        'cancel_min_notice_hours',
        'cancellation_fee_percent',
        'deposit_refundable_before_hours',
        'is_active',
    ];

    protected $casts = [
        'images' => 'array',
        'available_service_ids' => 'array',
        'assigned_staff_ids' => 'array',
        'max_concurrent_bookings' => 'integer',
        'opening_hours' => 'array',
        'holidays' => 'array',
        'special_hours' => 'array',
        'blocked_slots' => 'array',
        'payment_settings' => 'array',
        'reschedule_min_notice_hours' => 'integer',
        'cancel_min_notice_hours' => 'integer',
        'cancellation_fee_percent' => 'float',
        'deposit_refundable_before_hours' => 'integer',
        'is_active' => 'boolean',
    ];
}
