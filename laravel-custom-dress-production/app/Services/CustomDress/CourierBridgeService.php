<?php

namespace App\Services\CustomDress;

use App\Models\CustomDress\CustomDressOrder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CourierBridgeService
{
    public function bookCourier(int $orderId, array $payload, ?int $userId = null): CustomDressOrder
    {
        return DB::transaction(function () use ($orderId, $payload, $userId) {
            $order = CustomDressOrder::lockForUpdate()->findOrFail($orderId);

            if (empty($order->latest_invoice_id)) {
                throw ValidationException::withMessages([
                    'order_id' => 'Generate Final Invoice before booking courier shipment.',
                ]);
            }

            if (empty(trim((string) $order->confirmed_full_address))) {
                throw ValidationException::withMessages([
                    'confirmed_full_address' => 'Customer delivery address must be confirmed before courier booking.',
                ]);
            }

            $tracking = trim((string) ($payload['tracking_number'] ?? ''));
            if ($tracking === '') {
                $tracking = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $payload['courier_name']), 0, 3))
                    . '-' . now()->format('ymd') . '-' . random_int(1000, 9999);
            }

            $order->update([
                'courier_name' => $payload['courier_name'],
                'courier_tracking_number' => $tracking,
                'courier_status' => 'Booked',
                'status' => 'Booked in Courier',
                'updated_by' => $userId,
            ]);

            if ($order->linked_order_id && class_exists(\App\Models\Order::class)) {
                \App\Models\Order::where('id', $order->linked_order_id)->update([
                    'courier_service' => $payload['courier_name'],
                    'tracking_number' => $tracking,
                    'courier_status' => 'Booked',
                ]);
            }

            return $order->fresh(['items', 'invoices']);
        });
    }

    public function markDispatched(int $orderId, ?int $userId = null): CustomDressOrder
    {
        return DB::transaction(function () use ($orderId, $userId) {
            $order = CustomDressOrder::lockForUpdate()->findOrFail($orderId);

            if ($order->courier_status === 'Not Booked') {
                throw ValidationException::withMessages([
                    'courier_status' => 'Book a courier before marking order Dispatched.',
                ]);
            }

            // Never auto-mark Delivered — stop at Dispatched / Handed Over
            $order->update([
                'courier_status' => 'In Transit',
                'status' => 'Dispatched',
                'updated_by' => $userId,
            ]);

            return $order->fresh(['items', 'invoices']);
        });
    }
}
