<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use App\Models\ApiKeyRecord;
use App\Models\BlockList;
use App\Models\CashierSession;
use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\CourierApiLog;
use App\Models\CourierDeliveryException;
use App\Models\CourierFraudCheck;
use App\Models\CourierManifest;
use App\Models\CourierPickupRequest;
use App\Models\CourierReturn;
use App\Models\CustomerReview;
use App\Models\IntegrationProvider;
use App\Models\LandingTemplate;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\PosHeldBill;
use App\Models\Preorder;
use App\Models\Product;
use App\Models\ProductAttributeDefinition;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\Purchase;
use App\Models\ReturnInventoryHistory;
use App\Models\ReturnRefund;
use App\Models\ReturnedInspection;
use App\Models\Shipment;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreTransfer;
use App\Models\Supplier;
use App\Models\SystemSetting;
use App\Models\WebhookDelivery;
use App\Services\AuditLogService;
use App\Services\BeautyParlourSerializer;
use App\Services\BeautyParlourService;
use App\Services\CatalogPosSerializer;
use App\Services\CourierGatewayService;
use App\Services\CourierSerializer;
use App\Services\CustomerCrmSerializer;
use App\Services\EncryptionService;
use App\Services\FeatureFlagService;
use App\Services\FinanceSerializer;
use App\Services\HrStaffSerializer;
use App\Services\HrStaffService;
use App\Services\IntegrationGatewayService;
use App\Services\OrderWorkflowSerializer;
use App\Services\OrderWorkflowService;
use App\Services\OtpService;
use App\Services\PromotionLoyaltyService;
use App\Services\StoreSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ErpSyncApiController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly CourierGatewayService $couriers,
        private readonly IntegrationGatewayService $integrations,
        private readonly StoreSyncService $storeSync,
        private readonly FeatureFlagService $features,
        private readonly OtpService $otp,
        private readonly AuditLogService $audit,
        private readonly EncryptionService $encryption
    ) {
    }

    public function health(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'app' => "ALVINA Women's Collection",
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function csrfToken(Request $request): JsonResponse
    {
        return app(AuthController::class)->csrf($request);
    }

    public function authMe(Request $request): JsonResponse
    {
        return app(AuthController::class)->me($request);
    }

    public function authLogin(Request $request): JsonResponse
    {
        return app(AuthController::class)->login($request);
    }

    public function authLogout(Request $request): JsonResponse
    {
        return app(AuthController::class)->logout($request);
    }

    public function state(): JsonResponse
    {
        $brandsSetting = SystemSetting::where('key', 'product_brands')->value('value');
        $bundlesSetting = SystemSetting::where('key', 'product_bundles')->value('value');
        $sizeGuidesSetting = SystemSetting::where('key', 'product_size_guides')->value('value');
        $priceHistorySetting = SystemSetting::where('key', 'product_price_history')->value('value');
        $warehousesSetting = SystemSetting::where('key', 'inventory_warehouses')->value('value');
        $auditsSetting = SystemSetting::where('key', 'inventory_stock_audits')->value('value');

        return response()->json([
            'ok' => true,
            'features' => $this->features->all(),
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
            'dynamicCategories' => ProductCategory::orderBy('sort_order')->orderBy('name')->get()->map(fn (ProductCategory $c) => CatalogPosSerializer::categoryToFrontend($c))->values(),
            'productAttributes' => ProductAttributeDefinition::where('type', 'attribute_group')->orderBy('sort_order')->get()->map(fn (ProductAttributeDefinition $a) => CatalogPosSerializer::attributeGroupToFrontend($a))->values(),
            'variants' => ProductVariant::with('product')->latest()->get()->map(fn (ProductVariant $v) => CatalogPosSerializer::variantToFrontend($v))->values(),
            'brands' => is_array($brandsSetting['brands'] ?? null) ? $brandsSetting['brands'] : [],
            'bundles' => is_array($bundlesSetting['bundles'] ?? null) ? $bundlesSetting['bundles'] : [],
            'sizeGuides' => is_array($sizeGuidesSetting['guides'] ?? null) ? $sizeGuidesSetting['guides'] : [],
            'priceHistory' => is_array($priceHistorySetting['entries'] ?? null) ? $priceHistorySetting['entries'] : [],
            'stores' => Store::orderBy('id')->get()->map(fn (Store $s) => CatalogPosSerializer::storeToFrontend($s))->values(),
            'warehouses' => is_array($warehousesSetting['warehouses'] ?? null) ? $warehousesSetting['warehouses'] : [],
            'suppliers' => Supplier::latest()->get()->map(fn (Supplier $s) => CatalogPosSerializer::supplierToFrontend($s))->values(),
            'purchases' => Purchase::with(['supplier', 'items'])->latest()->take(200)->get()->map(fn (Purchase $p) => CatalogPosSerializer::purchaseToFrontend($p))->values(),
            'stockMovements' => StockMovement::with('product')->latest()->take(200)->get()->map(fn (StockMovement $m) => CatalogPosSerializer::movementToFrontend($m))->values(),
            'stockTransfers' => StoreTransfer::with(['fromStore', 'toStore'])->latest()->take(100)->get()->map(fn (StoreTransfer $t) => CatalogPosSerializer::transferToFrontend($t))->values(),
            'stockAudits' => is_array($auditsSetting['audits'] ?? null) ? $auditsSetting['audits'] : [],
            'cashierSessions' => CashierSession::latest('opened_at')->take(150)->get()->map(fn (CashierSession $s) => CatalogPosSerializer::cashierSessionToFrontend($s))->values(),
            'heldPosBills' => PosHeldBill::where('status', 'Held')->latest()->take(100)->get()->map(fn (PosHeldBill $b) => CatalogPosSerializer::heldBillToFrontend($b))->values(),
            'orders' => Order::withTrashed()->with(['items', 'statusHistories', 'shipment'])->latest()->take(500)->get()->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
            'exchanges' => OrderExchange::with(['originalOrder', 'customer'])->latest()->take(200)->get()->map(fn (OrderExchange $ex) => OrderWorkflowSerializer::exchangeToFrontend($ex))->values(),
            'inspections' => ReturnedInspection::latest()->take(300)->get()->map(fn (ReturnedInspection $ins) => OrderWorkflowSerializer::inspectionToFrontend($ins))->values(),
            'exchangePolicy' => SystemSetting::where('key', 'exchange_policy_settings')->value('value'),
            'exchangePolicyAudits' => SystemSetting::where('key', 'exchange_policy_audits')->value('value') ?? [],
            'returns' => ReturnRefund::latest()->take(300)->get()->map(fn (ReturnRefund $r) => OrderWorkflowSerializer::returnToFrontend($r))->values(),
            'returnInventoryHistory' => ReturnInventoryHistory::latest()->take(300)->get()->map(fn (ReturnInventoryHistory $h) => OrderWorkflowSerializer::returnHistoryToFrontend($h))->values(),
            'preorders' => Preorder::latest()->take(300)->get()->map(fn (Preorder $po) => OrderWorkflowSerializer::preorderToFrontend($po))->values(),
            'guestCartSessions' => AbandonedCart::latest()->take(100)->get()->map(fn (AbandonedCart $c) => OrderWorkflowSerializer::cartSessionToFrontend($c))->values(),
            'couriers' => $this->serializeCouriersForBootstrap(),
            'shipments' => Shipment::with('order')->latest()->take(400)->get()->map(fn (Shipment $s) => CourierSerializer::shipmentToFrontend($s))->values(),
            'courierPickups' => CourierPickupRequest::latest()->take(200)->get()->map(fn (CourierPickupRequest $p) => CourierSerializer::pickupToFrontend($p))->values(),
            'courierManifests' => CourierManifest::latest()->take(150)->get()->map(fn (CourierManifest $m) => CourierSerializer::manifestToFrontend($m))->values(),
            'courierReturns' => CourierReturn::latest()->take(200)->get()->map(fn (CourierReturn $r) => CourierSerializer::courierReturnToFrontend($r))->values(),
            'failedDeliveries' => CourierDeliveryException::where('case_kind', 'failed_delivery')->latest()->take(200)->get()->map(fn (CourierDeliveryException $e) => CourierSerializer::failedDeliveryToFrontend($e))->values(),
            'courierExceptions' => CourierDeliveryException::where('case_kind', 'exception')->latest()->take(200)->get()->map(fn (CourierDeliveryException $e) => CourierSerializer::exceptionToFrontend($e))->values(),
            'courierApiLogs' => CourierApiLog::latest()->take(250)->get()->map(fn (CourierApiLog $l) => CourierSerializer::apiLogToFrontend($l, $this->encryption))->values(),
            'fraudChecks' => CourierFraudCheck::latest()->take(100)->get()->map(fn (CourierFraudCheck $f) => CourierSerializer::fraudCheckToFrontend($f))->values(),
            'codSettlements' => CodSettlement::latest()->take(200)->get()->map(fn (CodSettlement $st) => CourierSerializer::settlementToFrontend($st))->values(),
            'deliveryMen' => SystemSetting::where('key', 'personal_delivery_men')->value('value')['riders'] ?? [],
            'settings' => SystemSetting::all()->pluck('value', 'key'),
            ...FinanceSerializer::fullBootstrapPayload($this->encryption),
            ...CustomerCrmSerializer::fullBootstrapPayload(),
            ...BeautyParlourSerializer::fullBootstrapPayload(),
            ...HrStaffSerializer::fullBootstrapPayload(),
        ]);
    }

    private function serializeCouriersForBootstrap(): array
    {
        $providers = IntegrationProvider::where('category', 'courier')->get()->keyBy('provider_key');

        return Courier::orderByDesc('is_default')->orderBy('id')->get()->map(function (Courier $c) use ($providers): array {
            $provider = $providers->get($c->code);
            $creds = $this->couriers->getCourierCredentials($c->code);

            return CourierSerializer::courierToFrontend($c, $provider, $creds);
        })->values()->all();
    }

    public function sync(Request $request): JsonResponse
    {
        $collections = is_array($request->input('collections')) ? $request->input('collections') : $request->all();
        if (is_array($collections) && count($collections) > 0) {
            $actor = $request->user()?->name ?? 'Admin';
            app(FinanceController::class)->applyPatchCollection($collections, $actor);
            app(PromotionLoyaltyService::class)->applyPatchCollection($collections, $actor);
            app(BeautyParlourService::class)->applyPatchCollection($collections, $actor);
            app(HrStaffService::class)->applyPatchCollection($collections, $request->user(), $actor);
        }

        $this->audit->record('erp', 'ERP State Sync Probe', null, null, ['scope' => $request->input('scope', 'all')], $request);

        return $this->state();
    }

    public function saveProduct(Request $request): JsonResponse
    {
        return app(ProductController::class)->saveFrontend($request);
    }

    public function deleteProduct(Request $request): JsonResponse
    {
        return app(ProductController::class)->deleteFrontend($request);
    }

    public function saveOrder(Request $request): JsonResponse
    {
        return app(OrderController::class)->saveOrder($request);
    }

    public function updateOrderStatus(Request $request): JsonResponse
    {
        return app(OrderController::class)->updateStatus($request);
    }

    public function courierRefresh(Request $request): JsonResponse
    {
        return app(CourierApiController::class)->refreshTracking($request);
    }

    public function deleteOrder(Request $request): JsonResponse
    {
        return app(OrderController::class)->deleteOrder($request);
    }

    public function restoreOrder(Request $request): JsonResponse
    {
        return app(OrderController::class)->restoreOrder($request);
    }

    public function purgeOrder(Request $request): JsonResponse
    {
        return app(OrderController::class)->purgeOrder($request);
    }

    public function saveExchange(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->saveExchange($request);
    }

    public function updateExchangeStatus(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->updateExchangeStatus($request);
    }

    public function receiveAcceptExchange(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->receiveAcceptExchange($request);
    }

    public function inspectExchange(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->inspectExchange($request);
    }

    public function saveExchangePolicy(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->saveExchangePolicy($request);
    }

    public function processReturn(Request $request): JsonResponse
    {
        return app(OrderExchangeReturnController::class)->processReturn($request);
    }

    public function saveWebsiteCms(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'website_settings'],
            ['section' => 'website', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function saveLandingTemplate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'category' => ['required', 'string', 'max:80'],
            'blocks' => ['nullable', 'array'],
        ]);

        $template = LandingTemplate::create([
            'name' => $data['name'],
            'category' => $data['category'],
            'blocks' => $data['blocks'] ?? [],
        ]);

        return response()->json(['ok' => true, 'template' => $template], 201);
    }

    public function deleteLandingTemplate(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['required', 'integer', 'exists:landing_templates,id']]);
        LandingTemplate::where('id', (int) $data['id'])->delete();

        return response()->json(['ok' => true]);
    }

    public function importCustomers(Request $request): JsonResponse
    {
        return app(CustomerController::class)->importBatch($request);
    }

    public function posExchange(Request $request): JsonResponse
    {
        return app(PosCashierController::class)->posExchange($request);
    }

    public function approveCashierDeposit(Request $request): JsonResponse
    {
        return app(PosCashierController::class)->approveDeposit($request);
    }

    public function transferStock(Request $request): JsonResponse
    {
        return app(InventoryPurchaseController::class)->transferStock($request);
    }

    public function adjustStock(Request $request): JsonResponse
    {
        return app(InventoryPurchaseController::class)->adjustStock($request);
    }

    public function saveTask(Request $request): JsonResponse
    {
        return app(HrStaffController::class)->saveTask($request);
    }

    public function verifyBankTransfer(Request $request): JsonResponse
    {
        return app(PaymentGatewayController::class)->verifyBankTransfer($request);
    }

    public function processAffiliatePayout(Request $request): JsonResponse
    {
        return app(PromotionLoyaltyController::class)->processAffiliatePayout($request);
    }

    public function createBeautyBooking(Request $request): JsonResponse
    {
        return app(BeautyParlourController::class)->store($request);
    }

    public function beautyBookingAction(Request $request, string $booking): JsonResponse
    {
        return app(BeautyParlourController::class)->bookingAction($request, $booking);
    }

    public function toggleBeautySlotBlock(Request $request): JsonResponse
    {
        return app(BeautyParlourController::class)->toggleSlotBlock($request);
    }

    public function beautyReviewAction(Request $request, string $review): JsonResponse
    {
        return app(BeautyParlourController::class)->reviewAction($request, $review);
    }

    public function updateStaffStatus(Request $request): JsonResponse
    {
        return app(HrStaffController::class)->updateStatus($request);
    }

    public function resetStaffPassword(Request $request): JsonResponse
    {
        return app(HrStaffController::class)->resetPassword($request);
    }

    public function saveGatewayConfig(Request $request): JsonResponse
    {
        return app(PaymentGatewayController::class)->saveGatewayConfig($request);
    }

    public function testGateway(Request $request): JsonResponse
    {
        return app(PaymentGatewayController::class)->testGateway($request);
    }

    public function financeTransfer(Request $request): JsonResponse
    {
        return app(FinanceController::class)->transfer($request);
    }

    public function courierTest(Request $request): JsonResponse
    {
        return app(CourierApiController::class)->testConnection($request);
    }

    public function pixelTest(Request $request): JsonResponse
    {
        $tracking = SystemSetting::where('key', 'website_tracking')->value('value') ?? [];
        if (empty($tracking['meta_pixel_id']) && empty($tracking['gtm_container_id'])) {
            return response()->json(['ok' => false, 'error' => 'No Pixel or GTM ID configured yet.'], 422);
        }

        return response()->json(['ok' => true, 'status' => 'Configured']);
    }

    public function websiteConnectState(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'config' => SystemSetting::where('key', 'website_connect_settings')->value('value') ?? [],
        ]);
    }

    public function websiteConnectConfig(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'website_connect_settings'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function websiteConnectDiagnostics(): JsonResponse
    {
        $cfg = SystemSetting::where('key', 'website_connect_settings')->value('value') ?? [];
        if (empty($cfg['storefront_url'])) {
            return response()->json(['ok' => false, 'connected' => false, 'error' => 'Storefront URL is not configured.'], 422);
        }

        return response()->json(['ok' => true, 'connected' => true, 'storefront_url' => $cfg['storefront_url']]);
    }

    public function storeSyncState(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'config' => SystemSetting::where('key', 'store_sync_settings')->value('value') ?? [],
        ]);
    }

    public function storeSyncConfig(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'store_sync_settings'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function storeSyncRules(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'store_sync_rules'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function storeSyncRun(Request $request): JsonResponse
    {
        $res = $this->storeSync->runSync($request->input('scope', 'all'));

        return response()->json(['ok' => true, 'result' => $res]);
    }

    public function storeSyncRetry(): JsonResponse
    {
        $res = $this->storeSync->runSync('retry');

        return response()->json(['ok' => true, 'result' => $res]);
    }

    public function trackingOverview(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'config' => SystemSetting::where('key', 'website_tracking')->value('value') ?? [],
        ]);
    }

    public function trackingConfig(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'website_tracking'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function trackingTestEvent(Request $request): JsonResponse
    {
        return $this->pixelTest($request);
    }

    public function orderSecurityState(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'settings' => SystemSetting::where('key', 'order_security_settings')->value('value') ?? [],
            'blocklist' => BlockList::where('is_active', true)->latest()->take(50)->get(),
            'fraudChecks' => CourierFraudCheck::latest()->take(30)->get(),
        ]);
    }

    public function orderSecuritySettings(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'order_security_settings'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function evaluateOrderSecurity(Request $request): JsonResponse
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:30']]);
        $blocked = $this->orders->isBlocked($data['phone'], null, $request->ip());

        return response()->json([
            'ok' => true,
            'blocked' => (bool) $blocked,
            'reason' => $blocked?->reason,
        ]);
    }

    public function sendSecurityOtp(Request $request): JsonResponse
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:30']]);

        return response()->json($this->otp->send($data['phone'], 'verify', $request->ip()));
    }

    public function verifySecurityOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'code' => ['required', 'string', 'max:10'],
        ]);

        $this->otp->verify($data['phone'], $data['code'], 'verify');

        return response()->json(['ok' => true]);
    }

    public function saveBlocklistRule(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:phone,email,ip'],
            'value' => ['required', 'string', 'max:180'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        $rule = BlockList::create([
            'type' => $data['type'],
            'value' => trim($data['value']),
            'reason' => $data['reason'] ?? null,
            'blocked_by' => $request->user()?->name ?? 'Admin',
            'is_active' => true,
        ]);

        return response()->json(['ok' => true, 'rule' => $rule], 201);
    }

    public function reviewQueueAction(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['action' => ['required', 'in:approve,hold,cancel']]);
        $order = Order::findOrFail($id);
        $next = match ($data['action']) {
            'approve' => 'Confirmed',
            'hold' => 'On Hold',
            'cancel' => 'Cancelled',
        };
        $this->orders->transitionStatus($order, $next, $request->user()?->name ?? 'Security Queue');

        return response()->json(['ok' => true, 'order' => $order->fresh()]);
    }

    public function apiManagementState(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'keys' => ApiKeyRecord::latest()->get(),
            'webhooks' => WebhookDelivery::latest()->take(30)->get(),
            'logs' => CourierApiLog::latest()->take(30)->get(),
        ]);
    }

    public function saveApiToken(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120']]);
        $token = $request->user()->createToken($data['name'])->plainTextToken;

        return response()->json(['ok' => true, 'token' => $token], 201);
    }

    public function saveApiKey(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'provider' => ['nullable', 'string', 'max:60'],
            'scopes' => ['nullable', 'array'],
        ]);
        $plain = 'alv_' . Str::random(40);
        $rec = ApiKeyRecord::create([
            'key_id' => 'key_' . Str::lower(Str::random(12)),
            'name' => $data['name'],
            'provider' => $data['provider'] ?? 'internal',
            'key_prefix' => substr($plain, 0, 12),
            'token_hash' => hash('sha256', $plain),
            'permissions' => $data['scopes'] ?? ['products:read', 'orders:read'],
            'status' => 'Active',
            'created_by' => $request->user()?->name ?? 'Admin',
        ]);

        return response()->json(['ok' => true, 'apiKey' => $plain, 'record' => $rec], 201);
    }

    public function saveWebhook(Request $request): JsonResponse
    {
        $data = $request->validate([
            'event' => ['required', 'string', 'max:80'],
            'target_url' => ['required', 'url', 'max:400'],
        ]);

        $hook = WebhookDelivery::create([
            'event' => $data['event'],
            'target_url' => $data['target_url'],
            'payload' => ['sample' => true],
            'status' => 'Configured',
        ]);

        return response()->json(['ok' => true, 'webhook' => $hook], 201);
    }

    public function saveCallback(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'api_callback_settings'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function saveGatewaySettings(Request $request): JsonResponse
    {
        SystemSetting::updateOrCreate(
            ['key' => 'api_gateway_settings'],
            ['section' => 'integrations', 'value' => $request->all(), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true]);
    }

    public function resolveApiError(int $id): JsonResponse
    {
        CourierApiLog::where('id', $id)->update(['status' => 'Resolved']);

        return response()->json(['ok' => true]);
    }
}
