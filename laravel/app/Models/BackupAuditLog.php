<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BackupAuditLog extends Model
{
    protected $fillable = [
        'log_id',
        'user_id',
        'user_name',
        'role',
        'action',
        'ip_address',
        'reason',
        'affected_records',
        'backup_id',
        'operation_status',
        'logged_at',
    ];

    protected $casts = [
        'logged_at' => 'datetime',
    ];
}
