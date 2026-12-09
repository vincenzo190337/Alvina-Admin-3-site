<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressProductionReceiving extends Model
{
    protected $fillable = [
        'assignment_id', 'order_id', 'order_item_id', 'karigor_id',
        'received_date', 'received_quantity', 'accepted_quantity',
        'rejected_quantity', 'condition_status', 'rejection_reason',
        'received_by', 'notes',
    ];

    protected $casts = [
        'received_date' => 'datetime',
    ];

    public function assignment()
    {
        return $this->belongsTo(CustomDressProductionAssignment::class, 'assignment_id');
    }

    public function karigor()
    {
        return $this->belongsTo(Karigor::class, 'karigor_id');
    }
}
