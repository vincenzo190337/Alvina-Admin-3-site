<?php

use App\Http\Controllers\Admin\AdminCourierController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/couriers', [AdminCourierController::class, 'index'])->name('couriers.index');
    Route::get('/couriers/overview', [AdminCourierController::class, 'overview'])->name('couriers.overview');
    Route::get('/couriers/accounts', [AdminCourierController::class, 'accounts'])->name('couriers.accounts');
    Route::post('/couriers/accounts', [AdminCourierController::class, 'saveAccount'])->name('couriers.accounts.save');
    Route::post('/couriers/{code}/toggle', [AdminCourierController::class, 'toggleCourier'])->name('couriers.toggle');
    Route::get('/couriers/personal-delivery', [AdminCourierController::class, 'personalDelivery'])->name('couriers.personal');
    Route::post('/couriers/personal-delivery', [AdminCourierController::class, 'assignPersonalDelivery'])->name('couriers.personal.assign');
    Route::get('/couriers/shipments', [AdminCourierController::class, 'shipments'])->name('couriers.shipments');
    Route::post('/couriers/dispatch', [AdminCourierController::class, 'dispatch'])->name('couriers.dispatch');
    Route::post('/couriers/bulk-dispatch', [AdminCourierController::class, 'bulkDispatch'])->name('couriers.bulk-dispatch');
    Route::post('/couriers/refresh', [AdminCourierController::class, 'refreshStatus'])->name('couriers.refresh');
    Route::get('/couriers/pickups', [AdminCourierController::class, 'pickups'])->name('couriers.pickups');
    Route::post('/couriers/pickups', [AdminCourierController::class, 'requestPickup'])->name('couriers.pickups.store');
    Route::get('/couriers/manifests', [AdminCourierController::class, 'manifests'])->name('couriers.manifests');
    Route::get('/couriers/tracking', [AdminCourierController::class, 'tracking'])->name('couriers.tracking');
    Route::get('/couriers/returns', [AdminCourierController::class, 'courierReturns'])->name('couriers.returns');
    Route::get('/couriers/failed', [AdminCourierController::class, 'failedDeliveries'])->name('couriers.failed');
    Route::get('/couriers/settlements', [AdminCourierController::class, 'settlements'])->name('couriers.settlements');
    Route::post('/couriers/settlements', [AdminCourierController::class, 'storeSettlement'])->name('couriers.settlements.store');
    Route::get('/couriers/claims', [AdminCourierController::class, 'claims'])->name('couriers.claims');
    Route::post('/couriers/claims', [AdminCourierController::class, 'storeClaim'])->name('couriers.claims.store');
    Route::patch('/couriers/claims/{claim}', [AdminCourierController::class, 'updateClaim'])->name('couriers.claims.update');
    Route::get('/couriers/zones', [AdminCourierController::class, 'zones'])->name('couriers.zones');
    Route::post('/couriers/zones', [AdminCourierController::class, 'saveZones'])->name('couriers.zones.save');
    Route::get('/couriers/fraud-check', [AdminCourierController::class, 'fraudCheckPage'])->name('couriers.fraud-check.page');
    Route::post('/couriers/fraud-check', [AdminCourierController::class, 'fraudCheck'])->name('couriers.fraud-check');
    Route::get('/couriers/logs', [AdminCourierController::class, 'apiLogs'])->name('couriers.logs');
});
