<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CodSettlement extends Model
{
    protected $fillable = [
        'settlement_no',
        'courier_code',
        'period_start',
        'period_end',
        'total_cod_collected',
        'courier_charges',
        'net_payable',
        'received_amount',
        'status',
        'reference_no',
        'settled_at',
        'notes',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'settled_at' => 'datetime',
    ];
}
