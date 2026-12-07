<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreSyncJob extends Model
{
    protected $fillable = [
        'job_code',
        'store_id',
        'sync_type',
        'direction',
        'records_processed',
        'records_failed',
        'status',
        'error_summary',
        'payload',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }
}
