<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceReconciliation extends Model
{
    protected $fillable = [
        'frontend_id',
        'record_kind',
        'batch_code',
        'recon_date',
        'channel',
        'account_ref',
        'file_name',
        'gateway_ref_trx',
        'statement_total',
        'system_total',
        'difference',
        'matched_count',
        'unmatched_count',
        'status',
        'rows',
        'verified_by',
    ];

    protected $casts = [
        'recon_date' => 'date',
        'statement_total' => 'decimal:2',
        'system_total' => 'decimal:2',
        'difference' => 'decimal:2',
        'matched_count' => 'integer',
        'unmatched_count' => 'integer',
        'rows' => 'array',
    ];
}
