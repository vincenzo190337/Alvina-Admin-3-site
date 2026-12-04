<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingAbExperiment extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'name',
        'landing_page_id',
        'landing_page_name',
        'landing_page_slug',
        'website_section',
        'testable_element',
        'version_a_label',
        'version_b_label',
        'version_a_summary',
        'version_b_summary',
        'variant_b_blocks',
        'traffic_split_percent',
        'start_date',
        'end_date',
        'target_audience',
        'conversion_goal',
        'status',
        'winner',
        'winner_applied',
        'metrics',
        'created_by',
    ];

    protected $casts = [
        'variant_b_blocks' => 'array',
        'metrics' => 'array',
        'winner_applied' => 'boolean',
    ];
}
