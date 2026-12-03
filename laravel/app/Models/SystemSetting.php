<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = ['section', 'key', 'value', 'previous_snapshot', 'updated_by'];

    protected $casts = [
        'value' => 'array',
        'previous_snapshot' => 'array',
    ];
}
