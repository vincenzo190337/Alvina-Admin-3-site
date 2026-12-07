<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class OtpVerifyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'phone' => ['required', 'string', 'max:30'],
            'purpose' => ['nullable', 'string', 'in:register,login,reset,verify'],
            'code' => ['required', 'string', 'size:6'],
        ];
    }
}
