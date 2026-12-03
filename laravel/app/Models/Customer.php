<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    protected $fillable = [
        'customer_code',
        'name',
        'phone',
        'email',
        'address',
        'district',
        'area',
        'segment',
        'risk_level',
        'is_blacklisted',
        'total_orders',
        'delivered_count',
        'cancelled_count',
        'total_spent',
    ];

    protected $casts = [
        'is_blacklisted' => 'boolean',
    ];

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
