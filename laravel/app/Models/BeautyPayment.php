<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyPayment extends Model
{
    protected $fillable = [
        'payment_no', 'beauty_invoice_id', 'beauty_booking_id', 'customer_id',
        'cashier_session_id', 'direction', 'method', 'amount', 'transaction_ref',
        'sender_account', 'bank_mfs_account_id', 'financial_transaction_id',
        'idempotency_key', 'notes', 'received_by', 'paid_at',
    ];

    protected $casts = [
        'amount' => 'float',
        'paid_at' => 'datetime',
    ];

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(BeautyInvoice::class, 'beauty_invoice_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class, 'beauty_booking_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
