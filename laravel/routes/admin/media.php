<?php

use App\Http\Controllers\Admin\AdminMediaController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/media', [AdminMediaController::class, 'index'])->name('media.index');
    Route::get('/media/picker', [AdminMediaController::class, 'pickerJson'])->name('media.picker');
    Route::post('/media/upload', [AdminMediaController::class, 'upload'])->name('media.upload');
    Route::post('/media/bulk-upload', [AdminMediaController::class, 'bulkUpload'])->name('media.bulk-upload');
    Route::post('/media/folder', [AdminMediaController::class, 'createFolder'])->name('media.folder');
    Route::post('/media/bulk-delete', [AdminMediaController::class, 'bulkDestroy'])->name('media.bulk-destroy');
    Route::patch('/media/{media}/rename', [AdminMediaController::class, 'rename'])->name('media.rename');
    Route::delete('/media/{media}', [AdminMediaController::class, 'destroy'])->name('media.destroy');
});
