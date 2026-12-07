<?php

use App\Http\Controllers\Admin\AdminIntegrationsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/integrations', [AdminIntegrationsController::class, 'overview'])->name('integrations.index');
    Route::get('/integrations/connections', [AdminIntegrationsController::class, 'connections'])->name('integrations.connections');
    Route::post('/integrations/providers', [AdminIntegrationsController::class, 'saveProvider'])->name('integrations.providers.save');
    Route::post('/integrations/providers/{key}/test', [AdminIntegrationsController::class, 'testProvider'])->name('integrations.providers.test');
    Route::get('/integrations/website-connect', [AdminIntegrationsController::class, 'websiteConnect'])->name('integrations.website-connect');
    Route::post('/integrations/website-connect', [AdminIntegrationsController::class, 'saveWebsiteConnect'])->name('integrations.website-connect.save');
    Route::post('/integrations/website-connect/diagnostics', [AdminIntegrationsController::class, 'runWebsiteDiagnostics'])->name('integrations.website-connect.diagnostics');
    Route::get('/integrations/store-sync', [AdminIntegrationsController::class, 'storeSync'])->name('integrations.store-sync');
    Route::post('/integrations/store-sync/run', [AdminIntegrationsController::class, 'runStoreSync'])->name('integrations.store-sync.run');
    Route::post('/integrations/store-sync/rules', [AdminIntegrationsController::class, 'saveStoreSyncRules'])->name('integrations.store-sync.rules');
    Route::get('/integrations/tracking', [AdminIntegrationsController::class, 'tracking'])->name('integrations.tracking');
    Route::post('/integrations/tracking', [AdminIntegrationsController::class, 'saveTracking'])->name('integrations.tracking.save');
    Route::post('/integrations/tracking/test-event', [AdminIntegrationsController::class, 'testTrackingEvent'])->name('integrations.tracking.test');
    Route::get('/integrations/order-security', [AdminIntegrationsController::class, 'orderSecurity'])->name('integrations.order-security');
    Route::post('/integrations/order-security', [AdminIntegrationsController::class, 'saveOrderSecurity'])->name('integrations.order-security.save');
    Route::post('/integrations/order-security/evaluate', [AdminIntegrationsController::class, 'evaluateOrderSecurity'])->name('integrations.order-security.evaluate');
    Route::get('/integrations/api-docs', [AdminIntegrationsController::class, 'apiDocs'])->name('integrations.api-docs');

    Route::middleware('module.enabled:api_webhooks')->group(function (): void {
        Route::get('/integrations/api-management', [AdminIntegrationsController::class, 'apiManagement'])->name('integrations.api-management');
        Route::post('/integrations/api-keys', [AdminIntegrationsController::class, 'storeApiKey'])->name('integrations.api-keys.store');
        Route::post('/integrations/api-keys/{apiKey}/revoke', [AdminIntegrationsController::class, 'revokeApiKey'])->name('integrations.api-keys.revoke');
        Route::post('/integrations/webhooks', [AdminIntegrationsController::class, 'storeWebhook'])->name('integrations.webhooks.store');
        Route::post('/integrations/webhooks/{id}/test', [AdminIntegrationsController::class, 'testWebhook'])->name('integrations.webhooks.test');
    });
});
