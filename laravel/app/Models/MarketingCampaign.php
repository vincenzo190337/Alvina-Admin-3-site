<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MarketingCampaign extends Model
{
    protected $fillable = [
        'code',
        'name',
        'channel',
        'division',
        'utm_campaign',
        'budget',
        'spend',
        'recipients_count',
        'status',
        'scheduled_at',
    ];

    protected $casts = [
        'budget' => 'decimal:2',
        'spend' => 'decimal:2',
        'recipients_count' => 'integer',
        'scheduled_at' => 'datetime',
    ];
}
