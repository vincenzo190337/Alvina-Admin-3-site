<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressOrder;
use App\Services\CustomDress\CourierBridgeService;
use Illuminate\Http\Request;

class ReadyToShipController extends Controller
{
    public function __construct(private CourierBridgeService $courierBridge) {}

    public function index()
    {
        $this->authorize('cdp.order_book.view');
        $orders = CustomDressOrder::with(['items', 'invoices'])
            ->where('status', '!=', 'Cancelled')
            ->where(function ($q) {
                $q->whereNotNull('latest_invoice_id')
                  ->orWhere('courier_status', '!=', 'Not Booked');
            })
            ->latest()
            ->get();

        return response()->json(['orders' => $orders]);
    }

    public function book(Request $request)
    {
        $this->authorize('cdp.courier.book');
        $data = $request->validate([
            'order_id' => ['required', 'integer', 'exists:custom_dress_orders,id'],
            'courier_name' => ['required', 'string', 'max:120'],
            'tracking_number' => ['nullable', 'string', 'max:120'],
        ]);

        $order = $this->courierBridge->bookCourier((int) $data['order_id'], $data, $request->user()?->id);
        return response()->json(['order' => $order]);
    }

    public function dispatchOrder(Request $request)
    {
        $this->authorize('cdp.courier.book');
        $data = $request->validate([
            'order_id' => ['required', 'integer', 'exists:custom_dress_orders,id'],
        ]);

        $order = $this->courierBridge->markDispatched((int) $data['order_id'], $request->user()?->id);
        return response()->json(['order' => $order]);
    }
}
