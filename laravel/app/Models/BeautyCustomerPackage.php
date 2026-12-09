<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautyCustomerPackage extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'record_code', 'customer_id', 'customer_name', 'customer_phone',
        'parlour_package_id', 'package_name', 'total_sessions', 'used_sessions',
        'remaining_sessions', 'purchase_price', 'purchased_at', 'expires_at',
        'deduct_policy', 'status', 'invoice_id',
    ];

    protected $casts = [
        'purchased_at' => 'date',
        'expires_at' => 'date',
        'purchase_price' => 'float',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(ParlourPackage::class, 'parlour_package_id');
    }

    public function usages(): HasMany
    {
        return $this->hasMany(BeautyPackageUsage::class, 'customer_package_id');
    }
}
