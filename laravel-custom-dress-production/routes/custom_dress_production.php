<?php

use App\Http\Controllers\CustomDress\AutomaticBillingController;
use App\Http\Controllers\CustomDress\CustomerLookupController;
use App\Http\Controllers\CustomDress\DesignCatalogController;
use App\Http\Controllers\CustomDress\KarigorManagementController;
use App\Http\Controllers\CustomDress\OrderBookController;
use App\Http\Controllers\CustomDress\ProductionController;
use App\Http\Controllers\CustomDress\ProductionCostsController;
use App\Http\Controllers\CustomDress\QualityCheckController;
use App\Http\Controllers\CustomDress\ReadyToShipController;
use App\Http\Controllers\CustomDress\ReportsController;
use App\Http\Controllers\CustomDress\SettingsController;
use App\Http\Controllers\CustomDress\TailoringController;
use App\Http\Controllers\CustomDress\TailorManagementController;
use Illuminate\Support\Facades\Route;

/**
 * ALVINA — Orders -> Custom Dress Production
 * STRICTLY FLAT 13-PAGE ROUTE STRUCTURE (No nested submenu groups).
 */
Route::middleware(['auth:sanctum', 'verified'])
    ->prefix('admin/orders/custom-dress-production')
    ->name('admin.orders.custom-dress.')
    ->group(function () {
        // 1. Order Book
        Route::get('order-book', [OrderBookController::class, 'index'])->name('order-book');
        Route::post('order-book', [OrderBookController::class, 'store'])->name('order-book.store');
        Route::post('order-book/{order}/duplicate', [OrderBookController::class, 'duplicate'])->name('order-book.duplicate');
        Route::post('order-book/{order}/cancel', [OrderBookController::class, 'cancel'])->name('order-book.cancel');
        Route::post('order-book/import', [OrderBookController::class, 'import'])->name('order-book.import');

        // 2. Design Catalog
        Route::get('design-catalog', [DesignCatalogController::class, 'index'])->name('design-catalog');
        Route::post('design-catalog', [DesignCatalogController::class, 'store'])->name('design-catalog.store');
        Route::patch('design-catalog/{design}/status', [DesignCatalogController::class, 'updateStatus'])->name('design-catalog.status');

        // 3. Production (Karigor Pipeline)
        Route::get('production', [ProductionController::class, 'index'])->name('production');
        Route::post('production/assign', [ProductionController::class, 'assign'])->name('production.assign');
        Route::post('production/{assignment}/send', [ProductionController::class, 'markSent'])->name('production.send');
        Route::post('production/{assignment}/receive', [ProductionController::class, 'receive'])->name('production.receive');

        // 4. Karigor Management
        Route::get('karigor-management', [KarigorManagementController::class, 'index'])->name('karigors');
        Route::post('karigor-management', [KarigorManagementController::class, 'store'])->name('karigors.store');
        Route::post('karigor-management/{karigor}/payments', [KarigorManagementController::class, 'recordPayment'])->name('karigors.pay');

        // 5. Tailoring
        Route::get('tailoring', [TailoringController::class, 'index'])->name('tailoring');
        Route::post('tailoring/assign', [TailoringController::class, 'assign'])->name('tailoring.assign');
        Route::post('tailoring/{assignment}/send', [TailoringController::class, 'markSent'])->name('tailoring.send');
        Route::post('tailoring/{assignment}/receive', [TailoringController::class, 'receive'])->name('tailoring.receive');

        // 6. Tailor Management
        Route::get('tailor-management', [TailorManagementController::class, 'index'])->name('tailors');
        Route::post('tailor-management', [TailorManagementController::class, 'store'])->name('tailors.store');
        Route::post('tailor-management/{tailor}/payments', [TailorManagementController::class, 'recordPayment'])->name('tailors.pay');

        // 7. Quality Check
        Route::get('quality-check', [QualityCheckController::class, 'index'])->name('quality-check');
        Route::post('quality-check', [QualityCheckController::class, 'store'])->name('quality-check.store');

        // 8. Ready to Ship
        Route::get('ready-to-ship', [ReadyToShipController::class, 'index'])->name('ready-to-ship');
        Route::post('ready-to-ship/book', [ReadyToShipController::class, 'book'])->name('ready-to-ship.book');
        Route::post('ready-to-ship/dispatch', [ReadyToShipController::class, 'dispatchOrder'])->name('ready-to-ship.dispatch');

        // 9. Customer Lookup
        Route::get('customer-lookup', [CustomerLookupController::class, 'lookup'])->name('customer-lookup');
        Route::post('customer-lookup/addresses', [CustomerLookupController::class, 'storeAddress'])->name('customer-lookup.address');

        // 10. Automatic Billing
        Route::get('automatic-billing', [AutomaticBillingController::class, 'index'])->name('automatic-billing');
        Route::post('automatic-billing', [AutomaticBillingController::class, 'generate'])->name('automatic-billing.generate');

        // 11. Production Costs
        Route::get('production-costs', [ProductionCostsController::class, 'index'])->name('production-costs');
        Route::post('production-costs/{orderItem}', [ProductionCostsController::class, 'updateItemCost'])->name('production-costs.update');

        // 12. Reports
        Route::get('reports', [ReportsController::class, 'index'])->name('reports');

        // 13. Settings
        Route::get('settings', [SettingsController::class, 'show'])->name('settings');
        Route::post('settings', [SettingsController::class, 'update'])->name('settings.update');
    });
