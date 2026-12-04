<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class LandingPage extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'page_category',
        'website_section',
        'render_mode',
        'status',
        'visibility',
        'draft_preview_token',
        'page_title',
        'description',
        'thumbnail',
        'seo_title',
        'seo_description',
        'og_image',
        'seo_schema_json',
        'lazy_load_images',
        'blocks',
        'whatsapp_cta',
        'imported_code',
        'campaign_link',
        'scheduled_at',
        'expiry_at',
        'version',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'blocks' => 'array',
        'whatsapp_cta' => 'array',
        'imported_code' => 'array',
        'campaign_link' => 'array',
        'lazy_load_images' => 'boolean',
        'scheduled_at' => 'datetime',
        'expiry_at' => 'datetime',
    ];

    public function versions(): HasMany
    {
        return $this->hasMany(LandingPageVersion::class)->orderByDesc('version_number');
    }
}
