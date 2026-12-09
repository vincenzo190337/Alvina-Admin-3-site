<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\BeautyParlourController;
use App\Http\Controllers\Api\CourierApiController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\ErpSyncApiController;
use App\Http\Controllers\Api\ExternalV1Controller;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\HrStaffController;
use App\Http\Controllers\Api\IntegrationsController;
use App\Http\Controllers\Api\InventoryPurchaseController;
use App\Http\Controllers\Api\LandingAbTestingController;
use App\Http\Controllers\Api\LandingFormsLeadsController;
use App\Http\Controllers\Api\LandingPagesController;
use App\Http\Controllers\Api\MediaGalleryController;
use App\Http\Controllers\Api\NotificationApiController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\OrderExchangeReturnController;
use App\Http\Controllers\Api\PaymentGatewayController;
use App\Http\Controllers\Api\PosCashierController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\PromotionLoyaltyController;
use App\Http\Controllers\Api\SecurityController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\StorefrontApiController;
use App\Http\Controllers\Api\SystemController;
use Illuminate\Support\Facades\Route;

// Public Health & Sanctum Auth Endpoints (/api/v1/*)
Route::get('/health', [ErpSyncApiController::class, 'health']);

Route::prefix('auth')->group(function (): void {
    Route::get('/csrf', [AuthController::class, 'csrf']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
});

// Public Storefront & Beauty Parlour Routes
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

        Route::get('/landing/{slug}', [LandingPagesController::class, 'resolvePublic']);
        Route::post('/landing-form-submit', [LandingFormsLeadsController::class, 'submitPublic'])
            ->middleware('blocklist.check');
        Route::post('/landing-event', [LandingAbTestingController::class, 'trackEvent']);
        Route::post('/payments/initiate', [PaymentGatewayController::class, 'initiateStorefrontGateway'])->middleware('blocklist.check');
        Route::match(['get', 'post'], '/payments/callback/{provider}', [PaymentGatewayController::class, 'handleStorefrontCallback']);
        Route::post('/payments/ipn/{provider}', [PaymentGatewayController::class, 'handleStorefrontIpn']);
    });

    Route::prefix('beauty')->group(function (): void {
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

// Public Webhooks & Media Asset Serving
Route::post('/webhooks/courier/{courierCode}', [CourierApiController::class, 'webhook']);
Route::get('/media/{filename}', [MediaGalleryController::class, 'serve'])
    ->where('filename', '[A-Za-z0-9._-]+');

// External Website / Mobile App Token API Routes
Route::prefix('external')->middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/products', [ExternalV1Controller::class, 'products'])
        ->middleware('api.v1.token:products:read');
    Route::get('/orders', [ExternalV1Controller::class, 'orders'])
        ->middleware('api.v1.token:orders:read');
    Route::post('/orders', [ExternalV1Controller::class, 'createOrder'])
        ->middleware(['api.v1.token:orders:write', 'blocklist.check']);
});

// Authenticated Admin API v1 Routes
Route::middleware(['auth:sanctum', 'admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/bootstrap', [ErpSyncApiController::class, 'state']);
    Route::post('/erp/sync', [ErpSyncApiController::class, 'sync']);

    // Products, Catalog & Inventory
    Route::get('/products', [ProductController::class, 'index'])->middleware('permission:products.view');
    Route::post('/products', [ProductController::class, 'store'])->middleware('permission:products.manage');
    Route::patch('/products/{product}', [ProductController::class, 'update'])->middleware('permission:products.manage');
    Route::post('/products/save', [ProductController::class, 'saveFrontend'])->middleware('permission:products.manage');
    Route::post('/products/delete', [ProductController::class, 'deleteFrontend'])->middleware('permission:products.manage');
    Route::get('/catalog/categories', [ProductController::class, 'categories'])->middleware('permission:products.view');
    Route::post('/catalog/categories/save', [ProductController::class, 'saveCategory'])->middleware('permission:products.manage');
    Route::post('/catalog/categories/delete', [ProductController::class, 'deleteCategory'])->middleware('permission:products.manage');
    Route::get('/catalog/attributes', [ProductController::class, 'attributes'])->middleware('permission:products.view');
    Route::post('/catalog/attributes/save', [ProductController::class, 'saveAttributes'])->middleware('permission:products.manage');
    Route::get('/catalog/variants', [ProductController::class, 'variants'])->middleware('permission:products.view');
    Route::post('/catalog/variants/save', [ProductController::class, 'saveVariants'])->middleware('permission:products.manage');
    Route::post('/catalog/brands/save', [ProductController::class, 'saveBrands'])->middleware('permission:products.manage');
    Route::post('/catalog/bundles/save', [ProductController::class, 'saveBundles'])->middleware('permission:products.manage');
    Route::post('/catalog/size-guides/save', [ProductController::class, 'saveSizeGuides'])->middleware('permission:products.manage');
    Route::post('/catalog/price-history/save', [ProductController::class, 'savePriceHistory'])->middleware('permission:products.manage');

    Route::post('/inventory/transfer', [InventoryPurchaseController::class, 'transferStock'])->middleware('permission:inventory.manage');
    Route::post('/inventory/transfers/save', [InventoryPurchaseController::class, 'saveStockTransfers'])->middleware('permission:inventory.manage');
    Route::post('/inventory/adjust', [InventoryPurchaseController::class, 'adjustStock'])->middleware('permission:inventory.manage');
    Route::post('/inventory/audits/save', [InventoryPurchaseController::class, 'saveAudit'])->middleware('permission:inventory.manage');
    Route::post('/inventory/warehouses/save', [InventoryPurchaseController::class, 'saveWarehouses'])->middleware('permission:inventory.manage');
    Route::post('/inventory/stores/save', [InventoryPurchaseController::class, 'saveStores'])->middleware('permission:inventory.manage');
    Route::post('/purchases/suppliers/save', [InventoryPurchaseController::class, 'saveSuppliers'])->middleware('permission:inventory.manage');
    Route::post('/purchases/save', [InventoryPurchaseController::class, 'savePurchases'])->middleware('permission:inventory.manage');

    // Orders, Preorders, Exchanges, Returns & POS
    Route::get('/orders', [OrderController::class, 'index'])->middleware('permission:orders.view');
    Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus'])->middleware('permission:orders.manage');
    Route::delete('/orders/{order}', [OrderController::class, 'deleteOrder'])->middleware('permission:orders.delete');
    Route::post('/orders/save', [OrderController::class, 'saveOrder'])->middleware('permission:orders.manage');
    Route::post('/orders/status', [OrderController::class, 'updateStatus'])->middleware('permission:orders.manage');
    Route::post('/orders/courier-refresh', [ErpSyncApiController::class, 'courierRefresh'])->middleware('permission:orders.manage');
    Route::post('/orders/delete', [OrderController::class, 'deleteOrder'])->middleware('permission:orders.delete');
    Route::post('/orders/restore', [OrderController::class, 'restoreOrder'])->middleware('permission:orders.manage');
    Route::post('/orders/purge', [OrderController::class, 'purgeOrder'])->middleware('permission:orders.delete');

    Route::get('/preorders', [OrderController::class, 'preorders'])->middleware('permission:orders.view');
    Route::post('/preorders/save', [OrderController::class, 'savePreorder'])->middleware('permission:orders.manage');
    Route::post('/preorders/delete', [OrderController::class, 'deletePreorder'])->middleware('permission:orders.delete');

    Route::post('/exchanges/save', [OrderExchangeReturnController::class, 'saveExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/status', [OrderExchangeReturnController::class, 'updateExchangeStatus'])->middleware('permission:orders.manage');
    Route::post('/exchanges/receive-accept', [OrderExchangeReturnController::class, 'receiveAcceptExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/inspect', [OrderExchangeReturnController::class, 'inspectExchange'])->middleware('permission:orders.manage');
    Route::post('/exchanges/policy', [OrderExchangeReturnController::class, 'saveExchangePolicy'])->middleware('permission:orders.manage');
    Route::post('/returns/save', [OrderExchangeReturnController::class, 'saveReturn'])->middleware('permission:orders.manage');
    Route::post('/returns/delete', [OrderExchangeReturnController::class, 'deleteReturn'])->middleware('permission:orders.delete');
    Route::post('/returns/process', [OrderExchangeReturnController::class, 'processReturn'])->middleware('permission:orders.manage');

    Route::get('/pos/cashier-sessions', [PosCashierController::class, 'cashierSessions'])->middleware('permission:pos.manage');
    Route::post('/pos/cashier-sessions/save', [PosCashierController::class, 'syncCashierSessions'])->middleware('permission:pos.manage');
    Route::post('/pos/cashier/deposit-approve', [PosCashierController::class, 'approveDeposit'])->middleware('permission:finance.manage');
    Route::get('/pos/held-bills', [PosCashierController::class, 'heldBills'])->middleware('permission:pos.manage');
    Route::post('/pos/held-bills/save', [PosCashierController::class, 'holdBill'])->middleware('permission:pos.manage');
    Route::post('/pos/held-bills/{billRef}/status', [PosCashierController::class, 'resumeOrDeleteHeldBill'])->middleware('permission:pos.manage');
    Route::post('/pos/sales', [PosCashierController::class, 'createPosSale'])->middleware('permission:pos.manage');
    Route::post('/pos/exchange', [PosCashierController::class, 'posExchange'])->middleware('permission:pos.manage');

    // Customers, CRM, Loyalty, Coupons, Gift Cards, Flash Sales & Referrals
    Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:customers.view');
    Route::post('/customers/save', [CustomerController::class, 'save'])->middleware('permission:customers.manage');
    Route::post('/customers/{customer}/toggle-block', [CustomerController::class, 'toggleBlock'])->middleware('permission:customers.block');
    Route::post('/customers/import', [CustomerController::class, 'importBatch'])->middleware('permission:customers.manage');
    Route::post('/customers/notes/save', [CustomerController::class, 'saveNotes'])->middleware('permission:customers.manage');
    Route::post('/customers/groups/save', [CustomerController::class, 'saveGroups'])->middleware('permission:customers.manage');
    Route::post('/customers/segments/save', [CustomerController::class, 'saveSegments'])->middleware('permission:customers.manage');
    Route::post('/customers/risk-logs/save', [CustomerController::class, 'saveRiskLogs'])->middleware('permission:customers.manage');
    Route::post('/customers/risk-config/save', [CustomerController::class, 'saveRiskConfig'])->middleware('permission:customers.manage');
    Route::post('/customers/status-rules/save', [CustomerController::class, 'saveStatusRules'])->middleware('permission:customers.manage');
    Route::post('/customers/discount-references/save', [CustomerController::class, 'saveDiscountReferences'])->middleware('permission:marketing.manage');

    Route::post('/coupons/save', [PromotionLoyaltyController::class, 'saveCoupon'])->middleware('permission:marketing.manage');
    Route::post('/coupons/delete', [PromotionLoyaltyController::class, 'deleteCoupon'])->middleware('permission:marketing.manage');
    Route::post('/flash-sales/save', [PromotionLoyaltyController::class, 'saveFlashSale'])->middleware('permission:marketing.manage');
    Route::post('/flash-sales/delete', [PromotionLoyaltyController::class, 'deleteFlashSale'])->middleware('permission:marketing.manage');
    Route::post('/gift-cards/save', [PromotionLoyaltyController::class, 'saveGiftCard'])->middleware('permission:marketing.manage');
    Route::post('/gift-cards/redeem', [PromotionLoyaltyController::class, 'redeemGiftCard'])->middleware('permission:marketing.manage');
    Route::post('/loyalty/save', [PromotionLoyaltyController::class, 'saveLoyalty'])->middleware('permission:marketing.manage');
    Route::post('/loyalty/rules/save', [PromotionLoyaltyController::class, 'saveLoyaltyRules'])->middleware('permission:marketing.manage');
    Route::post('/loyalty/tiers/save', [PromotionLoyaltyController::class, 'saveMembershipTiers'])->middleware('permission:marketing.manage');
    Route::post('/affiliates/save', [PromotionLoyaltyController::class, 'saveAffiliate'])->middleware('permission:marketing.manage');
    Route::post('/affiliates/config/save', [PromotionLoyaltyController::class, 'saveAffiliateConfig'])->middleware('permission:marketing.manage');
    Route::post('/referrals/referrers/save', [PromotionLoyaltyController::class, 'saveReferrers'])->middleware('permission:marketing.manage');
    Route::post('/referrals/config/save', [PromotionLoyaltyController::class, 'saveReferralConfig'])->middleware('permission:marketing.manage');
    Route::post('/referrals/rewards/save', [PromotionLoyaltyController::class, 'saveReferralRewards'])->middleware('permission:marketing.manage');
    Route::post('/referrals/rewards/{rewardId}/action', [PromotionLoyaltyController::class, 'actionReferralReward'])->middleware('permission:marketing.manage');

    Route::get('/storefront/cart-sessions', [StorefrontApiController::class, 'cartSessions'])->middleware('permission:orders.view');
    Route::post('/storefront/newsletter/delete', [StorefrontApiController::class, 'newsletterUnsubscribe'])->middleware('permission:marketing.manage');

    // Couriers
    Route::get('/couriers/state', [CourierApiController::class, 'state'])->middleware('permission:couriers.view');
    Route::post('/couriers/save', [CourierApiController::class, 'saveCourier'])->middleware('permission:couriers.manage');
    Route::post('/couriers/delete', [CourierApiController::class, 'deleteCourier'])->middleware('permission:couriers.manage');
    Route::post('/couriers/test', [CourierApiController::class, 'testConnection'])->middleware('permission:couriers.manage');
    Route::post('/couriers/fraud-check', [CourierApiController::class, 'fraudCheck'])->middleware('permission:couriers.manage');
    Route::get('/couriers/fraud-checks', [CourierApiController::class, 'fraudChecks'])->middleware('permission:couriers.view');
    Route::post('/couriers/dispatch', [CourierApiController::class, 'dispatch'])->middleware('permission:couriers.manage');
    Route::post('/couriers/bulk-dispatch', [CourierApiController::class, 'bulkDispatch'])->middleware('permission:couriers.manage');
    Route::post('/couriers/shipments/{shipmentId}/cancel', [CourierApiController::class, 'cancelShipment'])->middleware('permission:couriers.manage');
    Route::post('/couriers/refresh', [CourierApiController::class, 'refreshTracking'])->middleware('permission:couriers.manage');
    Route::post('/couriers/tracking-event', [CourierApiController::class, 'recordTrackingEvent'])->middleware('permission:couriers.manage');
    Route::post('/couriers/pickups/save', [CourierApiController::class, 'savePickup'])->middleware('permission:couriers.manage');
    Route::post('/couriers/pickups/{pickupId}/status', [CourierApiController::class, 'updatePickupStatus'])->middleware('permission:couriers.manage');
    Route::post('/couriers/manifests/save', [CourierApiController::class, 'saveManifest'])->middleware('permission:couriers.manage');
    Route::post('/couriers/manifests/{manifestId}/handover', [CourierApiController::class, 'handoverManifest'])->middleware('permission:couriers.manage');
    Route::post('/couriers/returns/save', [CourierApiController::class, 'saveReturn'])->middleware('permission:couriers.manage');
    Route::post('/couriers/returns/{returnId}/status', [CourierApiController::class, 'updateReturnStatus'])->middleware('permission:couriers.manage');
    Route::post('/couriers/failed/{caseId}', [CourierApiController::class, 'updateFailedCase'])->middleware('permission:couriers.manage');
    Route::post('/couriers/exceptions/save', [CourierApiController::class, 'saveException'])->middleware('permission:couriers.manage');
    Route::post('/couriers/exceptions/{exceptionId}/resolve', [CourierApiController::class, 'resolveException'])->middleware('permission:couriers.manage');
    Route::post('/couriers/api-logs/{logId}/retry', [CourierApiController::class, 'retryApiLog'])->middleware('permission:couriers.manage');
    Route::post('/couriers/settlements/save', [CourierApiController::class, 'saveSettlement'])->middleware('permission:finance.manage');
    Route::post('/couriers/delivery-men/save', [CourierApiController::class, 'saveDeliveryMen'])->middleware('permission:couriers.manage');

    // Payments & Finance
    Route::get('/finance/state', [FinanceController::class, 'state'])->middleware('permission:finance.view');
    Route::get('/finance/summary', [FinanceController::class, 'summary'])->middleware('permission:finance.view');
    Route::post('/finance/transactions', [FinanceController::class, 'storeTransaction'])->middleware('permission:finance.manage');
    Route::post('/finance/transactions/save', [FinanceController::class, 'saveTransactions'])->middleware('permission:finance.manage');
    Route::post('/finance/bank-accounts/save', [FinanceController::class, 'saveBankAccounts'])->middleware('permission:finance.manage');
    Route::post('/finance/expenses/save', [FinanceController::class, 'saveExpenses'])->middleware('permission:finance.manage');
    Route::post('/finance/income-entries/save', [FinanceController::class, 'saveIncomeEntries'])->middleware('permission:finance.manage');
    Route::post('/finance/categories/save', [FinanceController::class, 'saveCategories'])->middleware('permission:finance.manage');
    Route::post('/finance/payables/save', [FinanceController::class, 'savePayables'])->middleware('permission:finance.manage');
    Route::post('/finance/receivables/save', [FinanceController::class, 'saveReceivables'])->middleware('permission:finance.manage');
    Route::post('/finance/advances/save', [FinanceController::class, 'saveAdvances'])->middleware('permission:finance.manage');
    Route::post('/finance/cash-movements/save', [FinanceController::class, 'saveCashMovements'])->middleware('permission:finance.manage');
    Route::post('/finance/reconciliations/save', [FinanceController::class, 'saveReconciliations'])->middleware('permission:finance.manage');
    Route::post('/finance/chart-of-accounts/save', [FinanceController::class, 'saveChartOfAccounts'])->middleware('permission:finance.manage');
    Route::post('/finance/journal-entries/save', [FinanceController::class, 'saveJournalEntries'])->middleware('permission:finance.manage');
    Route::post('/finance/tax-rules/save', [FinanceController::class, 'saveTaxRules'])->middleware('permission:finance.manage');
    Route::post('/finance/tax-records/save', [FinanceController::class, 'saveTaxRecords'])->middleware('permission:finance.manage');
    Route::post('/finance/budgets/save', [FinanceController::class, 'saveBudgets'])->middleware('permission:finance.manage');
    Route::post('/finance/transfer', [FinanceController::class, 'transfer'])->middleware('permission:finance.manage');
    Route::get('/payments/refunds', [PaymentGatewayController::class, 'refunds'])->middleware('permission:finance.view');
    Route::post('/payments/methods/save', [PaymentGatewayController::class, 'savePaymentMethods'])->middleware('permission:finance.manage');
    Route::post('/payments/bank-verify', [PaymentGatewayController::class, 'verifyBankTransfer'])->middleware('permission:finance.manage');
    Route::post('/payments/gateway-config', [PaymentGatewayController::class, 'saveGatewayConfig'])->middleware('permission:settings.manage');
    Route::post('/payments/gateway-test', [PaymentGatewayController::class, 'testGateway'])->middleware('permission:settings.manage');
    Route::post('/affiliates/payout', [ErpSyncApiController::class, 'processAffiliatePayout'])->middleware('permission:finance.manage');

    // Beauty Parlour Admin (10 Main Menus + 17 Granular Permissions)
    Route::get('/beauty/dashboard', [BeautyParlourController::class, 'dashboard'])->middleware('permission:beauty.dashboard.view|beauty.view');
    Route::get('/beauty/bookings', [BeautyParlourController::class, 'index'])->middleware('permission:beauty.bookings.manage|beauty.dashboard.view|beauty.view');
    Route::post('/beauty/catalog/save', [BeautyParlourController::class, 'saveCatalogCollection'])->middleware('permission:beauty.services.manage|beauty.settings.manage|beauty.manage');
    Route::post('/beauty/bookings/create', [BeautyParlourController::class, 'store'])->middleware('permission:beauty.bookings.manage|beauty.manage');
    Route::post('/beauty/bookings/{booking}/action', [BeautyParlourController::class, 'bookingAction'])->middleware('permission:beauty.bookings.manage|beauty.bookings.confirm|beauty.bookings.cancel|beauty.manage');
    Route::post('/beauty/branches/slot-block', [BeautyParlourController::class, 'toggleSlotBlock'])->middleware('permission:beauty.artists.manage|beauty.bookings.manage|beauty.manage');
    Route::post('/beauty/reviews/{review}/action', [BeautyParlourController::class, 'reviewAction'])->middleware('permission:beauty.customers.view|beauty.reviews.manage|beauty.manage');
    Route::post('/beauty/invoices', [BeautyParlourController::class, 'createInvoice'])->middleware('permission:beauty.invoices.create');
    Route::post('/beauty/invoices/{invoice}/pay', [BeautyParlourController::class, 'collectInvoicePayment'])->middleware('permission:beauty.payments.collect');
    Route::post('/beauty/invoices/{invoice}/refund', [BeautyParlourController::class, 'refundInvoice'])->middleware('permission:beauty.refunds.process');
    Route::post('/beauty/inventory/adjust', [BeautyParlourController::class, 'adjustStock'])->middleware('permission:beauty.stock.adjust|beauty.inventory.manage');
    Route::get('/beauty/facility-care', [BeautyParlourController::class, 'facilityCareSummary'])->middleware('permission:beauty.facility_care.manage');
    Route::post('/beauty/facility-care', [BeautyParlourController::class, 'storeFacilityCare'])->middleware('permission:beauty.facility_care.manage');

    // HR & Operations
    Route::get('/hr/staff', [HrStaffController::class, 'index'])->middleware('permission:hr.view');
    Route::post('/hr/staff', [HrStaffController::class, 'store'])->middleware('permission:hr.manage');
    Route::post('/hr/staff/delete', [HrStaffController::class, 'destroy'])->middleware('permission:hr.manage');
    Route::post('/hr/staff/status', [HrStaffController::class, 'updateStatus'])->middleware('permission:hr.manage');
    Route::post('/hr/staff/reset-password', [HrStaffController::class, 'resetPassword'])->middleware('permission:hr.manage');
    Route::post('/hr/attendance/save', [HrStaffController::class, 'saveAttendance'])->middleware('permission:hr.manage');
    Route::post('/hr/leaves/save', [HrStaffController::class, 'saveLeaves'])->middleware('permission:hr.manage');
    Route::post('/hr/payroll/save', [HrStaffController::class, 'savePayroll'])->middleware('permission:hr.manage');
    Route::post('/hr/collections/save', [HrStaffController::class, 'saveCollection'])->middleware('permission:hr.manage');
    Route::get('/tasks', [HrStaffController::class, 'tasks'])->middleware('permission:operations.view');
    Route::post('/tasks/save', [HrStaffController::class, 'saveTask'])->middleware('permission:operations.manage');

    // Website, Marketing, Landings & Media
    Route::post('/website/cms', [ErpSyncApiController::class, 'saveWebsiteCms'])->middleware('permission:website.manage');
    Route::prefix('media')->middleware('permission:media.manage')->group(function (): void {
        Route::get('/', [MediaGalleryController::class, 'index']);
        Route::post('/upload', [MediaGalleryController::class, 'upload']);
        Route::delete('/{id}', [MediaGalleryController::class, 'destroy']);
    });
    Route::prefix('landings')->middleware('permission:landings.manage')->group(function (): void {
        Route::get('/', [LandingPagesController::class, 'index']);
        Route::post('/save', [LandingPagesController::class, 'save']);
        Route::post('/{id}/rollback', [LandingPagesController::class, 'rollback']);
        Route::get('/{id}/export', [LandingPagesController::class, 'exportBackup']);
        Route::post('/restore', [LandingPagesController::class, 'restoreBackup']);
        Route::post('/import-code', [LandingPagesController::class, 'importCode']);
        Route::post('/templates/save', [ErpSyncApiController::class, 'saveLandingTemplate']);
        Route::post('/templates/delete', [ErpSyncApiController::class, 'deleteLandingTemplate']);
        Route::get('/forms-leads', [LandingFormsLeadsController::class, 'index']);
        Route::post('/forms/save', [LandingFormsLeadsController::class, 'saveForm']);
        Route::delete('/forms/{id}', [LandingFormsLeadsController::class, 'deleteForm']);
        Route::post('/leads/{id}', [LandingFormsLeadsController::class, 'updateLead']);
        Route::post('/lead-settings/save', [LandingFormsLeadsController::class, 'saveSettings']);
        Route::get('/ab-experiments', [LandingAbTestingController::class, 'index']);
        Route::post('/ab-experiments/save', [LandingAbTestingController::class, 'save']);
        Route::post('/ab-experiments/{id}/status', [LandingAbTestingController::class, 'updateStatus']);
        Route::post('/ab-experiments/{id}/winner', [LandingAbTestingController::class, 'selectWinner']);
    });

    // Integrations, Notifications, Settings, Backups & Security
    Route::prefix('integrations')->middleware('permission:settings.integrations.manage')->group(function (): void {
        Route::get('/overview', [IntegrationsController::class, 'overview']);
        Route::post('/providers', [IntegrationsController::class, 'saveProvider']);
        Route::post('/tokens', [IntegrationsController::class, 'createToken']);
        Route::post('/courier-test', [ErpSyncApiController::class, 'courierTest']);
        Route::post('/pixel-test', [ErpSyncApiController::class, 'pixelTest']);
    });

    Route::get('/notifications', [NotificationApiController::class, 'index']);
    Route::post('/notifications/{notification}/read', [NotificationApiController::class, 'markRead']);

    Route::prefix('settings')->group(function (): void {
        Route::get('/state', [SettingsController::class, 'state'])->middleware('permission:settings.view');
        Route::post('/save', [SettingsController::class, 'saveSection'])->middleware('permission:settings.manage');
        Route::post('/restore-previous', [SettingsController::class, 'restorePrevious'])->middleware('permission:settings.manage');
        Route::post('/notifications/test', [SettingsController::class, 'sendTestNotification'])->middleware('permission:settings.notifications.manage');
    });

    Route::prefix('backups')->group(function (): void {
        Route::post('/create', [BackupController::class, 'create'])->middleware('permission:settings.backup.create');
        Route::post('/export-sanitized', [BackupController::class, 'exportSanitized'])->middleware('permission:settings.backup.create');
        Route::post('/{backupId}/verify', [BackupController::class, 'verify'])->middleware('permission:settings.backup.create');
        Route::post('/{backupId}/pin', [BackupController::class, 'pin'])->middleware('permission:settings.backup.create');
        Route::delete('/{backupId}', [BackupController::class, 'destroy'])->middleware('permission:settings.backup.create');
        Route::post('/cleanup', [BackupController::class, 'cleanup'])->middleware('permission:settings.backup.create');
        Route::post('/storage-targets', [BackupController::class, 'saveStorageTarget'])->middleware('permission:settings.backup.create');
        Route::post('/restore/precheck', [BackupController::class, 'precheck'])->middleware('permission:settings.backup.restore');
        Route::post('/restore/execute', [BackupController::class, 'executeRestore'])->middleware('permission:settings.backup.restore');
        Route::middleware('founder.only')->group(function (): void {
            Route::post('/danger-zone/preview', [BackupController::class, 'previewDangerZone']);
            Route::post('/danger-zone/execute', [BackupController::class, 'executeDangerZone']);
        });
    });

    Route::prefix('admin')->middleware('permission:settings.security.manage')->group(function (): void {
        Route::post('/credentials/update', [SecurityController::class, 'updateCredentials']);
        Route::post('/security/2fa', [SecurityController::class, 'manage2FA']);
        Route::post('/security/sessions', [SecurityController::class, 'manageSessions']);
        Route::post('/security/logs/clear', [SecurityController::class, 'clearLogs']);
        Route::post('/privacy/request', [SecurityController::class, 'privacyRequest']);
    });

    Route::get('/system/diagnostics', [SystemController::class, 'diagnostics'])->middleware('permission:settings.system.manage');
    Route::post('/maintenance/action', [SystemController::class, 'maintenanceAction'])->middleware('permission:settings.system.manage');
});
