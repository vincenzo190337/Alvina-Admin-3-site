<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DangerZoneRequest extends FormRequest
{
    public function authorize(): bool
    {
        return ($this->user()?->role ?? '') === 'Founder';
    }

    public function rules(): array
    {
        return [
            'actionType' => ['required', 'string', 'in:delete_selected,reset_module,full_system_reset,permanent_delete'],
            'targets' => ['required', 'array', 'min:1'],
            'targets.*' => ['string', 'max:60'],
            'password' => ['required', 'string'],
            'twoFactorCode' => ['nullable', 'string', 'max:16'],
            'reason' => ['required', 'string', 'min:8', 'max:500'],
            'confirmationText' => ['required', 'string', 'in:FOUNDER CONFIRM DELETE'],
            'acknowledgeAccountingRetention' => ['required', 'boolean'],
        ];
    }
}
