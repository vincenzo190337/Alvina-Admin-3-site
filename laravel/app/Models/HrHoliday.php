<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrHoliday extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'date',
        'type',
        'notes',
    ];
}
