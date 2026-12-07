<?php

use App\Http\Controllers\Admin\AdminLandingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/landings', [AdminLandingController::class, 'index'])->name('landings.index');
    Route::get('/landings/overview', [AdminLandingController::class, 'overview'])->name('landings.overview');
    Route::get('/landings/create', [AdminLandingController::class, 'create'])->name('landings.create');
    Route::post('/landings/save', [AdminLandingController::class, 'storePage'])->name('landings.store');
    Route::get('/landings/templates', [AdminLandingController::class, 'templates'])->name('landings.templates');
    Route::post('/landings/templates', [AdminLandingController::class, 'storeTemplate'])->name('landings.templates.store');
    Route::delete('/landings/templates/{template}', [AdminLandingController::class, 'destroyTemplate'])->name('landings.templates.destroy');
    Route::get('/landings/code-importer', [AdminLandingController::class, 'codeImporter'])->name('landings.code-importer');
    Route::post('/landings/code-importer', [AdminLandingController::class, 'importCode'])->name('landings.code-importer.import');
    Route::get('/landings/forms-leads', [AdminLandingController::class, 'formsLeads'])->name('landings.forms-leads');
    Route::post('/landings/forms', [AdminLandingController::class, 'storeForm'])->name('landings.forms.store');
    Route::patch('/landings/leads/{lead}', [AdminLandingController::class, 'updateLeadStatus'])->name('landings.leads.status');
    Route::get('/landings/ab-testing', [AdminLandingController::class, 'abTesting'])->name('landings.ab-testing');
    Route::post('/landings/ab-testing', [AdminLandingController::class, 'storeAbExperiment'])->name('landings.ab-testing.store');
    Route::post('/landings/ab-testing/{experiment}/winner', [AdminLandingController::class, 'selectAbWinner'])->name('landings.ab-testing.winner');
    Route::get('/landings/analytics', [AdminLandingController::class, 'analytics'])->name('landings.analytics');
    Route::get('/landings/redirects', [AdminLandingController::class, 'redirects'])->name('landings.redirects');
    Route::post('/landings/redirects', [AdminLandingController::class, 'storeRedirect'])->name('landings.redirects.store');
    Route::delete('/landings/redirects/{redirect}', [AdminLandingController::class, 'destroyRedirect'])->name('landings.redirects.destroy');
    Route::post('/landings/restore', [AdminLandingController::class, 'restoreJson'])->name('landings.restore');
    Route::get('/landings/{page}/builder', [AdminLandingController::class, 'builder'])->name('landings.builder');
    Route::post('/landings/{page}/publish', [AdminLandingController::class, 'publish'])->name('landings.publish');
    Route::post('/landings/{page}/rollback/{version}', [AdminLandingController::class, 'rollback'])->name('landings.rollback');
    Route::get('/landings/{page}/export', [AdminLandingController::class, 'exportJson'])->name('landings.export');
    Route::delete('/landings/{page}', [AdminLandingController::class, 'destroy'])->name('landings.destroy');
});
