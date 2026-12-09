<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautyInvoice extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'invoice_no', 'invoice_type', 'branch_id', 'beauty_booking_id', 'customer_id',
        'customer_name', 'customer_phone', 'cashier_session_id', 'subtotal',
        'discount_amount', 'tax_amount', 'total_amount', 'paid_amount', 'due_amount',
        'refunded_amount', 'coupon_code', 'gift_card_code', 'payment_status',
        'status', 'idempotency_key', 'notes', 'created_by', 'issued_at',
    ];

    protected $casts = [
        'subtotal' => 'float',
        'discount_amount' => 'float',
        'tax_amount' => 'float',
        'total_amount' => 'float',
        'paid_amount' => 'float',
        'due_amount' => 'float',
        'refunded_amount' => 'float',
        'issued_at' => 'datetime',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class, 'beauty_booking_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function cashierSession(): BelongsTo
    {
        return $this->belongsTo(CashierSession::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(BeautyInvoiceItem::class, 'beauty_invoice_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(BeautyPayment::class, 'beauty_invoice_id');
    }
}
