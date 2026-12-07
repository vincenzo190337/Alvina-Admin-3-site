<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrCustomRole extends Model
{
    protected $fillable = [
        'frontend_id',
        'role_name',
        'slug',
        'description',
        'base_role',
        'allowed_modules',
        'allowed_actions',
        'allowed_page_ids',
        'granted_permissions',
        'module_matrix',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'allowed_modules' => 'array',
        'allowed_actions' => 'array',
        'allowed_page_ids' => 'array',
        'granted_permissions' => 'array',
        'module_matrix' => 'array',
        'is_active' => 'boolean',
    ];
}
