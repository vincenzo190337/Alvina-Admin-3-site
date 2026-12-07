<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreTransfer extends Model
{
    protected $fillable = [
        'transfer_no',
        'from_store_id',
        'to_store_id',
        'items',
        'status',
        'created_by',
        'notes',
    ];

    protected $casts = [
        'items' => 'array',
    ];

    public function fromStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'from_store_id');
    }

    public function toStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'to_store_id');
    }
}
