<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Models\BeautyBooking;
use App\Models\CustomerReview;
use App\Models\ParlourArtist;
use App\Models\ParlourBeforeAfterGallery;
use App\Models\ParlourPackage;
use App\Models\ParlourService;
use App\Models\ParlourSlot;
use App\Models\Store;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminParlourController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index()
    {
        return view('admin.parlour.index', [
            'bookings' => BeautyBooking::orderByDesc('booking_date')->paginate(25),
            'services' => ParlourService::orderBy('category_name')->get(),
            'packages' => ParlourPackage::latest()->get(),
            'artists' => ParlourArtist::latest()->get(),
            'slots' => ParlourSlot::with('artist')->where('slot_date', '>=', now()->toDateString())->orderBy('slot_date')->take(30)->get(),
            'gallery' => ParlourBeforeAfterGallery::latest()->take(20)->get(),
        ]);
    }

    public function overview()
    {
        return view('admin.parlour.overview', [
            'totalBookings' => BeautyBooking::count(),
            'pendingBookings' => BeautyBooking::where('status', 'Pending')->count(),
            'activeServices' => ParlourService::where('is_active', true)->count(),
            'activeArtists' => ParlourArtist::where('is_active', true)->count(),
            'recentBookings' => BeautyBooking::orderByDesc('booking_date')->take(12)->get(),
        ]);
    }

    public function services()
    {
        return view('admin.parlour.services', [
            'services' => ParlourService::orderBy('category_name')->paginate(30),
        ]);
    }

    public function updateService(Request $request, ParlourService $service)
    {
        $data = $request->validate([
            'category_name' => ['required', 'string', 'max:100'],
            'name_en' => ['required', 'string', 'max:160'],
            'name_bn' => ['nullable', 'string', 'max:160'],
            'duration_minutes' => ['required', 'integer', 'min:10'],
            'price' => ['required', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $service->update(array_merge($data, ['is_active' => $request->boolean('is_active', true)]));

        return back()->with('success', 'Parlour service updated.');
    }

    public function destroyService(ParlourService $service)
    {
        $service->delete();

        return back()->with('success', 'Parlour service deleted.');
    }

    public function categories()
    {
        return view('admin.parlour.categories', [
            'categories' => ParlourService::selectRaw('category_name, count(*) as service_count')
                ->groupBy('category_name')
                ->get(),
        ]);
    }

    public function packages()
    {
        return view('admin.parlour.packages', [
            'packages' => ParlourPackage::latest()->paginate(25),
            'services' => ParlourService::where('is_active', true)->orderBy('name_en')->get(),
        ]);
    }

    public function storePackage(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'price' => ['required', 'numeric', 'min:0'],
            'discount_price' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:500'],
            'image_url' => ['nullable', 'string', 'max:500'],
        ]);

        ParlourPackage::create(array_merge($data, [
            'slug' => Str::slug($data['name']) . '-' . strtolower(Str::random(4)),
            'is_active' => true,
        ]));

        return back()->with('success', 'Parlour package saved.');
    }

    public function destroyPackage(ParlourPackage $package)
    {
        $package->delete();

        return back()->with('success', 'Package deleted.');
    }

    public function bookings()
    {
        return view('admin.parlour.bookings', [
            'bookings' => BeautyBooking::orderByDesc('booking_date')->paginate(25),
            'services' => ParlourService::where('is_active', true)->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
        ]);
    }

    public function rescheduleBooking(Request $request, BeautyBooking $booking)
    {
        $data = $request->validate([
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:60'],
        ]);

        $booking->update($data);

        return back()->with('success', "Booking {$booking->booking_code} rescheduled.");
    }

    public function calendar()
    {
        return view('admin.parlour.calendar', [
            'slots' => ParlourSlot::with('artist')->where('slot_date', '>=', now()->toDateString())->orderBy('slot_date')->paginate(40),
            'artists' => ParlourArtist::where('is_active', true)->get(),
        ]);
    }

    public function toggleSlotBlock(ParlourSlot $slot)
    {
        $slot->update(['is_blocked' => ! $slot->is_blocked]);

        return back()->with('success', $slot->is_blocked ? 'Slot blocked.' : 'Slot unblocked.');
    }

    public function artists()
    {
        return view('admin.parlour.artists', [
            'artists' => ParlourArtist::latest()->paginate(25),
        ]);
    }

    public function destroyArtist(ParlourArtist $artist)
    {
        $artist->delete();

        return back()->with('success', 'Artist removed.');
    }

    public function branches()
    {
        return view('admin.parlour.branches', [
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function reviews()
    {
        return view('admin.parlour.reviews', [
            'reviews' => CustomerReview::whereNull('product_id')->latest()->paginate(25),
        ]);
    }

    public function moderateReview(Request $request, CustomerReview $review)
    {
        $data = $request->validate(['status' => ['required', 'in:Approved,Rejected,Pending']]);
        $review->update(['status' => $data['status']]);

        return back()->with('success', 'Parlour review updated.');
    }

    public function gallery()
    {
        return view('admin.parlour.gallery', [
            'gallery' => ParlourBeforeAfterGallery::latest()->paginate(24),
        ]);
    }

    public function settings()
    {
        return view('admin.parlour.settings', [
            'settings' => SystemSetting::where('key', 'parlour_settings')->value('value') ?? [],
        ]);
    }

    public function saveSettings(Request $request)
    {
        SystemSetting::updateOrCreate(
            ['key' => 'parlour_settings'],
            ['section' => 'parlour', 'value' => $request->except(['_token']), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return back()->with('success', 'Beauty parlour settings saved.');
    }

    public function storeBooking(StoreBookingRequest $request)
    {
        $data = $request->validated();
        $fee = (float) $data['service_fee'];
        $advance = (float) ($data['advance_paid'] ?? 0);

        $booking = BeautyBooking::create(array_merge($data, [
            'booking_code' => 'BP-' . strtoupper(Str::random(7)),
            'status' => 'Confirmed',
            'total_amount' => $fee,
            'remaining_amount' => max(0, $fee - $advance),
            'source' => 'Admin',
        ]));

        $this->audit->record('parlour', 'Booking Created', BeautyBooking::class, $booking->id, ['booking_code' => $booking->booking_code], $request);

        return back()->with('success', "Booking {$booking->booking_code} created.");
    }

    public function updateBookingStatus(Request $request, BeautyBooking $booking)
    {
        $data = $request->validate(['status' => ['required', 'in:Pending,Confirmed,Completed,Cancelled,No-Show']]);
        $booking->update(['status' => $data['status']]);

        return back()->with('success', 'Appointment status updated.');
    }

    public function storeService(Request $request)
    {
        $data = $request->validate([
            'category_name' => ['required', 'string', 'max:100'],
            'name_en' => ['required', 'string', 'max:160'],
            'name_bn' => ['nullable', 'string', 'max:160'],
            'duration_minutes' => ['required', 'integer', 'min:10'],
            'price' => ['required', 'numeric', 'min:0'],
            'advance_required' => ['nullable', 'boolean'],
            'advance_amount' => ['nullable', 'numeric', 'min:0'],
            'is_bridal' => ['nullable', 'boolean'],
            'images' => ['nullable', 'array'],
        ]);

        ParlourService::create(array_merge($data, [
            'slug' => Str::slug($data['name_en']) . '-' . strtolower(Str::random(4)),
            'is_active' => true,
        ]));

        return back()->with('success', 'Parlour service saved.');
    }

    public function storeArtist(Request $request)
    {
        $data = $request->validate([
            'name_en' => ['required', 'string', 'max:140'],
            'specialty' => ['nullable', 'string', 'max:120'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'branch_name' => ['nullable', 'string', 'max:120'],
        ]);

        ParlourArtist::create($data);

        return back()->with('success', 'Parlour artist added.');
    }

    public function storeSlot(Request $request)
    {
        $data = $request->validate([
            'artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'slot_date' => ['required', 'date'],
            'start_time' => ['required', 'string', 'max:16'],
            'end_time' => ['required', 'string', 'max:16'],
            'capacity' => ['required', 'integer', 'min:1', 'max:20'],
        ]);

        ParlourSlot::create($data);

        return back()->with('success', 'Time slot created.');
    }

    public function storeGallery(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'before_image_url' => ['required', 'string', 'max:500'],
            'after_image_url' => ['required', 'string', 'max:500'],
            'notes' => ['nullable', 'string'],
        ]);

        ParlourBeforeAfterGallery::create($data);

        return back()->with('success', 'Before/After photo saved.');
    }
}
