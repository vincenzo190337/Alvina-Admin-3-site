<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BackupRecord extends Model
{
    protected $fillable = [
        'backup_id',
        'name',
        'type',
        'format',
        'scope_modules',
        'created_by',
        'actor_role',
        'duration_ms',
        'size_bytes',
        'size_label',
        'storage_target',
        'storage_path',
        'encryption_status',
        'checksum_sha256',
        'verification_status',
        'backup_status',
        'retention_category',
        'pinned',
        'record_counts',
        'deleted_file_at',
    ];

    protected $casts = [
        'scope_modules' => 'array',
        'record_counts' => 'array',
        'pinned' => 'boolean',
        'deleted_file_at' => 'datetime',
    ];
}
