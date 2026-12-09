<?php

use App\Http\Controllers\Admin\AdminParlourController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    // 1. Dashboard
    Route::get('/parlour', [AdminParlourController::class, 'dashboard'])
        ->middleware('permission:beauty.dashboard.view')
        ->name('parlour.index');
    Route::get('/parlour/dashboard', [AdminParlourController::class, 'dashboard'])
        ->middleware('permission:beauty.dashboard.view')
        ->name('parlour.dashboard');
    Route::get('/parlour/overview', [AdminParlourController::class, 'overview'])
        ->middleware('permission:beauty.dashboard.view')
        ->name('parlour.overview');

    // 2. Bookings (+ Calendar, Walk-in Queue, Waiting List)
    Route::get('/parlour/bookings', [AdminParlourController::class, 'bookings'])
        ->middleware('permission:beauty.bookings.manage|beauty.bookings.view')
        ->name('parlour.bookings');
    Route::post('/parlour/bookings', [AdminParlourController::class, 'storeBooking'])
        ->middleware('permission:beauty.bookings.manage|beauty.bookings.create')
        ->name('parlour.bookings.store');
    Route::patch('/parlour/bookings/{booking}/status', [AdminParlourController::class, 'updateBookingStatus'])
        ->middleware('permission:beauty.bookings.manage|beauty.bookings.confirm|beauty.bookings.cancel')
        ->name('parlour.bookings.status');
    Route::post('/parlour/bookings/{booking}/reschedule', [AdminParlourController::class, 'rescheduleBooking'])
        ->middleware('permission:beauty.bookings.manage|beauty.bookings.reschedule')
        ->name('parlour.bookings.reschedule');
    Route::get('/parlour/bookings/export', [AdminParlourController::class, 'exportBookingsCsv'])
        ->middleware('permission:beauty.bookings.manage|beauty.reports.view')
        ->name('parlour.bookings.export');
    Route::post('/parlour/walkin', [AdminParlourController::class, 'storeWalkin'])
        ->middleware('permission:beauty.bookings.manage')
        ->name('parlour.walkin.store');
    Route::patch('/parlour/walkin/{walkin}', [AdminParlourController::class, 'advanceWalkin'])
        ->middleware('permission:beauty.bookings.manage')
        ->name('parlour.walkin.advance');
    Route::post('/parlour/waiting-list', [AdminParlourController::class, 'storeWaitingList'])
        ->middleware('permission:beauty.bookings.manage')
        ->name('parlour.waiting.store');
    Route::get('/parlour/calendar', [AdminParlourController::class, 'calendar'])
        ->middleware('permission:beauty.bookings.manage|beauty.calendar.view')
        ->name('parlour.calendar');
    Route::post('/parlour/slots', [AdminParlourController::class, 'storeSlot'])
        ->middleware('permission:beauty.artists.manage|beauty.calendar.manage_slots')
        ->name('parlour.slots.store');
    Route::post('/parlour/slots/{slot}/toggle-block', [AdminParlourController::class, 'toggleSlotBlock'])
        ->middleware('permission:beauty.artists.manage|beauty.calendar.manage_slots')
        ->name('parlour.slots.toggle-block');

    // 3. Services (Categories, Services, Add-ons, Combos)
    Route::get('/parlour/services', [AdminParlourController::class, 'services'])
        ->middleware('permission:beauty.services.manage|beauty.services.view')
        ->name('parlour.services');
    Route::post('/parlour/services', [AdminParlourController::class, 'storeService'])
        ->middleware('permission:beauty.services.manage|beauty.services.create')
        ->name('parlour.services.store');
    Route::patch('/parlour/services/{service}', [AdminParlourController::class, 'updateService'])
        ->middleware('permission:beauty.services.manage|beauty.services.edit')
        ->name('parlour.services.update');
    Route::delete('/parlour/services/{service}', [AdminParlourController::class, 'destroyService'])
        ->middleware('permission:beauty.services.manage|beauty.services.delete')
        ->name('parlour.services.destroy');
    Route::get('/parlour/categories', [AdminParlourController::class, 'categories'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.categories');
    Route::post('/parlour/categories', [AdminParlourController::class, 'storeCategory'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.categories.store');
    Route::patch('/parlour/categories/{category}/toggle', [AdminParlourController::class, 'toggleCategory'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.categories.toggle');
    Route::delete('/parlour/categories/{category}', [AdminParlourController::class, 'destroyCategory'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.categories.destroy');
    Route::post('/parlour/addons', [AdminParlourController::class, 'storeAddon'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.addons.store');
    Route::post('/parlour/combos', [AdminParlourController::class, 'storeCombo'])
        ->middleware('permission:beauty.services.manage')
        ->name('parlour.combos.store');

    // 4. Artists (Staff, Schedule, Attendance, Room/Chair, Performance)
    Route::get('/parlour/artists', [AdminParlourController::class, 'artists'])
        ->middleware('permission:beauty.artists.manage|beauty.staff.view')
        ->name('parlour.artists');
    Route::post('/parlour/artists', [AdminParlourController::class, 'storeArtist'])
        ->middleware('permission:beauty.artists.manage|beauty.staff.manage')
        ->name('parlour.artists.store');
    Route::delete('/parlour/artists/{artist}', [AdminParlourController::class, 'destroyArtist'])
        ->middleware('permission:beauty.artists.manage|beauty.staff.manage')
        ->name('parlour.artists.destroy');
    Route::post('/parlour/rooms-chairs', [AdminParlourController::class, 'storeRoomChair'])
        ->middleware('permission:beauty.artists.manage')
        ->name('parlour.rooms.store');

    // 5. Customers (CRM 360, Consultations, Reviews, Complaints, Follow-ups)
    Route::get('/parlour/customers', [AdminParlourController::class, 'customers'])
        ->middleware('permission:beauty.customers.view|customers.view')
        ->name('parlour.customers');
    Route::post('/parlour/consultations', [AdminParlourController::class, 'storeConsultation'])
        ->middleware('permission:beauty.customers.view')
        ->name('parlour.consultations.store');
    Route::post('/parlour/complaints', [AdminParlourController::class, 'storeComplaint'])
        ->middleware('permission:beauty.customers.view')
        ->name('parlour.complaints.store');
    Route::post('/parlour/followups', [AdminParlourController::class, 'storeFollowup'])
        ->middleware('permission:beauty.customers.view')
        ->name('parlour.followups.store');
    Route::get('/parlour/reviews', [AdminParlourController::class, 'reviews'])
        ->middleware('permission:beauty.customers.view|beauty.reviews.manage')
        ->name('parlour.reviews');
    Route::patch('/parlour/reviews/{review}', [AdminParlourController::class, 'moderateReview'])
        ->middleware('permission:beauty.customers.view|beauty.reviews.manage')
        ->name('parlour.reviews.moderate');

    // 6. Packages (+ Customer Packages, Memberships, Gift Cards, Promos)
    Route::get('/parlour/packages', [AdminParlourController::class, 'packages'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.packages');
    Route::post('/parlour/packages', [AdminParlourController::class, 'storePackage'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.packages.store');
    Route::delete('/parlour/packages/{package}', [AdminParlourController::class, 'destroyPackage'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.packages.destroy');
    Route::post('/parlour/customer-packages', [AdminParlourController::class, 'sellCustomerPackage'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.customer_packages.store');
    Route::post('/parlour/customer-packages/{customerPackage}/redeem', [AdminParlourController::class, 'redeemPackageSession'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.customer_packages.redeem');
    Route::post('/parlour/memberships', [AdminParlourController::class, 'storeMembership'])
        ->middleware('permission:beauty.packages.manage')
        ->name('parlour.memberships.store');

    // 7. Billing (POS Invoices, Payments, Due, Refunds — strictly separate from Showroom Sales)
    Route::get('/parlour/billing', [AdminParlourController::class, 'billing'])
        ->middleware('permission:beauty.invoices.create|beauty.payments.collect')
        ->name('parlour.billing');
    Route::post('/parlour/billing/invoices', [AdminParlourController::class, 'createInvoice'])
        ->middleware('permission:beauty.invoices.create')
        ->name('parlour.billing.invoices.store');
    Route::post('/parlour/billing/invoices/{invoice}/pay', [AdminParlourController::class, 'collectPayment'])
        ->middleware('permission:beauty.payments.collect')
        ->name('parlour.billing.invoices.pay');
    Route::post('/parlour/billing/invoices/{invoice}/refund', [AdminParlourController::class, 'processRefund'])
        ->middleware('permission:beauty.refunds.process')
        ->name('parlour.billing.invoices.refund');

    // 8. Inventory (Shared Products + StockMovement + Service Consumables)
    Route::get('/parlour/inventory', [AdminParlourController::class, 'inventory'])
        ->middleware('permission:beauty.inventory.manage|beauty.stock.adjust')
        ->name('parlour.inventory');
    Route::post('/parlour/inventory/products', [AdminParlourController::class, 'storeInventoryProduct'])
        ->middleware('permission:beauty.inventory.manage')
        ->name('parlour.inventory.products.store');
    Route::post('/parlour/inventory/adjust', [AdminParlourController::class, 'adjustInventoryStock'])
        ->middleware('permission:beauty.stock.adjust')
        ->name('parlour.inventory.adjust');
    Route::post('/parlour/inventory/consumables', [AdminParlourController::class, 'saveServiceConsumable'])
        ->middleware('permission:beauty.inventory.manage')
        ->name('parlour.inventory.consumables.store');

    // 9. Management (Internal Tabs ONLY: Gallery, Reports, Settings)
    Route::get('/parlour/management', [AdminParlourController::class, 'management'])
        ->middleware('permission:beauty.gallery.manage|beauty.reports.view|beauty.settings.manage')
        ->name('parlour.management');
    Route::get('/parlour/branches', [AdminParlourController::class, 'branches'])
        ->middleware('permission:beauty.settings.manage')
        ->name('parlour.branches');
    Route::get('/parlour/gallery', [AdminParlourController::class, 'gallery'])
        ->middleware('permission:beauty.gallery.manage')
        ->name('parlour.gallery');
    Route::post('/parlour/gallery', [AdminParlourController::class, 'storeGallery'])
        ->middleware('permission:beauty.gallery.manage')
        ->name('parlour.gallery.store');
    Route::get('/parlour/settings', [AdminParlourController::class, 'settings'])
        ->middleware('permission:beauty.settings.manage')
        ->name('parlour.settings');
    Route::post('/parlour/settings', [AdminParlourController::class, 'saveSettings'])
        ->middleware('permission:beauty.settings.manage')
        ->name('parlour.settings.save');

    // 10. Facility Care
    Route::get('/parlour/facility-care', [AdminParlourController::class, 'facilityCare'])
        ->middleware('permission:beauty.facility_care.manage')
        ->name('parlour.facility_care');
    Route::post('/parlour/facility-care', [AdminParlourController::class, 'storeFacilityRecord'])
        ->middleware('permission:beauty.facility_care.manage')
        ->name('parlour.facility_care.store');
    Route::post('/parlour/facility-care/tasks/{task}/complete', [AdminParlourController::class, 'completeCleaningTask'])
        ->middleware('permission:beauty.facility_care.manage')
        ->name('parlour.facility_care.tasks.complete');
});
