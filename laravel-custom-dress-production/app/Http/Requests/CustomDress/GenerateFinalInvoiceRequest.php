<?php

namespace App\Http\Requests\CustomDress;

use Illuminate\Foundation\Http\FormRequest;

class GenerateFinalInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cdp.billing.generate') ?? false;
    }

    public function rules(): array
    {
        return [
            'order_id' => ['required', 'integer', 'exists:custom_dress_orders,id'],
            'confirmed_full_address' => ['required', 'string', 'min:6', 'max:1000'],
            'delivery_zone' => ['required', 'in:dhaka,sub_dhaka,outside'],
            'delivery_charge' => ['required', 'numeric', 'min:0'],
            'delivery_override_reason' => ['nullable', 'string', 'max:255'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'tax_amount' => ['nullable', 'numeric', 'min:0'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.order_item_id' => ['required', 'integer', 'exists:custom_dress_order_items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ];
    }
}
