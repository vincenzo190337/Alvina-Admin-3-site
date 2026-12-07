<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Models\BeautyBooking;
use App\Models\CustomerReview;
use App\Models\ParlourArtist;
use App\Models\ParlourSlot;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class ParlourPublicController extends Controller
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    public function availableSlots(Request $request): JsonResponse
    {
        $date = (string) $request->query('date', now()->toDateString());
        $query = ParlourSlot::where('slot_date', $date)
            ->where('is_blocked', false)
            ->whereColumn('booked_count', '<', 'capacity');

        if ($request->filled('artist_id')) {
            $query->where('artist_id', (int) $request->query('artist_id'));
        }

        return response()->json([
            'date' => $date,
            'slots' => $query->orderBy('start_time')->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
        ]);
    }

    public function storeBooking(StoreBookingRequest $request)
    {
        $data = $request->validated();
        $fee = (float) $data['service_fee'];
        $advance = (float) ($data['advance_paid'] ?? 0);

        $booking = BeautyBooking::create(array_merge($data, [
            'booking_code' => 'BP-' . strtoupper(Str::random(7)),
            'status' => 'Pending',
            'payment_status' => $advance > 0 ? ($advance >= $fee ? 'Paid' : 'Partial') : 'Pending',
            'total_amount' => $fee,
            'remaining_amount' => max(0, $fee - $advance),
            'source' => 'Website',
        ]));

        if (! empty($data['parlour_slot_id'])) {
            ParlourSlot::where('id', (int) $data['parlour_slot_id'])->increment('booked_count');
        }

        $this->notifications->sendInApp(
            'New Beauty Parlour Appointment',
            "{$booking->customer_name} booked {$booking->service_name} on {$booking->booking_date} ({$booking->time_slot})",
            'parlour',
            'admin',
            null,
            ['booking_id' => $booking->id]
        );

        return back()->with('success', "Booking {$booking->booking_code} received. Thank you!");
    }

    public function myBookings(Request $request)
    {
        $phone = trim((string) ($request->query('phone') ?? Auth::guard('customer')->user()?->phone ?? ''));
        $bookings = $phone !== ''
            ? BeautyBooking::where('customer_phone', $phone)->orderByDesc('booking_date')->get()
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
            'time_slot' => ['required', 'string', 'max:60'],
        ]);

        $booking->update($data);

        return back()->with('success', "Booking {$booking->booking_code} rescheduled.");
    }

    public function cancel(BeautyBooking $booking)
    {
        $booking->update(['status' => 'Cancelled']);

        return back()->with('success', "Booking {$booking->booking_code} cancelled.");
    }

    public function submitReview(Request $request)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1000'],
        ]);

        CustomerReview::create([
            'product_id' => null,
            'customer_id' => Auth::guard('customer')->id(),
            'customer_name' => $data['customer_name'],
            'rating' => $data['rating'],
            'comment' => $data['comment'],
            'status' => 'Pending',
        ]);

        return back()->with('success', 'Thank you! Your parlour review is queued for moderation.');
    }
}
