<?php

namespace App\Models\CustomDress;

use Illuminate\Database\Eloquent\Model;

class TailorPayment extends Model
{
    protected $fillable = [
        'payment_code', 'tailor_id', 'payment_date', 'pieces_covered',
        'amount', 'payment_method', 'bank_mfs_account_id', 'reference_no',
        'idempotency_key', 'finance_expense_id', 'notes', 'paid_by',
    ];

    protected $casts = [
        'payment_date' => 'datetime',
        'amount' => 'decimal:2',
    ];

    public function tailor()
    {
        return $this->belongsTo(Tailor::class, 'tailor_id');
    }
}
