<?php

use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\BeautyParlourController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\ExternalV1Controller;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\HrStaffController;
use App\Http\Controllers\Api\IntegrationsController;
use App\Http\Controllers\Api\LandingAbTestingController;
use App\Http\Controllers\Api\LandingFormsLeadsController;
use App\Http\Controllers\Api\LandingPagesController;
use App\Http\Controllers\Api\MediaGalleryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SecurityController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\SystemController;
use Illuminate\Support\Facades\Route;

// Admin Authenticated Settings, Backup, Security, System & Domain Routes
Route::middleware(['auth:sanctum', 'maintenance.guard:admin'])->group(function (): void {
    // 1. Settings & Audit State
    Route::prefix('settings')->group(function (): void {
        Route::get('/state', [SettingsController::class, 'state']);
        Route::post('/save', [SettingsController::class, 'saveSection']);
        Route::post('/restore-previous', [SettingsController::class, 'restorePrevious']);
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
    Route::prefix('integrations')->group(function (): void {
        Route::get('/overview', [IntegrationsController::class, 'overview']);
        Route::post('/providers', [IntegrationsController::class, 'saveProvider']);
        Route::post('/tokens', [IntegrationsController::class, 'createToken']);
    });

    // 4. Core ERP Domains (Dress, Skincare, Beauty Parlour, Finance, Staff & HR)
    Route::get('/orders', [OrderController::class, 'index']);
    Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus']);
    Route::delete('/orders/{order}', [OrderController::class, 'destroy']);

    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::patch('/products/{product}', [ProductController::class, 'update']);

    Route::get('/customers', [CustomerController::class, 'index']);
    Route::post('/customers/{customer}/toggle-block', [CustomerController::class, 'toggleBlock']);

    Route::get('/beauty-parlour/bookings', [BeautyParlourController::class, 'index']);
    Route::post('/beauty-parlour/bookings', [BeautyParlourController::class, 'store']);

    Route::get('/finance/summary', [FinanceController::class, 'summary']);
    Route::post('/finance/transactions', [FinanceController::class, 'storeTransaction']);

    Route::get('/hr/staff', [HrStaffController::class, 'index']);
    Route::post('/hr/staff', [HrStaffController::class, 'store']);

    // 5. Media Gallery & Landing Pages V2
    Route::prefix('media')->group(function (): void {
        Route::get('/', [MediaGalleryController::class, 'index']);
        Route::post('/upload', [MediaGalleryController::class, 'upload']);
        Route::delete('/{id}', [MediaGalleryController::class, 'destroy']);
    });

    Route::prefix('landings')->group(function (): void {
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

// Public Media Asset Serving
Route::get('/media/{filename}', [MediaGalleryController::class, 'serve'])
    ->where('filename', '[A-Za-z0-9._-]+');

// Public Storefront Landing Routes
Route::prefix('storefront')->middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/landing/{slug}', [LandingPagesController::class, 'resolvePublic']);
    Route::post('/landing-form-submit', [LandingFormsLeadsController::class, 'submitPublic']);
    Route::post('/landing-event', [LandingAbTestingController::class, 'trackEvent']);
});

// External Website / Mobile App API v1 Routes
Route::prefix('external')->middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/products', [ExternalV1Controller::class, 'products'])
        ->middleware('api.v1.token:products:read');
    Route::get('/orders', [ExternalV1Controller::class, 'orders'])
        ->middleware('api.v1.token:orders:read');
    Route::post('/orders', [ExternalV1Controller::class, 'createOrder'])
        ->middleware('api.v1.token:orders:write');
});
