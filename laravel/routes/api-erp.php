<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BeautyParlourController;
use App\Http\Controllers\Api\CourierApiController;
use App\Http\Controllers\Api\ErpSyncApiController;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\HrStaffController;
use App\Http\Controllers\Api\InventoryPurchaseController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\OrderExchangeReturnController;
use App\Http\Controllers\Api\PaymentGatewayController;
use App\Http\Controllers\Api\PosCashierController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\StorefrontApiController;
use Illuminate\Support\Facades\Route;

// Public Health, CSRF & Auth Session Probes (Express Parity)
Route::get('/health', [ErpSyncApiController::class, 'health']);
Route::get('/security/csrf', [AuthController::class, 'csrf']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/logout', [AuthController::class, 'logout']);

// Storefront Public API Parity (/api/storefront/* & /api/beauty-parlour/*)
Route::middleware(['maintenance.guard:website'])->group(function (): void {
    Route::prefix('storefront')->group(function (): void {
        Route::post('/cart-activity', [StorefrontApiController::class, 'cartActivity']);
        Route::post('/customers/otp/send', [StorefrontApiController::class, 'sendCustomerOtp'])->middleware(['blocklist.check', 'throttle:12,1']);
        Route::post('/customers/otp/verify', [StorefrontApiController::class, 'verifyCustomerOtp'])->middleware(['blocklist.check', 'throttle:20,1']);
        Route::post('/customers/register', [StorefrontApiController::class, 'customerRegister'])->middleware(['blocklist.check', 'throttle:20,1']);
        Route::post('/customers/login', [StorefrontApiController::class, 'customerLogin'])->middleware(['blocklist.check', 'throttle:20,1']);
        Route::get('/customers/me', [StorefrontApiController::class, 'customerMe'])->middleware('auth:sanctum');
        Route::post('/customers/logout', [StorefrontApiController::class, 'customerLogout'])->middleware('auth:sanctum');
        Route::post('/customers/profile', [StorefrontApiController::class, 'customerProfile'])->middleware('auth:sanctum');
        Route::post('/customers/change-password', [StorefrontApiController::class, 'customerChangePassword'])->middleware('auth:sanctum');
        Route::post('/customers/forgot-password', [StorefrontApiController::class, 'customerForgotPassword'])->middleware(['blocklist.check', 'throttle:15,1']);
        Route::post('/coupon/validate', [StorefrontApiController::class, 'validateCoupon']);
        Route::post('/search-log', [StorefrontApiController::class, 'searchLog']);
        Route::post('/reviews', [StorefrontApiController::class, 'submitReview']);
        Route::post('/customer-note', [StorefrontApiController::class, 'customerNote']);
        Route::post('/support-message', [StorefrontApiController::class, 'supportMessage'])->middleware('blocklist.check');
        Route::post('/affiliate/join', [StorefrontApiController::class, 'affiliateJoin']);
        Route::post('/newsletter', [StorefrontApiController::class, 'newsletterSubscribe']);
        Route::post('/checkout', [StorefrontApiController::class, 'checkout'])->middleware('blocklist.check');
        Route::post('/orders', [StorefrontApiController::class, 'checkout'])->middleware('blocklist.check');
        Route::match(['get', 'post'], '/orders/track', [StorefrontApiController::class, 'trackOrder']);
        Route::get('/customers/orders', [StorefrontApiController::class, 'myOrders'])->middleware('auth:sanctum');
        Route::post('/returns', [StorefrontApiController::class, 'submitReturn'])->middleware('blocklist.check');
        Route::post('/payments/initiate', [PaymentGatewayController::class, 'initiateStorefrontGateway'])->middleware('blocklist.check');
        Route::match(['get', 'post'], '/payments/callback/{provider}', [PaymentGatewayController::class, 'handleStorefrontCallback']);
        Route::post('/payments/ipn/{provider}', [PaymentGatewayController::class, 'handleStorefrontIpn']);
    });

    Route::prefix('beauty-parlour')->group(function (): void {
        Route::get('/bootstrap', [BeautyParlourController::class, 'storefrontBootstrap']);
        Route::get('/slots', [BeautyParlourController::class, 'slots']);
        Route::post('/bookings', [BeautyParlourController::class, 'storePublicBooking'])->middleware('blocklist.check');
        Route::get('/my-bookings', [BeautyParlourController::class, 'myBookings']);
        Route::post('/bookings/{booking}/reschedule', [BeautyParlourController::class, 'customerReschedule']);
        Route::post('/bookings/{booking}/cancel', [BeautyParlourController::class, 'customerCancel']);
        Route::post('/reviews', [BeautyParlourController::class, 'storePublicReview']);
    });

    Route::post('/ai-support/chat', [StorefrontApiController::class, 'aiSupportChat'])->middleware('blocklist.check');
});

// Authenticated ERP State Sync & Express-Parity Mutations
Route::middleware(['auth:sanctum', 'admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/state', [ErpSyncApiController::class, 'state']);
    Route::post('/erp/sync', [ErpSyncApiController::class, 'sync']);
    Route::get('/storefront/cart-sessions', [StorefrontApiController::class, 'cartSessions'])->middleware('permission:orders.view');
    Route::post('/storefront/newsletter/delete', [StorefrontApiController::class, 'newsletterUnsubscribe'])->middleware('permission:marketing.manage');

    // Products Save/Delete & Catalog Parity
    Route::post('/products/save', [ProductController::class, 'saveFrontend'])->middleware('permission:products.manage');
    Route::post('/products/delete', [ProductController::class, 'deleteFrontend'])->middleware('permission:products.manage');
    Route::post('/catalog/categories/save', [ProductController::class, 'saveCategory'])->middleware('permission:products.manage');
    Route::post('/catalog/categories/delete', [ProductController::class, 'deleteCategory'])->middleware('permission:products.manage');
    Route::post('/catalog/attributes/save', [ProductController::class, 'saveAttributes'])->middleware('permission:products.manage');
    Route::post('/catalog/variants/save', [ProductController::class, 'saveVariants'])->middleware('permission:products.manage');
    Route::post('/catalog/brands/save', [ProductController::class, 'saveBrands'])->middleware('permission:products.manage');
    Route::post('/catalog/bundles/save', [ProductController::class, 'saveBundles'])->middleware('permission:products.manage');
    Route::post('/catalog/size-guides/save', [ProductController::class, 'saveSizeGuides'])->middleware('permission:products.manage');
    Route::post('/catalog/price-history/save', [ProductController::class, 'savePriceHistory'])->middleware('permission:products.manage');

    // Orders Save, Status, Courier Refresh, Delete, Restore, Purge & Preorders
    Route::post('/orders/save', [OrderController::class, 'saveOrder'])->middleware('permission:orders.manage');
    Route::post('/orders/status', [OrderController::class, 'updateStatus'])->middleware('permission:orders.manage');
    Route::post('/orders/courier-refresh', [ErpSyncApiController::class, 'courierRefresh'])->middleware('permission:orders.manage');
    Route::post('/orders/delete', [OrderController::class, 'deleteOrder'])->middleware('permission:orders.delete');
    Route::post('/orders/restore', [OrderController::class, 'restoreOrder'])->middleware('permission:orders.manage');
    Route::post('/orders/purge', [OrderController::class, 'purgeOrder'])->middleware('permission:orders.delete');

    Route::get('/preorders', [OrderController::class, 'preorders'])->middleware('permission:orders.view');
    Route::post('/preorders/save', [OrderController::class, 'savePreorder'])->middleware('permission:orders.manage');
    Route::post('/preorders/delete', [OrderController::class, 'deletePreorder'])->middleware('permission:orders.delete');

    // Exchanges & Returns
    Route::post('/exchanges/save', [OrderExchangeReturnController::class, 'saveExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/status', [OrderExchangeReturnController::class, 'updateExchangeStatus'])->middleware('permission:orders.manage');
    Route::post('/exchanges/receive-accept', [OrderExchangeReturnController::class, 'receiveAcceptExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/inspect', [OrderExchangeReturnController::class, 'inspectExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/policy', [OrderExchangeReturnController::class, 'saveExchangePolicy'])->middleware('permission:orders.manage');
    Route::post('/returns/save', [OrderExchangeReturnController::class, 'saveReturn'])->middleware('permission:orders.manage');
    Route::post('/returns/delete', [OrderExchangeReturnController::class, 'deleteReturn'])->middleware('permission:orders.delete');
    Route::post('/returns/process', [OrderExchangeReturnController::class, 'processReturn'])->middleware('permission:orders.manage');

    // Website CMS, Templates & CRM Import
    Route::post('/website/cms', [ErpSyncApiController::class, 'saveWebsiteCms'])->middleware('permission:website.manage');
    Route::post('/landings/templates/save', [ErpSyncApiController::class, 'saveLandingTemplate'])->middleware('permission:landings.manage');
    Route::post('/landings/templates/delete', [ErpSyncApiController::class, 'deleteLandingTemplate'])->middleware('permission:landings.manage');
    Route::post('/crm/customers/import', [ErpSyncApiController::class, 'importCustomers'])->middleware('permission:customers.manage');

    // POS, Cashier, Inventory & Tasks
    Route::post('/pos/exchange', [PosCashierController::class, 'posExchange'])->middleware('permission:pos.manage');
    Route::post('/cashier/deposit-approve', [PosCashierController::class, 'approveDeposit'])->middleware('permission:finance.manage');
    Route::post('/pos/cashier-sessions/save', [PosCashierController::class, 'syncCashierSessions'])->middleware('permission:pos.manage');
    Route::post('/pos/held-bills/save', [PosCashierController::class, 'holdBill'])->middleware('permission:pos.manage');
    Route::post('/pos/held-bills/{billRef}/status', [PosCashierController::class, 'resumeOrDeleteHeldBill'])->middleware('permission:pos.manage');
    Route::post('/pos/sales', [PosCashierController::class, 'createPosSale'])->middleware('permission:pos.manage');
    Route::post('/inventory/transfer', [InventoryPurchaseController::class, 'transferStock'])->middleware('permission:inventory.manage');
    Route::post('/inventory/adjust', [InventoryPurchaseController::class, 'adjustStock'])->middleware('permission:inventory.manage');
    Route::get('/tasks', [HrStaffController::class, 'tasks'])->middleware('permission:operations.view');
    Route::post('/tasks/save', [HrStaffController::class, 'saveTask'])->middleware('permission:operations.manage');

    // Admin Beauty Parlour, Staff, Bank Transfers, Affiliate Payouts & Gateways
    Route::post('/admin/bank-transfers/verify', [PaymentGatewayController::class, 'verifyBankTransfer'])->middleware('permission:finance.manage');
    Route::post('/admin/affiliate/payout', [ErpSyncApiController::class, 'processAffiliatePayout'])->middleware('permission:finance.manage');
    Route::post('/admin/beauty/catalog/save', [BeautyParlourController::class, 'saveCatalogCollection'])->middleware('permission:beauty.manage');
    Route::post('/admin/beauty/bookings/create', [BeautyParlourController::class, 'store'])->middleware('permission:beauty.manage');
    Route::post('/admin/beauty/bookings/{booking}/action', [BeautyParlourController::class, 'bookingAction'])->middleware('permission:beauty.manage');
    Route::post('/admin/beauty/branches/slot-block', [BeautyParlourController::class, 'toggleSlotBlock'])->middleware('permission:beauty.manage');
    Route::post('/admin/beauty/reviews/{review}/action', [BeautyParlourController::class, 'reviewAction'])->middleware('permission:beauty.manage');
    Route::post('/admin/staff/save', [HrStaffController::class, 'store'])->middleware('permission:hr.manage');
    Route::post('/admin/staff/delete', [HrStaffController::class, 'destroy'])->middleware('permission:hr.manage');
    Route::post('/admin/staff/status', [HrStaffController::class, 'updateStatus'])->middleware('permission:hr.manage');
    Route::post('/admin/staff/reset-password', [HrStaffController::class, 'resetPassword'])->middleware('permission:hr.manage');
    Route::post('/admin/hr/attendance/save', [HrStaffController::class, 'saveAttendance'])->middleware('permission:hr.manage');
    Route::post('/admin/hr/leaves/save', [HrStaffController::class, 'saveLeaves'])->middleware('permission:hr.manage');
    Route::post('/admin/hr/payroll/save', [HrStaffController::class, 'savePayroll'])->middleware('permission:hr.manage');
    Route::post('/admin/hr/collections/save', [HrStaffController::class, 'saveCollection'])->middleware('permission:hr.manage');
    Route::post('/admin/payments/gateway-config', [PaymentGatewayController::class, 'saveGatewayConfig'])->middleware('permission:settings.manage');
    Route::post('/admin/payments/gateway-test', [PaymentGatewayController::class, 'testGateway'])->middleware('permission:settings.manage');
    Route::post('/admin/payments/methods/save', [PaymentGatewayController::class, 'savePaymentMethods'])->middleware('permission:finance.manage');
    Route::post('/admin/finance/transfer', [FinanceController::class, 'transfer'])->middleware('permission:finance.manage');

    Route::prefix('finance')->group(function (): void {
        Route::get('/state', [FinanceController::class, 'state'])->middleware('permission:finance.view');
        Route::get('/summary', [FinanceController::class, 'summary'])->middleware('permission:finance.view');
        Route::post('/transactions', [FinanceController::class, 'storeTransaction'])->middleware('permission:finance.manage');
        Route::post('/transactions/save', [FinanceController::class, 'saveTransactions'])->middleware('permission:finance.manage');
        Route::post('/bank-accounts/save', [FinanceController::class, 'saveBankAccounts'])->middleware('permission:finance.manage');
        Route::post('/expenses/save', [FinanceController::class, 'saveExpenses'])->middleware('permission:finance.manage');
        Route::post('/income-entries/save', [FinanceController::class, 'saveIncomeEntries'])->middleware('permission:finance.manage');
        Route::post('/categories/save', [FinanceController::class, 'saveCategories'])->middleware('permission:finance.manage');
        Route::post('/payables/save', [FinanceController::class, 'savePayables'])->middleware('permission:finance.manage');
        Route::post('/receivables/save', [FinanceController::class, 'saveReceivables'])->middleware('permission:finance.manage');
        Route::post('/advances/save', [FinanceController::class, 'saveAdvances'])->middleware('permission:finance.manage');
        Route::post('/cash-movements/save', [FinanceController::class, 'saveCashMovements'])->middleware('permission:finance.manage');
        Route::post('/reconciliations/save', [FinanceController::class, 'saveReconciliations'])->middleware('permission:finance.manage');
        Route::post('/chart-of-accounts/save', [FinanceController::class, 'saveChartOfAccounts'])->middleware('permission:finance.manage');
        Route::post('/journal-entries/save', [FinanceController::class, 'saveJournalEntries'])->middleware('permission:finance.manage');
        Route::post('/tax-rules/save', [FinanceController::class, 'saveTaxRules'])->middleware('permission:finance.manage');
        Route::post('/tax-records/save', [FinanceController::class, 'saveTaxRecords'])->middleware('permission:finance.manage');
        Route::post('/budgets/save', [FinanceController::class, 'saveBudgets'])->middleware('permission:finance.manage');
        Route::post('/transfer', [FinanceController::class, 'transfer'])->middleware('permission:finance.manage');
    });

    // Couriers & Delivery Parity (/api/couriers/*)
    Route::prefix('couriers')->group(function (): void {
        Route::get('/state', [CourierApiController::class, 'state'])->middleware('permission:couriers.view');
        Route::post('/save', [CourierApiController::class, 'saveCourier'])->middleware('permission:couriers.manage');
        Route::post('/delete', [CourierApiController::class, 'deleteCourier'])->middleware('permission:couriers.manage');
        Route::post('/test', [CourierApiController::class, 'testConnection'])->middleware('permission:couriers.manage');
        Route::post('/fraud-check', [CourierApiController::class, 'fraudCheck'])->middleware('permission:couriers.manage');
        Route::get('/fraud-checks', [CourierApiController::class, 'fraudChecks'])->middleware('permission:couriers.view');
        Route::post('/dispatch', [CourierApiController::class, 'dispatch'])->middleware('permission:couriers.manage');
        Route::post('/bulk-dispatch', [CourierApiController::class, 'bulkDispatch'])->middleware('permission:couriers.manage');
        Route::post('/shipments/{shipmentId}/cancel', [CourierApiController::class, 'cancelShipment'])->middleware('permission:couriers.manage');
        Route::post('/refresh', [CourierApiController::class, 'refreshTracking'])->middleware('permission:couriers.manage');
        Route::post('/tracking-event', [CourierApiController::class, 'recordTrackingEvent'])->middleware('permission:couriers.manage');
        Route::post('/pickups/save', [CourierApiController::class, 'savePickup'])->middleware('permission:couriers.manage');
        Route::post('/pickups/{pickupId}/status', [CourierApiController::class, 'updatePickupStatus'])->middleware('permission:couriers.manage');
        Route::post('/manifests/save', [CourierApiController::class, 'saveManifest'])->middleware('permission:couriers.manage');
        Route::post('/manifests/{manifestId}/handover', [CourierApiController::class, 'handoverManifest'])->middleware('permission:couriers.manage');
        Route::post('/returns/save', [CourierApiController::class, 'saveReturn'])->middleware('permission:couriers.manage');
        Route::post('/returns/{returnId}/status', [CourierApiController::class, 'updateReturnStatus'])->middleware('permission:couriers.manage');
        Route::post('/failed/{caseId}', [CourierApiController::class, 'updateFailedCase'])->middleware('permission:couriers.manage');
        Route::post('/exceptions/save', [CourierApiController::class, 'saveException'])->middleware('permission:couriers.manage');
        Route::post('/exceptions/{exceptionId}/resolve', [CourierApiController::class, 'resolveException'])->middleware('permission:couriers.manage');
        Route::post('/api-logs/{logId}/retry', [CourierApiController::class, 'retryApiLog'])->middleware('permission:couriers.manage');
        Route::post('/settlements/save', [CourierApiController::class, 'saveSettlement'])->middleware('permission:finance.manage');
        Route::post('/delivery-men/save', [CourierApiController::class, 'saveDeliveryMen'])->middleware('permission:couriers.manage');
    });

    // Integrations Diagnostics, Website Connect, Store Sync, Tracking, Order Security & API Management
    Route::middleware('permission:settings.integrations.manage')->group(function (): void {
        Route::post('/integrations/courier-test', [ErpSyncApiController::class, 'courierTest']);
        Route::post('/integrations/pixel-test', [ErpSyncApiController::class, 'pixelTest']);
        Route::get('/website-connect/state', [ErpSyncApiController::class, 'websiteConnectState']);
        Route::post('/website-connect/config', [ErpSyncApiController::class, 'websiteConnectConfig']);
        Route::post('/website-connect/diagnostics', [ErpSyncApiController::class, 'websiteConnectDiagnostics']);
        Route::get('/store-sync', [ErpSyncApiController::class, 'storeSyncState']);
        Route::post('/store-sync/config', [ErpSyncApiController::class, 'storeSyncConfig']);
        Route::post('/store-sync/rules', [ErpSyncApiController::class, 'storeSyncRules']);
        Route::post('/store-sync/run', [ErpSyncApiController::class, 'storeSyncRun']);
        Route::post('/store-sync/retry', [ErpSyncApiController::class, 'storeSyncRetry']);
        Route::get('/tracking/overview', [ErpSyncApiController::class, 'trackingOverview']);
        Route::post('/tracking/config', [ErpSyncApiController::class, 'trackingConfig']);
        Route::post('/tracking/test-event', [ErpSyncApiController::class, 'trackingTestEvent']);
        Route::get('/order-security/state', [ErpSyncApiController::class, 'orderSecurityState']);
        Route::post('/order-security/settings', [ErpSyncApiController::class, 'orderSecuritySettings']);
        Route::post('/order-security/fraud-check', [CourierApiController::class, 'fraudCheck']);
        Route::post('/order-security/evaluate-order', [ErpSyncApiController::class, 'evaluateOrderSecurity']);
        Route::post('/order-security/otp/send', [ErpSyncApiController::class, 'sendSecurityOtp']);
        Route::post('/order-security/otp/verify', [ErpSyncApiController::class, 'verifySecurityOtp']);
        Route::post('/order-security/blocklist', [ErpSyncApiController::class, 'saveBlocklistRule']);
        Route::post('/order-security/review-queue/{id}/action', [ErpSyncApiController::class, 'reviewQueueAction']);
        Route::get('/api-management/state', [ErpSyncApiController::class, 'apiManagementState']);
        Route::post('/api-management/tokens', [ErpSyncApiController::class, 'saveApiToken']);
        Route::post('/api-management/keys', [ErpSyncApiController::class, 'saveApiKey']);
        Route::post('/api-management/webhooks', [ErpSyncApiController::class, 'saveWebhook']);
        Route::post('/api-management/callbacks', [ErpSyncApiController::class, 'saveCallback']);
        Route::post('/api-management/settings', [ErpSyncApiController::class, 'saveGatewaySettings']);
        Route::post('/api-management/errors/{id}/resolve', [ErpSyncApiController::class, 'resolveApiError']);
    });
});
