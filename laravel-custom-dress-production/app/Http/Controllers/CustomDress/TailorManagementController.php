<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\Tailor;
use App\Services\CustomDress\FinanceLedgerService;
use Illuminate\Http\Request;

class TailorManagementController extends Controller
{
    public function __construct(private FinanceLedgerService $ledger) {}

    public function index()
    {
        $this->authorize('cdp.tailor.payments.view');
        $tailors = Tailor::with(['assignments', 'payments'])->get()->map(function ($t) {
            $earned = (float) $t->assignments->where('status', '!=', 'Cancelled')->sum('payable_earned');
            $paid = (float) $t->payments->sum('amount');
            $t->setAttribute('payable_earned', $earned);
            $t->setAttribute('total_paid', $paid);
            $t->setAttribute('due_balance', max(0, $earned - $paid));
            return $t;
        });

        return response()->json(['tailors' => $tailors]);
    }

    public function store(Request $request)
    {
        $this->authorize('cdp.tailoring.assign');
        $data = $request->validate([
            'id' => ['nullable', 'integer', 'exists:tailors,id'],
            'tailor_code' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:25'],
            'shop_or_location' => ['nullable', 'string', 'max:200'],
            'specialty' => ['nullable', 'string', 'max:120'],
            'default_rate_per_piece' => ['required', 'numeric', 'min:0'],
            'bkash_number' => ['nullable', 'string', 'max:25'],
            'status' => ['nullable', 'in:Active,Inactive'],
        ]);

        $tailor = Tailor::updateOrCreate(['id' => $data['id'] ?? null], $data);
        return response()->json(['tailor' => $tailor], 201);
    }

    public function recordPayment(Request $request, Tailor $tailor)
    {
        $this->authorize('cdp.tailor.payments.record');
        $data = $request->validate([
            'pieces_covered' => ['nullable', 'integer', 'min:0'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', 'string', 'max:50'],
            'bank_mfs_account_id' => ['nullable', 'integer'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment = $this->ledger->recordTailorPayment($tailor->id, $data, $request->user()?->id);
        return response()->json(['payment' => $payment], 201);
    }
}
