<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerNote extends Model
{
    protected $fillable = [
        'frontend_id',
        'store_id',
        'customer_id',
        'customer_code',
        'customer_name',
        'phone',
        'customer_details',
        'title',
        'note_type',
        'priority',
        'source',
        'status',
        'note_date',
        'follow_up_date',
        'follow_up_staff',
        'assigned_to',
        'resolved_at',
        'resolved_by',
        'invoice_id',
        'tags',
        'author_name',
        'note',
        'is_pinned',
        'internal_comments',
        'created_by',
    ];

    protected $casts = [
        'is_pinned' => 'boolean',
        'tags' => 'array',
        'internal_comments' => 'array',
        'resolved_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
