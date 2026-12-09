<?php

use App\Http\Controllers\SheetManagement\SheetManagementController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| ALVINA Sheet Management Flat Routes (11 Equal Internal Pages)
| Mounted inside Orders -> Sheet Management without nested submenu groups.
|--------------------------------------------------------------------------
*/
Route::middleware(['web', 'auth'])->prefix('admin/orders/sheet-management')->group(function () {
    Route::get('/google-sheets-dashboard', [SheetManagementController::class, 'state'])->name('sm.dashboard');
    Route::get('/all-sheets', [SheetManagementController::class, 'state'])->name('sm.all_sheets');
    Route::get('/sheet-workspace', [SheetManagementController::class, 'state'])->name('sm.workspace');
    Route::get('/karigor-management', [SheetManagementController::class, 'state'])->name('sm.karigors');
    Route::get('/tailor-management', [SheetManagementController::class, 'state'])->name('sm.tailors');
    Route::get('/google-account-connection', [SheetManagementController::class, 'state'])->name('sm.google_accounts');
    Route::get('/sheet-permission-management', [SheetManagementController::class, 'state'])->name('sm.permissions');
    Route::get('/two-way-live-sync', [SheetManagementController::class, 'state'])->name('sm.live_sync');
    Route::get('/sync-monitor-history', [SheetManagementController::class, 'state'])->name('sm.sync_monitor');
    Route::get('/import-export', [SheetManagementController::class, 'state'])->name('sm.import_export');
    Route::get('/sheet-settings', [SheetManagementController::class, 'state'])->name('sm.settings');

    Route::post('/sheets/{spreadsheet}/rows', [SheetManagementController::class, 'upsertRow'])->name('sm.rows.upsert');
    Route::post('/sync/run', [SheetManagementController::class, 'runSync'])->name('sm.sync.run');
});
