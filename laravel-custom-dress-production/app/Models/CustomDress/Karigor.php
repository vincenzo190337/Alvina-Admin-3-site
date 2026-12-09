<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class Karigor extends Model
{
    protected $fillable = [
        'karigor_code', 'name', 'phone', 'address', 'specialty',
        'default_rate_per_piece', 'bkash_number', 'nagad_number',
        'bank_account', 'status', 'notes',
    ];

    protected $casts = [
        'default_rate_per_piece' => 'decimal:2',
    ];

    public function assignments()
    {
        return $this->hasMany(CustomDressProductionAssignment::class, 'karigor_id');
    }

    public function receivings()
    {
        return $this->hasMany(CustomDressProductionReceiving::class, 'karigor_id');
    }

    public function payments()
    {
        return $this->hasMany(KarigorPayment::class, 'karigor_id');
    }
}
