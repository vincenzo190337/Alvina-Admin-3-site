<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CustomerAuthRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:160'],
            'password' => ['required', 'string', 'min:8'],
            'otp_code' => ['nullable', 'string', 'size:6'],
            'referral_code' => ['nullable', 'string', 'max:30'],
        ];
    }
}
