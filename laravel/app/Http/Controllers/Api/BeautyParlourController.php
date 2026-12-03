<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeautyBooking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BeautyParlourController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BeautyBooking::query()->orderBy('booking_date');
        if ($request->filled('status')) {
            $query->where('status', (string) $request->input('status'));
        }

        return response()->json($query->paginate(30));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'service_name' => ['required', 'string', 'max:160'],
            'specialist_name' => ['nullable', 'string', 'max:100'],
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:40'],
            'service_fee' => ['required', 'numeric', 'min:0'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
        ]);

        $booking = BeautyBooking::create(array_merge($data, [
            'booking_code' => 'BP-' . strtoupper(Str::random(7)),
            'status' => 'Confirmed',
        ]));

        return response()->json(['ok' => true, 'booking' => $booking], 201);
    }
}
