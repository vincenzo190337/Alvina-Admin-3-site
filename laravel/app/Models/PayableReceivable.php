<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayableReceivable extends Model
{
    protected $table = 'payables_receivables';

    protected $fillable = [
        'frontend_id',
        'ref_no',
        'direction',
        'vendor_or_customer_type',
        'party_name',
        'party_phone',
        'business_category',
        'bill_or_invoice_date',
        'reference_type',
        'reference_id',
        'linked_booking_id',
        'attachment_name',
        'attachment_url',
        'total_amount',
        'paid_amount',
        'due_date',
        'status',
        'notes',
        'history',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'bill_or_invoice_date' => 'date',
        'due_date' => 'date',
        'history' => 'array',
    ];
}
