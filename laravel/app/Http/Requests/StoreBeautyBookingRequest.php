<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBeautyBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'customer_email' => ['nullable', 'email', 'max:180'],
            'parlour_service_id' => ['nullable', 'integer', 'exists:parlour_services,id'],
            'service_ids' => ['nullable', 'array'],
            'addon_ids' => ['nullable', 'array'],
            'parlour_package_id' => ['nullable', 'integer', 'exists:parlour_packages,id'],
            'parlour_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'branch_id_ref' => ['nullable', 'string', 'max:80'],
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:20'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
            'special_notes' => ['nullable', 'string', 'max:800'],
            'staff_note' => ['nullable', 'string', 'max:800'],
            'source' => ['nullable', 'in:Website,Admin,Walk-in,Phone,WhatsApp,Facebook,Instagram'],
            'service_location' => ['nullable', 'in:in_parlour'],
        ];
    }
}
