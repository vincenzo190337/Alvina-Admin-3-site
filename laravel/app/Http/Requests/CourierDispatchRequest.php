<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CourierDispatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'courier_code' => ['required', 'string', 'in:steadfast,pathao,redx,ecourier,sundarban,carrybee,paperfly'],
            'recipient_name' => ['nullable', 'string', 'max:120'],
            'recipient_phone' => ['nullable', 'string', 'max:30'],
            'recipient_address' => ['nullable', 'string', 'max:500'],
            'cod_amount' => ['nullable', 'numeric', 'min:0'],
            'weight_grams' => ['nullable', 'integer', 'min:50'],
        ];
    }
}
