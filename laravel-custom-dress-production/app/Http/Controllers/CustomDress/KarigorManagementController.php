<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\Karigor;
use App\Services\CustomDress\FinanceLedgerService;
use Illuminate\Http\Request;

class KarigorManagementController extends Controller
{
    public function __construct(private FinanceLedgerService $ledger) {}

    public function index()
    {
        $this->authorize('cdp.karigor.payments.view');
        $karigors = Karigor::with(['assignments', 'payments'])->get()->map(function ($k) {
            $earned = (float) $k->assignments->where('status', '!=', 'Cancelled')->sum('payable_earned');
            $paid = (float) $k->payments->sum('amount');
            $k->setAttribute('payable_earned', $earned);
            $k->setAttribute('total_paid', $paid);
            $k->setAttribute('due_balance', max(0, $earned - $paid));
            return $k;
        });

        return response()->json(['karigors' => $karigors]);
    }

    public function store(Request $request)
    {
        $this->authorize('cdp.production.assign_karigor');
        $data = $request->validate([
            'id' => ['nullable', 'integer', 'exists:karigors,id'],
            'karigor_code' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:25'],
            'address' => ['nullable', 'string'],
            'specialty' => ['required', 'string', 'max:80'],
            'default_rate_per_piece' => ['required', 'numeric', 'min:0'],
            'bkash_number' => ['nullable', 'string', 'max:25'],
            'nagad_number' => ['nullable', 'string', 'max:25'],
            'status' => ['nullable', 'in:Active,Inactive'],
        ]);

        $karigor = Karigor::updateOrCreate(['id' => $data['id'] ?? null], $data);
        return response()->json(['karigor' => $karigor], 201);
    }

    public function recordPayment(Request $request, Karigor $karigor)
    {
        $this->authorize('cdp.karigor.payments.record');
        $data = $request->validate([
            'pieces_covered' => ['nullable', 'integer', 'min:0'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', 'string', 'max:50'],
            'bank_mfs_account_id' => ['nullable', 'integer'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment = $this->ledger->recordKarigorPayment($karigor->id, $data, $request->user()?->id);
        return response()->json(['payment' => $payment], 201);
    }
}
