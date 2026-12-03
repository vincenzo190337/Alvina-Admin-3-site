<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IntegrationProvider extends Model
{
    protected $fillable = [
        'provider_key',
        'category',
        'display_name',
        'enabled',
        'mode',
        'encrypted_credentials',
        'last_verified_at',
        'last_status',
    ];

    protected $hidden = ['encrypted_credentials'];

    protected $casts = [
        'enabled' => 'boolean',
        'last_verified_at' => 'datetime',
    ];
}
