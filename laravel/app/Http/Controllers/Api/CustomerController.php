<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlockList;
use App\Models\Customer;
use App\Models\CustomerRiskLog;
use App\Models\SystemSetting;
use App\Services\CustomerCrmSerializer;
use App\Services\PromotionLoyaltyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class CustomerController extends Controller
{
    public function __construct(
        private readonly PromotionLoyaltyService $crm
    ) {
    }

    public function index(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'customers' => Customer::orderByDesc('id')->take(1000)->get()
                ->map(fn (Customer $c) => CustomerCrmSerializer::crmCustomerToFrontend($c))
                ->values(),
        ]);
    }

    public function save(Request $request): JsonResponse
    {
        $actor = $request->user()?->name ?? 'Admin';
        try {
            if (is_array($request->input('customers'))) {
                $customers = $this->crm->syncCustomers($request->input('customers'), $actor);

                return response()->json(['ok' => true, 'customers' => $customers]);
            }

            $payload = is_array($request->input('customer')) ? $request->input('customer') : $request->all();
            $customer = $this->crm->upsertCustomer($payload, $actor);

            return response()->json([
                'ok' => true,
                'customer' => CustomerCrmSerializer::crmCustomerToFrontend($customer),
                'customers' => Customer::orderByDesc('id')->take(1000)->get()
                    ->map(fn (Customer $c) => CustomerCrmSerializer::crmCustomerToFrontend($c))
                    ->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function toggleBlock(Request $request, Customer $customer): JsonResponse
    {
        $actor = $request->user()?->name ?? 'Admin';
        $reason = trim((string) ($request->input('reason') ?? ($customer->is_blacklisted ? 'Unblocked by admin' : 'Blocked by admin')));
        $nextBlocked = ! $customer->is_blacklisted;
        $prevRisk = $customer->risk_level ?: 'Low';

        $customer->update([
            'is_blacklisted' => $nextBlocked,
            'status' => $nextBlocked ? 'Blocked' : 'Active',
            'risk_level' => $nextBlocked ? 'Critical' : ($customer->risk_level === 'Critical' ? 'Medium' : $customer->risk_level),
            'fraud_risk_score' => $nextBlocked ? 'High Risk / Fraud' : 'Moderate',
            'risk_reviewed_by' => $actor,
            'risk_reviewed_at' => now(),
            'risk_review_note' => $reason,
        ]);

        BlockList::updateOrCreate(
            ['type' => 'phone', 'value' => $customer->phone],
            ['is_active' => $nextBlocked, 'reason' => $reason, 'blocked_by' => $actor]
        );

        $log = CustomerRiskLog::create([
            'frontend_id' => 'risk-' . strtolower(Str::random(10)),
            'customer_id' => $customer->id,
            'customer_phone' => $customer->phone,
            'customer_name' => $customer->name,
            'previous_level' => $prevRisk,
            'new_level' => $customer->risk_level,
            'action' => $nextBlocked ? 'Blocked' : 'Unblocked',
            'reason' => $reason,
            'reviewed_by' => $actor,
            'reviewed_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'customer' => CustomerCrmSerializer::crmCustomerToFrontend($customer->fresh()),
            'riskLog' => CustomerCrmSerializer::riskLogToFrontend($log),
        ]);
    }

    public function importBatch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'rows' => ['required', 'array', 'min:1'],
            'rows.*.name' => ['required', 'string', 'max:140'],
            'rows.*.phone' => ['required', 'string', 'max:30'],
        ]);

        $actor = $request->user()?->name ?? 'Admin';
        $res = $this->crm->importCustomersBatch($data['rows'], $request->all(), $actor);

        return response()->json([
            'ok' => true,
            'imported' => $res['imported'],
            'batch' => $res['batch'],
            'customers' => Customer::orderByDesc('id')->take(1000)->get()
                ->map(fn (Customer $c) => CustomerCrmSerializer::crmCustomerToFrontend($c))
                ->values(),
        ]);
    }

    public function saveNotes(Request $request): JsonResponse
    {
        $items = $request->input('customerNotes');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'customerNotes array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'customerNotes' => $this->crm->syncNotes($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveGroups(Request $request): JsonResponse
    {
        $items = $request->input('customerGroups');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'customerGroups array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'customerGroups' => $this->crm->syncGroups($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveSegments(Request $request): JsonResponse
    {
        $items = $request->input('customerSegments');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'customerSegments array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'customerSegments' => $this->crm->syncSegments($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveRiskLogs(Request $request): JsonResponse
    {
        $items = $request->input('customerRiskLogs');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'customerRiskLogs array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'customerRiskLogs' => $this->crm->syncRiskLogs($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveRiskConfig(Request $request): JsonResponse
    {
        $config = is_array($request->input('customerRiskConfig')) ? $request->input('customerRiskConfig') : $request->all();
        SystemSetting::updateOrCreate(
            ['key' => 'customer_risk_config'],
            ['section' => 'crm', 'value' => $config, 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'customerRiskConfig' => $config]);
    }

    public function saveStatusRules(Request $request): JsonResponse
    {
        $rules = is_array($request->input('customerStatusRules')) ? $request->input('customerStatusRules') : $request->all();
        SystemSetting::updateOrCreate(
            ['key' => 'customer_status_rules'],
            ['section' => 'crm', 'value' => $rules, 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'customerStatusRules' => $rules]);
    }

    public function saveDiscountReferences(Request $request): JsonResponse
    {
        $items = $request->input('discountReferences');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'discountReferences array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'discountReferences' => $this->crm->syncDiscountReferences($items),
        ]);
    }
}
