<?php

use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\BeautyParlourController;
use App\Http\Controllers\Api\CourierApiController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\ExternalV1Controller;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\HrStaffController;
use App\Http\Controllers\Api\IntegrationsController;
use App\Http\Controllers\Api\LandingAbTestingController;
use App\Http\Controllers\Api\LandingFormsLeadsController;
use App\Http\Controllers\Api\LandingPagesController;
use App\Http\Controllers\Api\MediaGalleryController;
use App\Http\Controllers\Api\NotificationApiController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SecurityController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\SystemController;
use Illuminate\Support\Facades\Route;

// Admin Authenticated Settings, Backup, Security, System & Domain Routes
Route::middleware(['auth:sanctum', 'admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    // 1. Settings & Audit State
    Route::prefix('settings')->group(function (): void {
        Route::get('/state', [SettingsController::class, 'state'])->middleware('permission:settings.view');
        Route::post('/save', [SettingsController::class, 'saveSection'])->middleware('permission:settings.manage');
        Route::post('/restore-previous', [SettingsController::class, 'restorePrevious'])->middleware('permission:settings.manage');
        Route::post('/notifications/test', [SettingsController::class, 'sendTestNotification'])
            ->middleware('permission:settings.notifications.manage');

        // Backups & Sanitized Exports
        Route::post('/backups/create', [BackupController::class, 'create'])
            ->middleware('permission:settings.backup.create');
        Route::post('/backups/export-sanitized', [BackupController::class, 'exportSanitized'])
            ->middleware('permission:settings.backup.create');
        Route::post('/backups/{backupId}/verify', [BackupController::class, 'verify'])
            ->middleware('permission:settings.backup.create');
        Route::post('/backups/{backupId}/pin', [BackupController::class, 'pin'])
            ->middleware('permission:settings.backup.create');
        Route::delete('/backups/{backupId}', [BackupController::class, 'destroy'])
            ->middleware('permission:settings.backup.create');
        Route::post('/backups/cleanup', [BackupController::class, 'cleanup'])
            ->middleware('permission:settings.backup.create');
        Route::post('/storage-targets', [BackupController::class, 'saveStorageTarget'])
            ->middleware('permission:settings.backup.create');

        // Verified Pre-check & Guarded Restore
        Route::post('/restore/precheck', [BackupController::class, 'precheck'])
            ->middleware('permission:settings.backup.restore');
        Route::post('/restore/execute', [BackupController::class, 'executeRestore'])
            ->middleware('permission:settings.backup.restore');

        // Founder-Only Danger Zone (HTTP 403 for all other roles)
        Route::middleware('founder.only')->group(function (): void {
            Route::post('/danger-zone/preview', [BackupController::class, 'previewDangerZone']);
            Route::post('/danger-zone/execute', [BackupController::class, 'executeDangerZone']);
        });

        // Security, Credentials, 2FA, Live Sessions & Privacy
        Route::middleware('permission:settings.security.manage')->group(function (): void {
            Route::post('/credentials/update', [SecurityController::class, 'updateCredentials']);
            Route::post('/security/2fa', [SecurityController::class, 'manage2FA']);
            Route::post('/security/sessions', [SecurityController::class, 'manageSessions']);
            Route::post('/security/logs/clear', [SecurityController::class, 'clearLogs']);
            Route::post('/privacy/request', [SecurityController::class, 'privacyRequest']);
        });
    });

    // 2. System Diagnostics & Cache Maintenance
    Route::get('/system/diagnostics', [SystemController::class, 'diagnostics'])
        ->middleware('permission:settings.system.manage');
    Route::post('/maintenance/action', [SystemController::class, 'maintenanceAction'])
        ->middleware('permission:settings.system.manage');

    // 3. Integrations & API Keys
    Route::prefix('integrations')->middleware('permission:settings.integrations.manage')->group(function (): void {
        Route::get('/overview', [IntegrationsController::class, 'overview']);
        Route::post('/providers', [IntegrationsController::class, 'saveProvider']);
        Route::post('/tokens', [IntegrationsController::class, 'createToken']);
    });

    // 4. Core ERP Domains (Dress, Skincare, Beauty Parlour, Finance, Staff & HR)
    Route::get('/orders', [OrderController::class, 'index'])->middleware('permission:orders.view');
    Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus'])->middleware('permission:orders.manage');
    Route::delete('/orders/{order}', [OrderController::class, 'destroy'])->middleware('permission:orders.delete');

    Route::get('/products', [ProductController::class, 'index'])->middleware('permission:products.view');
    Route::post('/products', [ProductController::class, 'store'])->middleware('permission:products.manage');
    Route::patch('/products/{product}', [ProductController::class, 'update'])->middleware('permission:products.manage');

    Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:customers.view');
    Route::post('/customers/{customer}/toggle-block', [CustomerController::class, 'toggleBlock'])->middleware('permission:customers.block');

    Route::get('/beauty-parlour/bookings', [BeautyParlourController::class, 'index'])->middleware('permission:beauty.view');
    Route::post('/beauty-parlour/bookings', [BeautyParlourController::class, 'store'])->middleware('permission:beauty.manage');

    Route::get('/finance/summary', [FinanceController::class, 'summary'])->middleware('permission:finance.view');
    Route::post('/finance/transactions', [FinanceController::class, 'storeTransaction'])->middleware('permission:finance.manage');

    Route::get('/hr/staff', [HrStaffController::class, 'index'])->middleware('permission:hr.view');
    Route::post('/hr/staff', [HrStaffController::class, 'store'])->middleware('permission:hr.manage');

    // 5. Couriers, Fraud Check & Notifications
    Route::post('/couriers/fraud-check', [CourierApiController::class, 'fraudCheck'])->middleware('permission:couriers.manage');
    Route::post('/couriers/dispatch', [CourierApiController::class, 'dispatch'])->middleware('permission:couriers.manage');

    Route::get('/notifications', [NotificationApiController::class, 'index']);
    Route::post('/notifications/{notification}/read', [NotificationApiController::class, 'markRead']);

    // 6. Media Gallery & Landing Pages V2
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
});

// Public Courier Tracking Webhooks
Route::post('/webhooks/courier/{courierCode}', [CourierApiController::class, 'webhook']);

// Public Media Asset Serving
Route::get('/media/{filename}', [MediaGalleryController::class, 'serve'])
    ->where('filename', '[A-Za-z0-9._-]+');

// Public Storefront Landing Routes
Route::prefix('storefront')->middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/landing/{slug}', [LandingPagesController::class, 'resolvePublic']);
    Route::post('/landing-form-submit', [LandingFormsLeadsController::class, 'submitPublic'])
        ->middleware('blocklist.check');
    Route::post('/landing-event', [LandingAbTestingController::class, 'trackEvent']);
});

// External Website / Mobile App API v1 Routes
Route::prefix('external')->middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/products', [ExternalV1Controller::class, 'products'])
        ->middleware('api.v1.token:products:read');
    Route::get('/orders', [ExternalV1Controller::class, 'orders'])
        ->middleware('api.v1.token:orders:read');
    Route::post('/orders', [ExternalV1Controller::class, 'createOrder'])
        ->middleware(['api.v1.token:orders:write', 'blocklist.check']);
});
