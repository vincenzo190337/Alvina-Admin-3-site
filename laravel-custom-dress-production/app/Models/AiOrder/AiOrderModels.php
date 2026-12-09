<?php

namespace App\Models\AiOrder;

use Illuminate\Database\Eloquent\Model;

class AiOrderSession extends Model
{
    protected $table = 'ai_order_sessions';
    protected $fillable = [
        'idempotency_key', 'raw_input_text', 'extraction_json',
        'customer_candidates_json', 'design_candidates_json',
        'billing_json', 'status', 'created_order_id',
        'created_invoice_id', 'created_sheet_row_id', 'created_by',
    ];

    protected $casts = [
        'extraction_json' => 'array',
        'customer_candidates_json' => 'array',
        'design_candidates_json' => 'array',
        'billing_json' => 'array',
    ];
}

class AiOrderAuditLog extends Model
{
    protected $table = 'ai_order_audit_logs';
    protected $fillable = ['session_id', 'action', 'actor', 'details'];
}
