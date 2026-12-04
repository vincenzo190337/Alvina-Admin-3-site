<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingRedirect extends Model
{
    protected $fillable = [
        'from_slug',
        'to_slug',
        'target_page_id',
        'status_code',
        'is_active',
        'hits',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];
}
