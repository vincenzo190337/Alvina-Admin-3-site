<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CodSettlement extends Model
{
    protected $fillable = [
        'settlement_no',
        'courier_code',
        'courier_name',
        'consignment_count',
        'period_start',
        'period_end',
        'total_cod_collected',
        'courier_charges',
        'return_charges',
        'other_adjustments',
        'net_payable',
        'received_amount',
        'pending_cod',
        'difference',
        'status',
        'reconciliation_status',
        'reference_no',
        'payment_channel',
        'order_ids',
        'settled_at',
        'notes',
        'recorded_by',
        'audit_history',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'settled_at' => 'datetime',
        'total_cod_collected' => 'decimal:2',
        'courier_charges' => 'decimal:2',
        'return_charges' => 'decimal:2',
        'other_adjustments' => 'decimal:2',
        'net_payable' => 'decimal:2',
        'received_amount' => 'decimal:2',
        'pending_cod' => 'decimal:2',
        'difference' => 'decimal:2',
        'order_ids' => 'array',
        'audit_history' => 'array',
    ];
}
