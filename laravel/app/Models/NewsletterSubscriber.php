<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NewsletterSubscriber extends Model
{
    protected $fillable = ['frontend_id', 'store_id', 'email', 'name', 'source', 'slug', 'status', 'subscribed_at'];

    protected $casts = [
        'subscribed_at' => 'datetime',
    ];
}
