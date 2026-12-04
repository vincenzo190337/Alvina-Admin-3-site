<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TwoFactorSecret extends Model
{
    protected $fillable = [
        'user_id',
        'encrypted_secret',
        'hashed_recovery_codes',
        'enabled',
        'enabled_at',
    ];

    protected $hidden = [
        'encrypted_secret',
        'hashed_recovery_codes',
    ];

    protected $casts = [
        'hashed_recovery_codes' => 'array',
        'enabled' => 'boolean',
        'enabled_at' => 'datetime',
    ];
}
