<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Store extends Model
{
    protected $fillable = [
        'code',
        'name',
        'type',
        'phone',
        'address',
        'currency',
        'is_default',
        'brand_colors',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'brand_colors' => 'array',
    ];

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function outgoingTransfers(): HasMany
    {
        return $this->hasMany(StoreTransfer::class, 'from_store_id');
    }

    public function incomingTransfers(): HasMany
    {
        return $this->hasMany(StoreTransfer::class, 'to_store_id');
    }

    public function pickupRequests(): HasMany
    {
        return $this->hasMany(CourierPickupRequest::class);
    }

    public function staffShifts(): HasMany
    {
        return $this->hasMany(StaffShift::class);
    }

    public function cashierSessions(): HasMany
    {
        return $this->hasMany(CashierSession::class);
    }

    public function courierManifests(): HasMany
    {
        return $this->hasMany(CourierManifest::class);
    }

    public function cashMovements(): HasMany
    {
        return $this->hasMany(CashMovement::class);
    }
}
