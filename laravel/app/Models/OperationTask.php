<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OperationTask extends Model
{
    protected $fillable = [
        'frontend_id',
        'title',
        'division',
        'assignee_staff_id',
        'assigned_to',
        'priority',
        'due_date',
        'deadline',
        'status',
        'notes',
    ];

    protected $casts = [
        'due_date' => 'date',
    ];

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(StaffMember::class, 'assignee_staff_id');
    }
}
