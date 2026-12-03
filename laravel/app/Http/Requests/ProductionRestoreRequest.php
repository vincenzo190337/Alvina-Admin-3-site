<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProductionRestoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'backupId' => ['required', 'string', 'max:60'],
            'mode' => ['required', 'string', 'in:test,production'],
            'scope' => ['required', 'string', 'in:full,database,selective'],
            'password' => ['required_if:mode,production', 'string'],
            'twoFactorCode' => ['nullable', 'string', 'max:16'],
            'reason' => ['required_if:mode,production', 'string', 'min:6', 'max:500'],
            'confirmationText' => ['required_if:mode,production', 'string', 'in:RESTORE PRODUCTION'],
        ];
    }
}
