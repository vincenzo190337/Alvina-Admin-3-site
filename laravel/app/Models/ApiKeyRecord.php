<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApiKeyRecord extends Model
{
    protected $fillable = [
        'key_id',
        'name',
        'provider',
        'key_prefix',
        'token_hash',
        'permissions',
        'status',
        'usage_count',
        'last_used_at',
        'expires_at',
        'created_by',
    ];

    protected $hidden = ['token_hash'];

    protected $casts = [
        'permissions' => 'array',
        'last_used_at' => 'datetime',
        'expires_at' => 'datetime',
    ];
}
