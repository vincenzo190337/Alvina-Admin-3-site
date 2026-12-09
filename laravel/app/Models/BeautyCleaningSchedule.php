<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BeautyCleaningSchedule extends Model
{
    protected $fillable = [
        'title', 'frequency', 'target_area', 'room_chair_id',
        'assigned_staff', 'checklist_items', 'next_due_date', 'is_active',
    ];

    protected $casts = [
        'next_due_date' => 'date',
        'is_active' => 'boolean',
    ];

    public function tasks(): HasMany
    {
        return $this->hasMany(BeautyCleaningTask::class, 'schedule_id');
    }
}
