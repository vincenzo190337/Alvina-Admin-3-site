<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingLeadSetting extends Model
{
    protected $fillable = [
        'assignment_mode',
        'default_staff_id',
        'section_assignees',
        'notify_on_new_lead',
        'notify_channels',
        'duplicate_detection',
        'retention_days',
        'consent_required_by_default',
        'consent_default_text',
        'auto_add_to_crm',
        'spam_protection_enabled',
        'honeypot_enabled',
        'default_success_message',
        'default_redirect_url',
    ];

    protected $casts = [
        'section_assignees' => 'array',
        'notify_channels' => 'array',
        'duplicate_detection' => 'array',
        'notify_on_new_lead' => 'boolean',
        'consent_required_by_default' => 'boolean',
        'auto_add_to_crm' => 'boolean',
        'spam_protection_enabled' => 'boolean',
        'honeypot_enabled' => 'boolean',
    ];
}
