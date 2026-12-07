<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerImport extends Model
{
    protected $fillable = [
        'frontend_id',
        'import_code',
        'import_type',
        'file_name',
        'file_type',
        'imported_by',
        'imported_at',
        'conflict_mode',
        'total_rows',
        'created_count',
        'updated_count',
        'skipped_count',
        'failed_count',
        'status',
        'errors',
        'imported_customer_codes',
        'column_mapping',
        'summary_note',
    ];

    protected $casts = [
        'imported_at' => 'datetime',
        'errors' => 'array',
        'imported_customer_codes' => 'array',
        'column_mapping' => 'array',
    ];
}
