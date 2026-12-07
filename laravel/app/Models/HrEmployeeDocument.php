<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HrEmployeeDocument extends Model
{
    protected $fillable = [
        'frontend_id',
        'staff_id',
        'staff_name',
        'category',
        'title',
        'description',
        'issue_date',
        'file_name',
        'file_data_url',
        'file_size_label',
        'expiry_date',
        'visibility',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_relation',
        'notes',
        'uploaded_by',
        'uploaded_at',
    ];

    protected $casts = [
        'staff_id' => 'integer',
    ];
}
