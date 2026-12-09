<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressTailorAssignment;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Http\Request;

class TailoringController extends Controller
{
    public function __construct(private ProductionWorkflowService $workflow) {}

    public function index()
    {
        $this->authorize('cdp.tailoring.view');
        return response()->json([
            'assignments' => CustomDressTailorAssignment::with(['tailor', 'order', 'receivings'])->latest()->get(),
        ]);
    }

    public function assign(Request $request)
    {
        $this->authorize('cdp.tailoring.assign');
        $data = $request->validate([
            'order_item_id' => ['required', 'integer', 'exists:custom_dress_order_items,id'],
            'tailor_id' => ['required', 'integer', 'exists:tailors,id'],
            'assigned_quantity' => ['required', 'integer', 'min:1'],
            'agreed_rate_per_piece' => ['nullable', 'numeric', 'min:0'],
            'expected_completion_date' => ['nullable', 'date'],
            'mark_sent_now' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $assignment = $this->workflow->assignToTailor($data, $request->user()?->id);
        return response()->json(['assignment' => $assignment], 201);
    }

    public function markSent(CustomDressTailorAssignment $assignment)
    {
        $this->authorize('cdp.tailoring.send');
        $assignment->update([
            'sent_quantity' => $assignment->assigned_quantity,
            'sent_date' => now(),
            'status' => 'In Tailoring',
        ]);
        return response()->json(['assignment' => $assignment->fresh()]);
    }

    public function receive(Request $request, CustomDressTailorAssignment $assignment)
    {
        $this->authorize('cdp.tailoring.receive');
        $data = $request->validate([
            'accepted_quantity' => ['required', 'integer', 'min:0'],
            'rejected_quantity' => ['required', 'integer', 'min:0'],
            'rejection_reason' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string'],
        ]);

        $updated = $this->workflow->receiveFromTailor($assignment->id, $data, $request->user()?->id);
        return response()->json(['assignment' => $updated]);
    }
}
