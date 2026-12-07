<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyBooking extends Model
{
    protected $fillable = [
        'frontend_id',
        'booking_code',
        'booking_type',
        'service_location',
        'store_id',
        'branch_id_ref',
        'branch_name',
        'branch_name_bn',
        'customer_id',
        'customer_ref_id',
        'customer_name',
        'customer_phone',
        'customer_email',
        'service_name',
        'service_ids',
        'service_snapshots',
        'parlour_service_id',
        'parlour_package_id',
        'package_id_ref',
        'package_name_en',
        'package_name_bn',
        'addon_ids',
        'addon_snapshots',
        'parlour_artist_id',
        'staff_selection_type',
        'assigned_staff_id_ref',
        'parlour_slot_id',
        'specialist_name',
        'assigned_staff_name_bn',
        'booking_date',
        'time_slot',
        'end_time',
        'total_duration_minutes',
        'buffer_minutes',
        'service_fee',
        'subtotal',
        'addon_total',
        'advance_paid',
        'advance_required_amount',
        'payment_status',
        'payment_records',
        'coupon_code',
        'discount_amount',
        'discount_reason',
        'total_amount',
        'remaining_amount',
        'refund_amount',
        'cancellation_reason',
        'cancelled_at',
        'refund_status',
        'rescheduled_count',
        'status',
        'source',
        'booking_mode',
        'status_history',
        'notes',
        'special_notes',
        'admin_note',
        'staff_note',
        'chair_or_room',
    ];

    protected $casts = [
        'booking_date' => 'date',
        'service_ids' => 'array',
        'service_snapshots' => 'array',
        'addon_ids' => 'array',
        'addon_snapshots' => 'array',
        'payment_records' => 'array',
        'status_history' => 'array',
        'cancelled_at' => 'datetime',
        'service_fee' => 'float',
        'subtotal' => 'float',
        'addon_total' => 'float',
        'advance_paid' => 'float',
        'advance_required_amount' => 'float',
        'discount_amount' => 'float',
        'total_amount' => 'float',
        'remaining_amount' => 'float',
        'refund_amount' => 'float',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ParlourPackage::class, 'parlour_package_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(ParlourSlot::class, 'parlour_slot_id');
    }
}
