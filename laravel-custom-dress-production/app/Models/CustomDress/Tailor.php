<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class Tailor extends Model
{
    protected $fillable = [
        'tailor_code', 'name', 'phone', 'shop_or_location', 'specialty',
        'default_rate_per_piece', 'bkash_number', 'status', 'notes',
    ];

    protected $casts = [
        'default_rate_per_piece' => 'decimal:2',
    ];

    public function assignments()
    {
        return $this->hasMany(CustomDressTailorAssignment::class, 'tailor_id');
    }

    public function receivings()
    {
        return $this->hasMany(CustomDressTailorReceiving::class, 'tailor_id');
    }

    public function payments()
    {
        return $this->hasMany(TailorPayment::class, 'tailor_id');
    }
}
