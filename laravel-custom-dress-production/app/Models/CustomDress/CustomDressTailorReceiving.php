<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressTailorReceiving extends Model
{
    protected $fillable = [
        'assignment_id', 'order_id', 'order_item_id', 'tailor_id',
        'received_date', 'received_quantity', 'accepted_quantity',
        'rejected_quantity', 'condition_status', 'rejection_reason',
        'received_by', 'notes',
    ];

    protected $casts = [
        'received_date' => 'datetime',
    ];

    public function assignment()
    {
        return $this->belongsTo(CustomDressTailorAssignment::class, 'assignment_id');
    }

    public function tailor()
    {
        return $this->belongsTo(Tailor::class, 'tailor_id');
    }
}
