<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BeautyBillingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'invoice_type' => ['required', 'in:Appointment,Walk-in,Service,Add-on,Product,Combined,Package,Membership,Gift Card'],
            'beauty_booking_id' => ['nullable', 'integer', 'exists:beauty_bookings,id'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_type' => ['required', 'in:Service,Add-on,Product,Package,Membership,Gift Card'],
            'items.*.reference_id' => ['nullable', 'integer'],
            'items.*.title' => ['required', 'string', 'max:200'],
            'items.*.parlour_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'tax_amount' => ['nullable', 'numeric', 'min:0'],
            'coupon_code' => ['nullable', 'string', 'max:60'],
            'gift_card_code' => ['nullable', 'string', 'max:60'],
            'payment_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'in:Cash,bKash,Nagad,Rocket,Bank Transfer,Card,Gift Card'],
            'transaction_ref' => ['nullable', 'string', 'max:120'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:800'],
        ];
    }
}
