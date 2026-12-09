<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressInvoice extends Model
{
    protected $fillable = [
        'invoice_no', 'order_id', 'order_code', 'alvina_order_id',
        'customer_name', 'customer_phone', 'confirmed_full_address',
        'delivery_zone', 'items_payload', 'subtotal', 'discount_amount',
        'advance_paid', 'delivery_charge', 'delivery_override_reason',
        'tax_amount', 'grand_total', 'due_amount', 'payment_status',
        'idempotency_key', 'generated_by', 'notes',
    ];

    protected $casts = [
        'items_payload' => 'array',
        'subtotal' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'advance_paid' => 'decimal:2',
        'delivery_charge' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'due_amount' => 'decimal:2',
    ];

    public function order()
    {
        return $this->belongsTo(CustomDressOrder::class, 'order_id');
    }
}
