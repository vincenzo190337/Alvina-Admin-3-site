<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautySafetyIncident extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'incident_no', 'incident_at', 'category', 'severity', 'affected_person',
        'customer_id', 'parlour_artist_id', 'description', 'immediate_action',
        'preventive_action', 'reported_by', 'status',
    ];

    protected $casts = [
        'incident_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }
}
