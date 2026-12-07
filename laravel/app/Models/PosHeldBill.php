<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PosHeldBill extends Model
{
    protected $fillable = [
        'bill_ref',
        'store_id',
        'staff_user_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'items',
        'discount',
        'note',
        'status',
    ];

    protected $casts = [
        'items' => 'array',
        'discount' => 'decimal:2',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function staffUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'staff_user_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
