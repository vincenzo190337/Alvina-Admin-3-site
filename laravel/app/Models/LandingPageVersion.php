<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingPageVersion extends Model
{
    protected $fillable = [
        'landing_page_id',
        'version_number',
        'status',
        'note',
        'blocks',
        'imported_code',
        'saved_by',
        'saved_at',
    ];

    protected $casts = [
        'blocks' => 'array',
        'imported_code' => 'array',
        'saved_at' => 'datetime',
    ];
}
