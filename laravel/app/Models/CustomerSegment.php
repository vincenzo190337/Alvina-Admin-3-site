<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerSegment extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'name',
        'slug',
        'description',
        'segment_type',
        'color',
        'icon',
        'status',
        'manual_member_phones',
        'logic',
        'match_mode',
        'rules',
        'conditions',
        'condition_groups',
        'include_imported_external',
        'is_preset',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'rules' => 'array',
        'manual_member_phones' => 'array',
        'conditions' => 'array',
        'condition_groups' => 'array',
        'include_imported_external' => 'boolean',
        'is_preset' => 'boolean',
        'is_active' => 'boolean',
    ];
}
