<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeautyBooking;
use App\Models\CustomerReview;
use App\Models\ParlourService;
use App\Services\AuditLogService;
use App\Services\BeautyBillingService;
use App\Services\BeautyFacilityCareService;
use App\Services\BeautyInventoryService;
use App\Services\BeautyParlourSerializer;
use App\Services\BeautyParlourService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class BeautyParlourController extends Controller
{
    public function __construct(
        private readonly BeautyParlourService $beauty,
        private readonly AuditLogService $audit,
        private readonly BeautyBillingService $billing,
        private readonly BeautyInventoryService $inventory,
        private readonly BeautyFacilityCareService $facility
    ) {
    }

    public function index(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            ...BeautyParlourSerializer::fullBootstrapPayload(),
        ]);
    }

    public function storefrontBootstrap(): JsonResponse
    {
        return response()->json(BeautyParlourSerializer::storefrontBootstrap());
    }

    public function slots(Request $request): JsonResponse
    {
        $serviceIdsRaw = (string) $request->query('serviceIds', '');
        $serviceIds = $serviceIdsRaw !== '' ? array_values(array_filter(explode(',', $serviceIdsRaw))) : [];

        return response()->json($this->beauty->computeSlots([
            'branchId' => (string) $request->query('branchId', ''),
            'date' => (string) $request->query('date', now()->toDateString()),
            'durationMinutes' => (int) $request->query('durationMinutes', 60),
            'bufferMinutes' => (int) $request->query('bufferMinutes', 15),
            'staffId' => $request->query('staffId'),
            'serviceIds' => $serviceIds,
            'excludeBookingId' => $request->query('excludeBookingId'),
        ]));
    }

    public function storePublicBooking(Request $request): JsonResponse
    {
        try {
            $booking = $this->beauty->createBooking($request->all(), false, (string) $request->input('customerName', 'Customer'));

            return response()->json([
                'ok' => true,
                'booking' => BeautyParlourSerializer::bookingToFrontend($booking),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function myBookings(Request $request): JsonResponse
    {
        $phone = trim((string) $request->query('phone', ''));
        $customerId = trim((string) $request->query('customerId', ''));
        $bookingNumber = strtoupper(trim((string) $request->query('bookingNumber', '')));

        if ($phone === '' && $customerId === '' && $bookingNumber === '') {
            return response()->json(['ok' => true, 'bookings' => []]);
        }

        $query = BeautyBooking::query()->orderByDesc('booking_date')->orderByDesc('id');
        $query->where(function ($q) use ($phone, $customerId, $bookingNumber): void {
            if ($phone !== '') {
                $digits = preg_replace('/\D/', '', $phone);
                $tail = strlen($digits) >= 10 ? substr($digits, -10) : $phone;
                $q->orWhere('customer_phone', 'like', '%' . $tail);
            }
            if ($customerId !== '') {
                $q->orWhere('customer_ref_id', $customerId);
                if (is_numeric($customerId)) {
                    $q->orWhere('customer_id', (int) $customerId);
                }
            }
            if ($bookingNumber !== '') {
                $q->orWhere('booking_code', $bookingNumber);
            }
        });

        return response()->json([
            'ok' => true,
            'bookings' => $query->take(50)->get()->map(fn (BeautyBooking $b) => BeautyParlourSerializer::bookingToFrontend($b))->values(),
        ]);
    }

    public function customerReschedule(Request $request, string $booking): JsonResponse
    {
        try {
            $updated = $this->beauty->handleCustomerReschedule($booking, $request->all());

            return response()->json([
                'ok' => true,
                'booking' => BeautyParlourSerializer::bookingToFrontend($updated),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function customerCancel(Request $request, string $booking): JsonResponse
    {
        try {
            $updated = $this->beauty->handleCustomerCancel($booking, $request->all());

            return response()->json([
                'ok' => true,
                'booking' => BeautyParlourSerializer::bookingToFrontend($updated),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function storePublicReview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'beautyServiceId' => ['nullable', 'string', 'max:80'],
            'beautyBookingId' => ['nullable', 'string', 'max:80'],
            'beautyBookingNumber' => ['nullable', 'string', 'max:60'],
            'customerId' => ['nullable', 'string', 'max:80'],
            'customerPhone' => ['nullable', 'string', 'max:40'],
            'customerName' => ['nullable', 'string', 'max:120'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:200'],
            'comment' => ['required', 'string', 'max:1500'],
        ]);

        $srvId = trim((string) ($data['beautyServiceId'] ?? ''));
        $service = $srvId !== ''
            ? ParlourService::where('frontend_id', $srvId)->when(is_numeric($srvId), fn ($q) => $q->orWhere('id', (int) $srvId))->first()
            : null;

        $review = CustomerReview::create([
            'frontend_id' => 'brev-' . strtolower(Str::random(10)),
            'division' => 'Beauty Parlour',
            'review_source' => 'beauty_service',
            'product_id' => null,
            'parlour_service_id' => $service?->id,
            'beauty_service_ref_id' => $srvId ?: null,
            'beauty_booking_id' => $data['beautyBookingId'] ?? null,
            'beauty_booking_number' => $data['beautyBookingNumber'] ?? null,
            'customer_id' => is_numeric($data['customerId'] ?? null) ? (int) $data['customerId'] : null,
            'customer_name' => trim((string) ($data['customerName'] ?? $data['customer_name'] ?? 'Guest')),
            'customer_phone' => $data['customerPhone'] ?? null,
            'rating' => (int) $data['rating'],
            'title' => $data['title'] ?? null,
            'comment' => trim($data['comment']),
            'status' => 'Pending',
            'verified_purchase' => ! empty($data['beautyBookingNumber']),
            'review_date' => now()->toDateString(),
        ]);

        return response()->json([
            'ok' => true,
            'review' => BeautyParlourSerializer::reviewToFrontend($review->load('parlourService')),
        ], 201);
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $booking = $this->beauty->createBooking($request->all(), true, $actor);
            $this->audit->record('beauty', 'Create Beauty Booking', BeautyBooking::class, $booking->id, ['booking_code' => $booking->booking_code], $request);

            return response()->json([
                'ok' => true,
                'booking' => BeautyParlourSerializer::bookingToFrontend($booking),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function bookingAction(Request $request, string $booking): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $updated = $this->beauty->handleAdminAction($booking, $request->all(), $actor);
            $this->audit->record('beauty', 'Beauty Booking Action', BeautyBooking::class, $updated->id, ['action' => $request->input('action')], $request);

            return response()->json([
                'ok' => true,
                'booking' => BeautyParlourSerializer::bookingToFrontend($updated),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function toggleSlotBlock(Request $request): JsonResponse
    {
        try {
            $branch = $this->beauty->toggleBranchBlockedSlot($request->all());
            $this->audit->record('beauty', 'Toggle Blocked Slot', null, $branch->id, $request->only(['op', 'date', 'startTime', 'endTime']), $request);

            return response()->json([
                'ok' => true,
                'branch' => BeautyParlourSerializer::branchToFrontend($branch),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function reviewAction(Request $request, string $review): JsonResponse
    {
        try {
            $updated = $this->beauty->handleReviewAction($review, $request->all());
            $this->audit->record('beauty', 'Beauty Review Action', CustomerReview::class, $review, ['action' => $request->input('action')], $request);

            return response()->json([
                'ok' => true,
                'review' => $updated ? BeautyParlourSerializer::reviewToFrontend($updated) : null,
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveCatalogCollection(Request $request): JsonResponse
    {
        $actor = $request->user()?->name ?? 'Admin';
        $payload = $request->all();
        $this->beauty->applyPatchCollection($payload, $actor);
        $this->audit->record('beauty', 'Update Beauty Parlour Catalog', null, null, ['keys' => array_keys($payload)], $request);

        return response()->json([
            'ok' => true,
            ...BeautyParlourSerializer::fullBootstrapPayload(),
        ]);
    }

    public function dashboard(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'kpis' => $this->beauty->dashboardSummary(),
            'inventory' => $this->inventory->summary(),
            'facility' => $this->facility->overview(),
        ]);
    }

    public function createInvoice(Request $request): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $invoice = $this->billing->createInvoice($request->all(), $actor);
            $this->audit->record('beauty', 'Create Beauty Invoice', null, $invoice->id, ['invoice_no' => $invoice->invoice_no], $request);

            return response()->json(['ok' => true, 'invoice' => $invoice], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function collectInvoicePayment(Request $request, int $invoice): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $payment = $this->billing->collectPayment($invoice, $request->all(), $actor);

            return response()->json(['ok' => true, 'payment' => $payment]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function refundInvoice(Request $request, int $invoice): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $refund = $this->billing->processRefund(
                $invoice,
                (float) $request->input('amount', 0),
                (string) $request->input('method', 'Cash'),
                (string) $request->input('reason', 'Customer refund'),
                $actor
            );

            return response()->json(['ok' => true, 'refund' => $refund]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function adjustStock(Request $request): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $product = $this->inventory->adjustStock(
                (int) $request->input('product_id'),
                (int) $request->input('quantity_delta'),
                (string) $request->input('type', 'Beauty Stock Adjustment'),
                $actor,
                $request->input('notes')
            );

            return response()->json(['ok' => true, 'product' => $product]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function facilityCareSummary(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'overview' => $this->facility->overview(),
        ]);
    }

    public function storeFacilityCare(Request $request): JsonResponse
    {
        try {
            $actor = $request->user()?->name ?? 'Admin';
            $record = $this->facility->createRecord((string) $request->input('record_kind', 'cleaning_task'), $request->all(), $actor);

            return response()->json(['ok' => true, 'record' => $record], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }
}
