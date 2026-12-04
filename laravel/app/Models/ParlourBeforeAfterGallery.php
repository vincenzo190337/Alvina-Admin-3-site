<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ParlourBeforeAfterGallery extends Model
{
    protected $table = 'parlour_before_after_gallery';

    protected $fillable = [
        'title',
        'parlour_service_id',
        'parlour_artist_id',
        'before_image_url',
        'after_image_url',
        'notes',
        'is_published',
    ];

    protected $casts = [
        'is_published' => 'boolean',
    ];

    public function service(): BelongsTo
    {
        return $this->belongsTo(ParlourService::class, 'parlour_service_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }
}
