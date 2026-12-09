<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressImportLog extends Model
{
    protected $fillable = [
        'file_name', 'total_rows', 'imported_count',
        'skipped_duplicates', 'error_rows', 'imported_by',
    ];

    protected $casts = [
        'error_rows' => 'array',
    ];
}
