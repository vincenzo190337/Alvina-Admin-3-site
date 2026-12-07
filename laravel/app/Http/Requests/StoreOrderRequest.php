<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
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
            'customer_email' => ['nullable', 'email', 'max:160'],
            'shipping_address' => ['required', 'string', 'max:500'],
            'delivery_zone' => ['required', 'string', 'in:Inside Dhaka,Sub-Dhaka,Outside Dhaka'],
            'district' => ['nullable', 'string', 'max:80'],
            'area' => ['nullable', 'string', 'max:100'],
            'division' => ['nullable', 'string', 'in:Dress,Skincare'],
            'payment_method' => ['required', 'string', 'in:COD,bKash,Nagad,SSLCommerz,Bank Transfer,Card,Cash'],
            'trx_id' => ['nullable', 'string', 'max:120'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
            'coupon_code' => ['nullable', 'string', 'max:60'],
            'redeem_points' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'landing_page_id' => ['nullable', 'integer'],
            'ab_variant' => ['nullable', 'string', 'max:5'],
            'utm_source' => ['nullable', 'string', 'max:120'],
            'utm_campaign' => ['nullable', 'string', 'max:120'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'integer'],
            'items.*.product_name' => ['nullable', 'string', 'max:180'],
            'items.*.size' => ['nullable', 'string', 'max:40'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
