<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyCleaningTask extends Model
{
    protected $fillable = [
        'schedule_id', 'task_title', 'area_name', 'task_date', 'assigned_to',
        'status', 'verified_by', 'completed_at', 'notes',
    ];

    protected $casts = [
        'task_date' => 'date',
        'completed_at' => 'datetime',
    ];

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(BeautyCleaningSchedule::class, 'schedule_id');
    }
}
