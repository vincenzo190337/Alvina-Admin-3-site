<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class CustomDressProductionAssignment extends Model
{
    protected $fillable = [
        'assignment_code', 'order_id', 'order_item_id', 'karigor_id',
        'design_code', 'design_name', 'assigned_quantity', 'sent_quantity',
        'accepted_quantity', 'rejected_quantity', 'pending_quantity',
        'agreed_rate_per_piece', 'payable_earned', 'assigned_date',
        'sent_date', 'expected_completion_date', 'status', 'notes', 'created_by',
    ];

    protected $casts = [
        'agreed_rate_per_piece' => 'decimal:2',
        'payable_earned' => 'decimal:2',
        'assigned_date' => 'date',
        'sent_date' => 'datetime',
        'expected_completion_date' => 'date',
    ];

    public function order()
    {
        return $this->belongsTo(CustomDressOrder::class, 'order_id');
    }

    public function orderItem()
    {
        return $this->belongsTo(CustomDressOrderItem::class, 'order_item_id');
    }

    public function karigor()
    {
        return $this->belongsTo(Karigor::class, 'karigor_id');
    }

    public function receivings()
    {
        return $this->hasMany(CustomDressProductionReceiving::class, 'assignment_id');
    }
}
