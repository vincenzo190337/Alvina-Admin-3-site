<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrNotice extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'message',
        'priority',
        'audience',
        'published_by',
        'published_at',
    ];
}
