<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BeautyInspection extends Model
{
    protected $fillable = [
        'audit_code', 'inspection_date', 'inspector_name', 'scope',
        'score_percent', 'checklist_results', 'findings', 'corrective_actions',
        'next_audit_date', 'status',
    ];

    protected $casts = [
        'inspection_date' => 'date',
        'next_audit_date' => 'date',
        'checklist_results' => 'array',
    ];
}
