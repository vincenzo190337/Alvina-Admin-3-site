<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BeautyInvoiceItem extends Model
{
    protected $fillable = [
        'beauty_invoice_id', 'item_type', 'reference_id', 'title',
        'parlour_artist_id', 'quantity', 'unit_price', 'discount_amount', 'line_total',
    ];

    protected $casts = [
        'quantity' => 'float',
        'unit_price' => 'float',
        'discount_amount' => 'float',
        'line_total' => 'float',
    ];

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(BeautyInvoice::class, 'beauty_invoice_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(ParlourArtist::class, 'parlour_artist_id');
    }
}
