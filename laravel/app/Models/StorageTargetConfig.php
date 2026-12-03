<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StorageTargetConfig extends Model
{
    protected $fillable = [
        'target_type',
        'label',
        'endpoint_or_bucket',
        'region',
        'masked_access_key',
        'encrypted_credentials',
        'enabled',
        'last_test_status',
        'last_tested_at',
    ];

    protected $hidden = ['encrypted_credentials'];

    protected $casts = [
        'enabled' => 'boolean',
        'last_tested_at' => 'datetime',
    ];
}
