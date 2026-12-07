<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'division' => ['required', 'string', 'in:All,Dress,Skincare,Beauty Parlour'],
            'category' => ['required', 'string', 'max:100'],
            'title' => ['required', 'string', 'max:180'],
            'vendor' => ['nullable', 'string', 'max:120'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_method' => ['required', 'string', 'max:40'],
            'account_id' => ['nullable', 'integer', 'exists:accounts,id'],
            'expense_date' => ['required', 'date'],
            'receipt_url' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
