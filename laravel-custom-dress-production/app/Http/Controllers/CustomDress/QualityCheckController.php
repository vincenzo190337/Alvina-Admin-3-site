<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressQualityCheck;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Http\Request;

class QualityCheckController extends Controller
{
    public function __construct(private ProductionWorkflowService $workflow) {}

    public function index()
    {
        $this->authorize('cdp.qc.view');
        return response()->json([
            'quality_checks' => CustomDressQualityCheck::with(['order', 'orderItem'])->latest()->get(),
        ]);
    }

    public function store(Request $request)
    {
        $this->authorize('cdp.qc.perform');
        $data = $request->validate([
            'order_item_id' => ['required', 'integer', 'exists:custom_dress_order_items,id'],
            'passed_quantity' => ['required', 'integer', 'min:0'],
            'failed_quantity' => ['required', 'integer', 'min:0'],
            'checklist' => ['required', 'array'],
            'issue_photos' => ['nullable', 'array'],
            'rework_destination' => ['nullable', 'in:Karigor,Tailor,Rework'],
            'notes' => ['nullable', 'string'],
        ]);

        $qc = $this->workflow->performQualityCheck($data, $request->user()?->id);
        return response()->json(['quality_check' => $qc], 201);
    }
}
