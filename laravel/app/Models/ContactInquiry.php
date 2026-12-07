<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactInquiry extends Model
{
    protected $fillable = ['name', 'phone', 'email', 'subject', 'message', 'status', 'admin_reply'];
}
