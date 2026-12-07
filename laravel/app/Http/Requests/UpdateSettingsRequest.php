<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'section' => [
                'required',
                'string',
                'in:general,website,orders,delivery,payments,business,notifications,backup,security,system,modules,integrations,marketing',
            ],
            'permissionKey' => ['nullable', 'string', 'max:80'],
            'configPatch' => ['required', 'array'],
            'summary' => ['nullable', 'string', 'max:255'],
        ];
    }
}
