<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressCostRecord;
use App\Models\CustomDress\CustomDressOrderItem;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Http\Request;

class ProductionCostsController extends Controller
{
    public function __construct(private ProductionWorkflowService $workflow) {}

    public function index()
    {
        $this->authorize('cdp.reports.view');
        return response()->json([
            'cost_records' => CustomDressCostRecord::with(['order', 'orderItem'])->latest()->get(),
        ]);
    }

    public function updateItemCost(Request $request, CustomDressOrderItem $orderItem)
    {
        $this->authorize('cdp.order_book.edit');
        $data = $request->validate([
            'material_cost_per_piece' => ['required', 'numeric', 'min:0'],
            'accessories_cost' => ['required', 'numeric', 'min:0'],
            'other_production_cost' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $orderItem->update(['material_cost_per_piece' => $data['material_cost_per_piece']]);
        $costRecord = $this->workflow->recalculateItemCost(
            $orderItem,
            (float) $data['accessories_cost'],
            (float) $data['other_production_cost'],
            $data['notes'] ?? null
        );

        return response()->json(['cost_record' => $costRecord]);
    }
}
