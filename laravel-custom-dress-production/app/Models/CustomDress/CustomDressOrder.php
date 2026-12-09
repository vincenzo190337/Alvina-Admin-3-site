<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CustomDressOrder extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'order_code', 'order_date', 'order_source', 'crm_customer_id',
        'customer_name', 'customer_phone', 'secondary_phone',
        'confirmed_address_id', 'confirmed_full_address', 'address_confirmed_at',
        'address_confirmed_by', 'delivery_zone', 'priority', 'expected_delivery_date',
        'total_quantity', 'subtotal', 'discount_amount', 'advance_paid',
        'delivery_charge', 'grand_total', 'due_amount', 'status',
        'courier_name', 'courier_tracking_number', 'courier_status',
        'linked_order_id', 'latest_invoice_id', 'is_duplicate_phone',
        'notes', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'order_date' => 'date',
        'expected_delivery_date' => 'date',
        'address_confirmed_at' => 'datetime',
        'is_duplicate_phone' => 'boolean',
        'subtotal' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'advance_paid' => 'decimal:2',
        'delivery_charge' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'due_amount' => 'decimal:2',
    ];

    public function items()
    {
        return $this->hasMany(CustomDressOrderItem::class, 'order_id');
    }

    public function confirmedAddress()
    {
        return $this->belongsTo(CustomDressCustomerAddress::class, 'confirmed_address_id');
    }

    public function productionAssignments()
    {
        return $this->hasMany(CustomDressProductionAssignment::class, 'order_id');
    }

    public function tailorAssignments()
    {
        return $this->hasMany(CustomDressTailorAssignment::class, 'order_id');
    }

    public function qualityChecks()
    {
        return $this->hasMany(CustomDressQualityCheck::class, 'order_id');
    }

    public function invoices()
    {
        return $this->hasMany(CustomDressInvoice::class, 'order_id');
    }

    public function costRecords()
    {
        return $this->hasMany(CustomDressCostRecord::class, 'order_id');
    }
}
