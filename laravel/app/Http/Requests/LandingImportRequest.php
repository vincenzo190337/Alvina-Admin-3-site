<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LandingImportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'raw_html' => ['required', 'string', 'max:200000'],
            'custom_css' => ['nullable', 'string', 'max:50000'],
        ];
    }
}
