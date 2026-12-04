<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OtpRecord extends Model
{
    protected $fillable = [
        'phone',
        'purpose',
        'otp_hash',
        'attempts',
        'max_attempts',
        'resend_available_at',
        'expires_at',
        'verified_at',
        'ip_address',
    ];

    protected $hidden = ['otp_hash'];

    protected $casts = [
        'resend_available_at' => 'datetime',
        'expires_at' => 'datetime',
        'verified_at' => 'datetime',
    ];
}
