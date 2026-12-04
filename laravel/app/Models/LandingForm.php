<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingForm extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'name',
        'form_type',
        'website_section',
        'linked_landing_page_ids',
        'fields',
        'consent_enabled',
        'consent_text',
        'consent_required',
        'success_message',
        'redirect_url',
        'spam_protection',
        'status',
        'submissions_count',
        'created_by',
    ];

    protected $casts = [
        'linked_landing_page_ids' => 'array',
        'fields' => 'array',
        'spam_protection' => 'array',
        'consent_enabled' => 'boolean',
        'consent_required' => 'boolean',
    ];
}
