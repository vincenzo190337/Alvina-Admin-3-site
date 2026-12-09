<?php

namespace App\Http\Requests\CustomDress;

use Illuminate\Foundation\Http\FormRequest;

class StoreCustomDressOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cdp.order_book.create') ?? false;
    }

    public function rules(): array
    {
        return [
            'id' => ['nullable', 'integer', 'exists:custom_dress_orders,id'],
            'order_date' => ['required', 'date'],
            'order_source' => ['required', 'in:Facebook Page,Website,WhatsApp,Manual'],
            'customer_name' => ['required', 'string', 'max:180'],
            'customer_phone' => ['required', 'string', 'min:10', 'max:25'],
            'secondary_phone' => ['nullable', 'string', 'max:25'],
            'confirmed_full_address' => ['nullable', 'string', 'max:1000'],
            'delivery_zone' => ['nullable', 'in:dhaka,sub_dhaka,outside'],
            'priority' => ['nullable', 'in:Normal,Urgent,VIP'],
            'expected_delivery_date' => ['nullable', 'date'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
            'delivery_charge' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.design_id' => ['nullable', 'integer', 'exists:custom_dress_designs,id'],
            'items.*.design_code' => ['required', 'string', 'max:60'],
            'items.*.design_name' => ['required', 'string', 'max:180'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.dress_size' => ['nullable', 'string', 'max:40'],
            'items.*.pant_size' => ['nullable', 'string', 'max:60'],
            'items.*.pant_length' => ['nullable', 'string', 'max:40'],
            'items.*.custom_measurements' => ['nullable', 'string', 'max:1000'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ];
    }
}
