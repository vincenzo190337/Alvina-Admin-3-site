<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingAnalyticsEvent extends Model
{
    protected $fillable = [
        'landing_page_id',
        'slug',
        'event_type',
        'variant',
        'traffic_source',
        'device',
        'utm_source',
        'utm_campaign',
        'visitor_id',
        'session_id',
        'product_id',
        'order_id',
        'revenue',
    ];
}
