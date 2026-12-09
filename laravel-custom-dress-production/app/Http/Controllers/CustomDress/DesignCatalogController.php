<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressDesign;
use Illuminate\Http\Request;

class DesignCatalogController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('cdp.designs.view');
        $designs = CustomDressDesign::query()
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->orderBy('design_code')
            ->get();

        return response()->json(['designs' => $designs]);
    }

    public function store(Request $request)
    {
        $this->authorize('cdp.designs.manage');
        $data = $request->validate([
            'id' => ['nullable', 'integer', 'exists:custom_dress_designs,id'],
            'design_code' => ['required', 'string', 'max:60'],
            'design_name' => ['required', 'string', 'max:180'],
            'category' => ['nullable', 'string', 'max:100'],
            'fabric_type' => ['nullable', 'string', 'max:120'],
            'work_type' => ['nullable', 'string', 'max:120'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'default_sizes' => ['nullable', 'array'],
            'pant_options' => ['nullable', 'array'],
            'default_selling_price' => ['required', 'numeric', 'min:0'],
            'default_material_cost' => ['required', 'numeric', 'min:0'],
            'default_karigor_rate' => ['required', 'numeric', 'min:0'],
            'default_tailor_rate' => ['required', 'numeric', 'min:0'],
            'estimated_production_days' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', 'in:Active,Archived'],
            'notes' => ['nullable', 'string'],
        ]);

        $design = CustomDressDesign::updateOrCreate(
            ['id' => $data['id'] ?? null],
            $data
        );

        return response()->json(['design' => $design], 201);
    }

    public function updateStatus(Request $request, CustomDressDesign $design)
    {
        $this->authorize('cdp.designs.manage');
        $validated = $request->validate(['status' => ['required', 'in:Active,Archived']]);
        $design->update(['status' => $validated['status']]);
        return response()->json(['design' => $design]);
    }
}
