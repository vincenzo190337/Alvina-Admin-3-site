<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeautyConsultation extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'customer_id', 'customer_name', 'customer_phone', 'parlour_artist_id',
        'beauty_booking_id', 'skin_type', 'hair_type', 'allergies',
        'patch_test_result', 'contraindications', 'formula_notes', 'private_notes',
        'consent_signed', 'consultation_date', 'created_by',
    ];

    protected $casts = [
        'consent_signed' => 'boolean',
        'consultation_date' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(BeautyBooking::class, 'beauty_booking_id');
    }
}
