<?php

use App\Http\Controllers\Api\LandingAbTestingController;
use App\Http\Controllers\Api\LandingFormsLeadsController;
use App\Http\Controllers\Web\CheckoutController;
use App\Http\Controllers\Web\ParlourPublicController;
use App\Http\Controllers\Web\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::middleware(['maintenance.guard:website'])->group(function (): void {
    // Storefront Catalog & Brand Pages (Dress, Skincare, Beauty Parlour isolated)
    Route::get('/', [StorefrontController::class, 'home'])->name('storefront.home');
    Route::get('/dress', [StorefrontController::class, 'dress'])->name('storefront.dress');
    Route::get('/skincare', [StorefrontController::class, 'skincare'])->name('storefront.skincare');
    Route::get('/collections/{slug}', [StorefrontController::class, 'collection'])->name('storefront.collection');
    Route::get('/shop-the-look', [StorefrontController::class, 'shopTheLook'])->name('storefront.lookbook');
    Route::get('/search', [StorefrontController::class, 'search'])->name('storefront.search');
    Route::get('/product/{slug}', [StorefrontController::class, 'productDetail'])->name('storefront.product');
    Route::post('/product/{product}/review', [StorefrontController::class, 'submitReview'])->name('storefront.product.review');
    Route::get('/beauty-parlour', [StorefrontController::class, 'beautyParlour'])->name('storefront.parlour');
    Route::get('/p/{slug}', [StorefrontController::class, 'landing'])->name('storefront.landing');
    Route::post('/p/{slug}/form-submit', [LandingFormsLeadsController::class, 'submitPublic'])
        ->middleware('blocklist.check')
        ->name('storefront.landing.submit');
    Route::post('/p/{slug}/event', [LandingAbTestingController::class, 'trackEvent'])->name('storefront.landing.event');
    Route::get('/track-order', [StorefrontController::class, 'trackOrder'])->name('storefront.track');
    Route::get('/page/{slug}', [StorefrontController::class, 'cmsPage'])->name('storefront.page');
    Route::get('/contact', [StorefrontController::class, 'contact'])->name('storefront.contact');
    Route::post('/contact', [StorefrontController::class, 'submitContact'])->middleware('blocklist.check')->name('storefront.contact.submit');
    Route::post('/newsletter/subscribe', [StorefrontController::class, 'subscribeNewsletter'])->name('storefront.newsletter.subscribe');
    Route::post('/support/chat', [StorefrontController::class, 'supportChat'])->name('storefront.support.chat');

    // Parlour Slots, Booking, Reschedule & Cancel
    Route::get('/parlour/slots', [ParlourPublicController::class, 'availableSlots'])->name('parlour.slots');
    Route::post('/parlour/book', [ParlourPublicController::class, 'storeBooking'])
        ->middleware('blocklist.check')
        ->name('parlour.book');
    Route::get('/parlour/my-bookings', [ParlourPublicController::class, 'myBookings'])->name('parlour.my-bookings');
    Route::post('/parlour/bookings/{booking}/reschedule', [ParlourPublicController::class, 'reschedule'])->name('parlour.reschedule');
    Route::post('/parlour/bookings/{booking}/cancel', [ParlourPublicController::class, 'cancel'])->name('parlour.cancel');
    Route::post('/parlour/reviews', [ParlourPublicController::class, 'submitReview'])->name('parlour.reviews.store');

    // Bag, Coupon Validation & Checkout
    Route::get('/cart', [CheckoutController::class, 'cart'])->name('storefront.cart');
    Route::post('/cart/add', [CheckoutController::class, 'addToCart'])->name('storefront.cart.add');
    Route::patch('/cart/{key}', [CheckoutController::class, 'updateCart'])->name('storefront.cart.update');
    Route::delete('/cart/{key}', [CheckoutController::class, 'removeFromCart'])->name('storefront.cart.remove');
    Route::post('/cart/clear', [CheckoutController::class, 'clearCart'])->name('storefront.cart.clear');
    Route::get('/checkout', [CheckoutController::class, 'checkout'])->name('storefront.checkout');
    Route::post('/checkout/coupon', [CheckoutController::class, 'validateCoupon'])->name('storefront.checkout.coupon');
    Route::post('/checkout/place-order', [CheckoutController::class, 'placeOrder'])
        ->middleware('blocklist.check')
        ->name('storefront.checkout.place');
    Route::post('/payment/callback/{gateway}', [CheckoutController::class, 'gatewayCallback'])
        ->name('storefront.payment.callback');

    // Storefront Returns & Customer Account
    Route::middleware('auth:customer')->group(function (): void {
        Route::post('/wishlist/toggle', [StorefrontController::class, 'toggleWishlist'])->name('storefront.wishlist.toggle');
        Route::post('/account/return-request', [CheckoutController::class, 'requestReturn'])->name('storefront.return.request');
        Route::post('/account/affiliate-join', [StorefrontController::class, 'joinAffiliate'])->name('storefront.affiliate.join');
    });
});
