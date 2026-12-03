<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCredentialsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'currentPassword' => ['required', 'string'],
            'newUsername' => ['required', 'string', 'min:3', 'max:60'],
            'newPassword' => ['nullable', 'string', 'min:6', 'max:128'],
        ];
    }
}
