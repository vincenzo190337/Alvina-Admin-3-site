<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressCustomerAddress;
use App\Models\CustomDress\CustomDressOrder;
use App\Services\CustomDress\GoogleSheetImportService;
use Illuminate\Http\Request;

class CustomerLookupController extends Controller
{
    public function lookup(Request $request)
    {
        $this->authorize('cdp.customer.lookup');
        $phone = GoogleSheetImportService::normalizeBdPhone($request->string('phone'));

        $addresses = CustomDressCustomerAddress::where('phone', $phone)
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        $orders = CustomDressOrder::with('items')
            ->where('customer_phone', $phone)
            ->latest('order_date')
            ->get();

        $crmCustomer = class_exists(\App\Models\Customer::class)
            ? \App\Models\Customer::where('phone', $phone)->first()
            : null;

        return response()->json([
            'normalized_phone' => $phone,
            'crm_customer' => $crmCustomer,
            'saved_addresses' => $addresses,
            'order_history' => $orders,
        ]);
    }

    public function storeAddress(Request $request)
    {
        $this->authorize('cdp.customer.address.manage');
        $data = $request->validate([
            'phone' => ['required', 'string', 'min:10', 'max:25'],
            'customer_name' => ['required', 'string', 'max:180'],
            'label' => ['nullable', 'string', 'max:60'],
            'area_zone' => ['required', 'in:dhaka,sub_dhaka,outside'],
            'full_address' => ['required', 'string', 'min:6', 'max:1000'],
            'thana_upazila' => ['nullable', 'string', 'max:120'],
            'district' => ['nullable', 'string', 'max:120'],
            'is_default' => ['nullable', 'boolean'],
            'order_id' => ['nullable', 'integer', 'exists:custom_dress_orders,id'],
        ]);

        $normalized = GoogleSheetImportService::normalizeBdPhone($data['phone']);
        if (!empty($data['is_default'])) {
            CustomDressCustomerAddress::where('phone', $normalized)->update(['is_default' => false]);
        }

        $address = CustomDressCustomerAddress::create([
            'phone' => $normalized,
            'customer_name' => $data['customer_name'],
            'label' => $data['label'] ?? 'Primary',
            'area_zone' => $data['area_zone'],
            'full_address' => $data['full_address'],
            'thana_upazila' => $data['thana_upazila'] ?? null,
            'district' => $data['district'] ?? null,
            'is_default' => (bool) ($data['is_default'] ?? true),
            'confirmed_at' => now(),
            'confirmed_by' => $request->user()?->id,
        ]);

        if (!empty($data['order_id'])) {
            CustomDressOrder::where('id', $data['order_id'])->update([
                'confirmed_address_id' => $address->id,
                'confirmed_full_address' => $address->full_address,
                'address_confirmed_at' => now(),
                'address_confirmed_by' => $request->user()?->id,
                'delivery_zone' => $address->area_zone,
            ]);
        }

        return response()->json(['address' => $address], 201);
    }
}
