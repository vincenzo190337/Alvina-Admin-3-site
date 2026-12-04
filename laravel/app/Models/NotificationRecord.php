<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationRecord extends Model
{
    protected $table = 'notifications';

    protected $fillable = [
        'channel',
        'recipient_type',
        'recipient_id',
        'recipient_target',
        'title',
        'message',
        'category',
        'status',
        'read_at',
        'metadata',
    ];

    protected $casts = [
        'read_at' => 'datetime',
        'metadata' => 'array',
    ];
}
