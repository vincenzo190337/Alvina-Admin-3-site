<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MediaRecord extends Model
{
    protected $fillable = [
        'name',
        'original_name',
        'filename',
        'folder',
        'mime_type',
        'size_bytes',
        'url',
        'uploaded_by',
    ];
}
