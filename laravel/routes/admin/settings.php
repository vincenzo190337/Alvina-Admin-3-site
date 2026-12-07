<?php

use App\Http\Controllers\Admin\AdminSettingsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/settings', [AdminSettingsController::class, 'index'])->name('settings.index');
    Route::get('/settings/general', [AdminSettingsController::class, 'general'])->name('settings.general');
    Route::get('/settings/website', [AdminSettingsController::class, 'website'])->name('settings.website');
    Route::get('/settings/order', [AdminSettingsController::class, 'order'])->name('settings.order');
    Route::get('/settings/delivery', [AdminSettingsController::class, 'delivery'])->name('settings.delivery');
    Route::get('/settings/payment-tax', [AdminSettingsController::class, 'paymentTax'])->name('settings.payment-tax');
    Route::get('/settings/business-invoice', [AdminSettingsController::class, 'businessInvoice'])->name('settings.business-invoice');
    Route::get('/settings/notifications', [AdminSettingsController::class, 'notifications'])->name('settings.notifications');
    Route::get('/settings/backup-recovery', [AdminSettingsController::class, 'backupRecovery'])->name('settings.backup-recovery');
    Route::get('/settings/security', [AdminSettingsController::class, 'security'])->name('settings.security');
    Route::get('/settings/system-maintenance', [AdminSettingsController::class, 'systemMaintenance'])->name('settings.system-maintenance');

    Route::post('/settings/save/{section}', [AdminSettingsController::class, 'saveTab'])->name('settings.save');
    Route::post('/settings/restore-previous', [AdminSettingsController::class, 'restorePrevious'])->name('settings.restore-previous');
    Route::post('/settings/modules', [AdminSettingsController::class, 'saveModules'])->name('settings.modules.save');
    Route::post('/settings/integrations', [AdminSettingsController::class, 'saveIntegration'])->name('settings.integrations.save');
    Route::post('/settings/notifications/test', [AdminSettingsController::class, 'sendTestNotification'])->name('settings.notifications.test');

    Route::post('/settings/backups/create', [AdminSettingsController::class, 'createBackup'])->name('settings.backups.create');
    Route::post('/settings/backups/export-sanitized', [AdminSettingsController::class, 'exportSanitizedBackup'])->name('settings.backups.sanitized');
    Route::post('/settings/backups/{backupId}/verify', [AdminSettingsController::class, 'verifyBackup'])->name('settings.backups.verify');
    Route::post('/settings/backups/{backupId}/pin', [AdminSettingsController::class, 'pinBackup'])->name('settings.backups.pin');
    Route::delete('/settings/backups/{backupId}', [AdminSettingsController::class, 'deleteBackup'])->name('settings.backups.destroy');
    Route::post('/settings/restore/precheck', [AdminSettingsController::class, 'restorePrecheck'])->name('settings.restore.precheck');
    Route::post('/settings/restore/execute', [AdminSettingsController::class, 'executeRestore'])->name('settings.restore.execute');
    Route::post('/settings/danger-zone/execute', [AdminSettingsController::class, 'executeDangerZone'])
        ->middleware('founder.only')
        ->name('settings.danger-zone.execute');

    Route::post('/settings/security/credentials', [AdminSettingsController::class, 'updateCredentials'])->name('settings.security.credentials');
    Route::post('/settings/security/2fa', [AdminSettingsController::class, 'manage2fa'])->name('settings.security.2fa');
    Route::post('/settings/security/sessions', [AdminSettingsController::class, 'manageSessions'])->name('settings.security.sessions');
    Route::post('/settings/system/maintenance', [AdminSettingsController::class, 'maintenanceAction'])->name('settings.system.maintenance');
});
