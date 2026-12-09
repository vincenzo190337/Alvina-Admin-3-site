<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressSetting;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function show()
    {
        $this->authorize('cdp.settings.manage');
        return response()->json(['settings' => CustomDressSetting::firstOrCreate([])]);
    }

    public function update(Request $request)
    {
        $this->authorize('cdp.settings.manage');
        $data = $request->validate([
            'order_prefix' => ['required', 'string', 'max:20'],
            'invoice_prefix' => ['required', 'string', 'max:20'],
            'default_karigor_rate' => ['required', 'numeric', 'min:0'],
            'default_tailor_rate' => ['required', 'numeric', 'min:0'],
            'default_material_cost' => ['required', 'numeric', 'min:0'],
            'allow_partial_production' => ['required', 'boolean'],
            'allow_partial_receiving' => ['required', 'boolean'],
            'require_qc_before_billing' => ['required', 'boolean'],
            'require_manual_address_before_billing' => ['required', 'boolean'],
            'allow_over_receiving_with_warning' => ['required', 'boolean'],
        ]);

        $settings = CustomDressSetting::firstOrCreate([]);
        $settings->update($data);

        return response()->json(['settings' => $settings->fresh()]);
    }
}
