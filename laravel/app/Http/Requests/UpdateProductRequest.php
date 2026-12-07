<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $productId = $this->route('product')?->id ?? $this->route('product');

        return [
            'sku' => ['sometimes', 'string', 'max:80', "unique:products,sku,{$productId}"],
            'barcode' => ['nullable', 'string', 'max:80'],
            'name' => ['sometimes', 'string', 'max:180'],
            'division' => ['sometimes', 'string', 'in:Dress,Skincare'],
            'category' => ['sometimes', 'string', 'max:100'],
            'brand' => ['nullable', 'string', 'max:100'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'selling_price' => ['sometimes', 'numeric', 'min:0'],
            'discount_price' => ['nullable', 'numeric', 'min:0'],
            'stock_qty' => ['sometimes', 'integer', 'min:0'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0'],
            'attributes' => ['nullable', 'array'],
            'images' => ['nullable', 'array'],
            'ingredients' => ['nullable', 'string'],
            'skin_type' => ['nullable', 'string', 'max:120'],
            'routine_step' => ['nullable', 'string', 'max:80'],
            'status' => ['sometimes', 'string', 'in:Active,Draft,Archived'],
            'show_on_website' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
        ];
    }
}
