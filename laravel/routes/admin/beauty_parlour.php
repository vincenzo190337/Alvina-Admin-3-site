<?php

use App\Http\Controllers\Admin\AdminParlourController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/parlour', [AdminParlourController::class, 'index'])->name('parlour.index');
    Route::get('/parlour/overview', [AdminParlourController::class, 'overview'])->name('parlour.overview');
    Route::get('/parlour/services', [AdminParlourController::class, 'services'])->name('parlour.services');
    Route::post('/parlour/services', [AdminParlourController::class, 'storeService'])->name('parlour.services.store');
    Route::patch('/parlour/services/{service}', [AdminParlourController::class, 'updateService'])->name('parlour.services.update');
    Route::delete('/parlour/services/{service}', [AdminParlourController::class, 'destroyService'])->name('parlour.services.destroy');
    Route::get('/parlour/categories', [AdminParlourController::class, 'categories'])->name('parlour.categories');
    Route::get('/parlour/packages', [AdminParlourController::class, 'packages'])->name('parlour.packages');
    Route::post('/parlour/packages', [AdminParlourController::class, 'storePackage'])->name('parlour.packages.store');
    Route::delete('/parlour/packages/{package}', [AdminParlourController::class, 'destroyPackage'])->name('parlour.packages.destroy');
    Route::get('/parlour/bookings', [AdminParlourController::class, 'bookings'])->name('parlour.bookings');
    Route::post('/parlour/bookings', [AdminParlourController::class, 'storeBooking'])->name('parlour.bookings.store');
    Route::patch('/parlour/bookings/{booking}/status', [AdminParlourController::class, 'updateBookingStatus'])->name('parlour.bookings.status');
    Route::post('/parlour/bookings/{booking}/reschedule', [AdminParlourController::class, 'rescheduleBooking'])->name('parlour.bookings.reschedule');
    Route::get('/parlour/calendar', [AdminParlourController::class, 'calendar'])->name('parlour.calendar');
    Route::post('/parlour/slots', [AdminParlourController::class, 'storeSlot'])->name('parlour.slots.store');
    Route::post('/parlour/slots/{slot}/toggle-block', [AdminParlourController::class, 'toggleSlotBlock'])->name('parlour.slots.toggle-block');
    Route::get('/parlour/artists', [AdminParlourController::class, 'artists'])->name('parlour.artists');
    Route::post('/parlour/artists', [AdminParlourController::class, 'storeArtist'])->name('parlour.artists.store');
    Route::delete('/parlour/artists/{artist}', [AdminParlourController::class, 'destroyArtist'])->name('parlour.artists.destroy');
    Route::get('/parlour/branches', [AdminParlourController::class, 'branches'])->name('parlour.branches');
    Route::get('/parlour/reviews', [AdminParlourController::class, 'reviews'])->name('parlour.reviews');
    Route::patch('/parlour/reviews/{review}', [AdminParlourController::class, 'moderateReview'])->name('parlour.reviews.moderate');
    Route::get('/parlour/gallery', [AdminParlourController::class, 'gallery'])->name('parlour.gallery');
    Route::post('/parlour/gallery', [AdminParlourController::class, 'storeGallery'])->name('parlour.gallery.store');
    Route::get('/parlour/settings', [AdminParlourController::class, 'settings'])->name('parlour.settings');
    Route::post('/parlour/settings', [AdminParlourController::class, 'saveSettings'])->name('parlour.settings.save');
});
