<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'parlour_service_id' => ['nullable', 'integer', 'exists:parlour_services,id'],
            'parlour_package_id' => ['nullable', 'integer', 'exists:parlour_packages,id'],
            'parlour_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'parlour_slot_id' => ['nullable', 'integer', 'exists:parlour_slots,id'],
            'service_name' => ['required', 'string', 'max:160'],
            'specialist_name' => ['nullable', 'string', 'max:100'],
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:40'],
            'service_fee' => ['required', 'numeric', 'min:0'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
            'special_notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
