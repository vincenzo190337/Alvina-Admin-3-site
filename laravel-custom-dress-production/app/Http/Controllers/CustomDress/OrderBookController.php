<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomDress\StoreCustomDressOrderRequest;
use App\Models\CustomDress\CustomDressOrder;
use App\Services\CustomDress\GoogleSheetImportService;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Http\Request;

class OrderBookController extends Controller
{
    public function __construct(
        private ProductionWorkflowService $workflow,
        private GoogleSheetImportService $importer,
    ) {}

    public function index(Request $request)
    {
        $this->authorize('cdp.order_book.view');

        $query = CustomDressOrder::with('items')
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('order_source'), fn ($q) => $q->where('order_source', $request->string('order_source')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = '%' . trim((string) $request->string('search')) . '%';
                $q->where(fn ($sub) => $sub->where('order_code', 'like', $s)
                    ->orWhere('customer_name', 'like', $s)
                    ->orWhere('customer_phone', 'like', $s));
            })
            ->latest('order_date')
            ->paginate(30);

        return response()->json($query);
    }

    public function store(StoreCustomDressOrderRequest $request)
    {
        $order = $this->workflow->upsertOrder($request->validated(), $request->user()?->id);
        return response()->json(['order' => $order], 201);
    }

    public function duplicate(Request $request, CustomDressOrder $order)
    {
        $this->authorize('cdp.order_book.create');

        $clonePayload = [
            'order_date' => now()->toDateString(),
            'order_source' => $order->order_source,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'confirmed_full_address' => $order->confirmed_full_address,
            'delivery_zone' => $order->delivery_zone,
            'priority' => $order->priority,
            'discount_amount' => $order->discount_amount,
            'advance_paid' => 0,
            'delivery_charge' => $order->delivery_charge,
            'items' => $order->items->map(fn ($i) => [
                'design_id' => $i->design_id,
                'design_code' => $i->design_code,
                'design_name' => $i->design_name,
                'quantity' => $i->quantity,
                'dress_size' => $i->dress_size,
                'pant_size' => $i->pant_size,
                'pant_length' => $i->pant_length,
                'unit_price' => $i->unit_price,
            ])->toArray(),
        ];

        $clone = $this->workflow->upsertOrder($clonePayload, $request->user()?->id);
        return response()->json(['order' => $clone], 201);
    }

    public function cancel(Request $request, CustomDressOrder $order)
    {
        $this->authorize('cdp.order_book.delete');
        $order->update(['status' => 'Cancelled', 'updated_by' => $request->user()?->id]);
        return response()->json(['order' => $order->fresh()]);
    }

    public function import(Request $request)
    {
        $this->authorize('cdp.order_book.import');
        $validated = $request->validate([
            'file_name' => ['required', 'string', 'max:255'],
            'rows' => ['required', 'array', 'min:1'],
        ]);

        $result = $this->importer->importRows($validated['file_name'], $validated['rows'], $request->user()?->id);
        return response()->json($result, 201);
    }
}
