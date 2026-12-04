<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingLead extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'form_id',
        'form_name',
        'landing_page_id',
        'source_page_title',
        'source_slug',
        'website_section',
        'name',
        'phone',
        'email',
        'status',
        'assigned_staff_id',
        'assigned_staff_name',
        'matched_crm_customer_id',
        'matched_by',
        'payload',
        'consent_accepted',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'notes',
    ];

    protected $casts = [
        'payload' => 'array',
        'consent_accepted' => 'boolean',
    ];
}
