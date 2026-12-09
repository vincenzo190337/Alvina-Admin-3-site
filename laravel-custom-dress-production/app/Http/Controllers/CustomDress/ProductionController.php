<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressProductionAssignment;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Http\Request;

class ProductionController extends Controller
{
    public function __construct(private ProductionWorkflowService $workflow) {}

    public function index()
    {
        $this->authorize('cdp.production.view');
        return response()->json([
            'assignments' => CustomDressProductionAssignment::with(['karigor', 'order', 'receivings'])->latest()->get(),
        ]);
    }

    public function assign(Request $request)
    {
        $this->authorize('cdp.production.assign_karigor');
        $data = $request->validate([
            'order_item_id' => ['required', 'integer', 'exists:custom_dress_order_items,id'],
            'karigor_id' => ['required', 'integer', 'exists:karigors,id'],
            'assigned_quantity' => ['required', 'integer', 'min:1'],
            'agreed_rate_per_piece' => ['nullable', 'numeric', 'min:0'],
            'expected_completion_date' => ['nullable', 'date'],
            'mark_sent_now' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $assignment = $this->workflow->assignToKarigor($data, $request->user()?->id);
        return response()->json(['assignment' => $assignment], 201);
    }

    public function markSent(CustomDressProductionAssignment $assignment)
    {
        $this->authorize('cdp.production.send_work');
        $assignment->update([
            'sent_quantity' => $assignment->assigned_quantity,
            'sent_date' => now(),
            'status' => 'In Production',
        ]);
        return response()->json(['assignment' => $assignment->fresh()]);
    }

    public function receive(Request $request, CustomDressProductionAssignment $assignment)
    {
        $this->authorize('cdp.production.receive_work');
        $data = $request->validate([
            'accepted_quantity' => ['required', 'integer', 'min:0'],
            'rejected_quantity' => ['required', 'integer', 'min:0'],
            'rejection_reason' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string'],
        ]);

        $updated = $this->workflow->receiveFromKarigor($assignment->id, $data, $request->user()?->id);
        return response()->json(['assignment' => $updated]);
    }
}
