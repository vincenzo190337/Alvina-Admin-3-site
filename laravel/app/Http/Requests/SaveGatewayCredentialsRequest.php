<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SaveGatewayCredentialsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'provider_key' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'in:payment,courier,sms,whatsapp,email,tracking,webhook'],
            'display_name' => ['required', 'string', 'max:120'],
            'mode' => ['nullable', 'in:Sandbox,Live'],
            'enabled' => ['nullable', 'boolean'],
            'credentials' => ['nullable', 'array'],
        ];
    }
}
