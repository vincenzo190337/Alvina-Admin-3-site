<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Models\BeautyBooking;
use App\Models\CustomerReview;
use App\Models\ParlourArtist;
use App\Models\ParlourBranch;
use App\Services\BeautyParlourService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use RuntimeException;

class ParlourPublicController extends Controller
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly BeautyParlourService $beauty
    ) {
    }

    public function availableSlots(Request $request): JsonResponse
    {
        $date = (string) $request->query('date', now()->toDateString());
        $branch = ParlourBranch::where('is_active', true)->orderBy('id')->first();
        $branchId = (string) ($request->query('branch_id') ?: ($branch?->frontend_id ?: 'branch-1'));

        $computed = $this->beauty->computeSlots([
            'branchId' => $branchId,
            'date' => $date,
            'durationMinutes' => (int) $request->query('duration_minutes', 60),
            'bufferMinutes' => (int) $request->query('buffer_minutes', 15),
            'staffId' => $request->query('artist_id'),
        ]);

        return response()->json([
            'date' => $date,
            'dateStatus' => $computed['dateStatus'] ?? 'open',
            'slots' => $computed['slots'] ?? [],
            'artists' => ParlourArtist::where('is_active', true)->get(),
        ]);
    }

    public function storeBooking(StoreBookingRequest $request)
    {
        $data = $request->validated();

        try {
            $booking = $this->beauty->createBooking([
                'branchId' => $request->input('branch_id'),
                'date' => $data['booking_date'],
                'startTime' => $data['time_slot'],
                'customerId' => Auth::guard('customer')->id(),
                'customerName' => $data['customer_name'],
                'customerPhone' => $data['customer_phone'],
                'customerEmail' => $request->input('customer_email'),
                'bookingType' => ! empty($data['parlour_package_id']) ? 'package' : 'service',
                'packageId' => $data['parlour_package_id'] ?? null,
                'serviceIds' => ! empty($data['parlour_service_id']) ? [(string) $data['parlour_service_id']] : [],
                'service_name' => $data['service_name'] ?? null,
                'preferredStaffId' => $data['parlour_artist_id'] ?? 'any',
                'paidAmount' => (float) ($data['advance_paid'] ?? 0),
                'paymentMethod' => $request->input('payment_method', 'Pay at Parlour'),
                'referenceTrxId' => $request->input('reference_trx_id'),
                'specialNotes' => $data['special_notes'] ?? null,
                'source' => 'Website',
                'serviceLocation' => 'in_parlour',
            ], false, $data['customer_name']);

            $this->notifications->sendInApp(
                'New Beauty Parlour Appointment',
                "{$booking->customer_name} booked {$booking->service_name} on {$booking->booking_date?->toDateString()} ({$booking->time_slot})",
                'parlour',
                'admin',
                null,
                ['booking_id' => $booking->id]
            );

            return back()->with('success', "Booking {$booking->booking_code} confirmed/received. Please visit ALVINA Beauty Parlour on time.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()])->withInput();
        }
    }

    public function myBookings(Request $request)
    {
        $phone = trim((string) ($request->query('phone') ?? Auth::guard('customer')->user()?->phone ?? ''));
        $bookings = $phone !== ''
            ? BeautyBooking::where('customer_phone', 'like', '%' . substr(preg_replace('/\D/', '', $phone), -10))->orderByDesc('booking_date')->get()
            : collect();

        return view('storefront.parlour-my-bookings', [
            'phone' => $phone,
            'bookings' => $bookings,
        ]);
    }

    public function reschedule(Request $request, BeautyBooking $booking)
    {
        $data = $request->validate([
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:20'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
        ]);

        try {
            $this->beauty->handleCustomerReschedule((string) $booking->id, [
                'date' => $data['booking_date'],
                'startTime' => $data['time_slot'],
                'customerPhone' => $data['customer_phone'] ?? $booking->customer_phone,
            ]);

            return back()->with('success', "Booking {$booking->booking_code} rescheduled.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()]);
        }
    }

    public function cancel(Request $request, BeautyBooking $booking)
    {
        try {
            $this->beauty->handleCustomerCancel((string) $booking->id, [
                'customerPhone' => $request->input('customer_phone', $booking->customer_phone),
                'reason' => $request->input('reason', 'Cancelled by customer'),
            ]);

            return back()->with('success', "Booking {$booking->booking_code} cancelled.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()]);
        }
    }

    public function submitReview(Request $request)
    {
        $data = $request->validate([
            'parlour_service_id' => ['nullable', 'integer', 'exists:parlour_services,id'],
            'customer_name' => ['required', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1000'],
        ]);

        CustomerReview::create([
            'frontend_id' => 'brev-' . strtolower(Str::random(10)),
            'division' => 'Beauty Parlour',
            'review_source' => 'beauty_service',
            'product_id' => null,
            'parlour_service_id' => $data['parlour_service_id'] ?? null,
            'customer_id' => Auth::guard('customer')->id(),
            'customer_name' => $data['customer_name'],
            'rating' => $data['rating'],
            'comment' => $data['comment'],
            'status' => 'Pending',
            'review_date' => now()->toDateString(),
        ]);

        return back()->with('success', 'Thank you! Your parlour review is queued for moderation.');
    }
}
