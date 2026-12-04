<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OperationTask extends Model
{
    protected $fillable = [
        'title',
        'division',
        'assignee_staff_id',
        'priority',
        'due_date',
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
