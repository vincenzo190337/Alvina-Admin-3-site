<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomDress\GenerateFinalInvoiceRequest;
use App\Models\CustomDress\CustomDressInvoice;
use App\Services\CustomDress\AutomaticBillingService;

class AutomaticBillingController extends Controller
{
    public function __construct(private AutomaticBillingService $billing) {}

    public function index()
    {
        $this->authorize('cdp.billing.generate');
        return response()->json([
            'invoices' => CustomDressInvoice::with('order')->latest()->get(),
        ]);
    }

    public function generate(GenerateFinalInvoiceRequest $request)
    {
        $invoice = $this->billing->generateFinalInvoice($request->validated(), $request->user()?->id);
        return response()->json(['invoice' => $invoice], 201);
    }
}
