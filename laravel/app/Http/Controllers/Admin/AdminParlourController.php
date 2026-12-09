<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\BeautyBillingRequest;
use App\Http\Requests\BeautyFacilityCareRequest;
use App\Models\BankMfsAccount;
use App\Models\BeautyBooking;
use App\Models\BeautyCleaningSchedule;
use App\Models\BeautyCleaningTask;
use App\Models\BeautyComplaint;
use App\Models\BeautyConsultation;
use App\Models\BeautyCustomerPackage;
use App\Models\BeautyEquipment;
use App\Models\BeautyFollowup;
use App\Models\BeautyInspection;
use App\Models\BeautyInvoice;
use App\Models\BeautyMaintenanceRecord;
use App\Models\BeautyMembership;
use App\Models\BeautyPayment;
use App\Models\BeautySafetyIncident;
use App\Models\BeautySterilizationRecord;
use App\Models\BeautyWaitingList;
use App\Models\BeautyWalkinQueue;
use App\Models\CashierSession;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerReview;
use App\Models\FinancialTransaction;
use App\Models\GiftCard;
use App\Models\NotificationRecord;
use App\Models\ParlourAddon;
use App\Models\ParlourArtist;
use App\Models\ParlourBeforeAfterGallery;
use App\Models\ParlourBranch;
use App\Models\ParlourCategory;
use App\Models\ParlourPackage;
use App\Models\ParlourRoomChair;
use App\Models\ParlourService;
use App\Models\ParlourServiceCombo;
use App\Models\ParlourServiceConsumable;
use App\Models\ParlourSlot;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\StaffAttendance;
use App\Models\StaffMember;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\Supplier;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\BeautyBillingService;
use App\Services\BeautyFacilityCareService;
use App\Services\BeautyInventoryService;
use App\Services\BeautyParlourSerializer;
use App\Services\BeautyParlourService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class AdminParlourController extends Controller
{
    public function __construct(
        private readonly AuditLogService $audit,
        private readonly BeautyParlourService $beauty,
        private readonly BeautyBillingService $billingService,
        private readonly BeautyInventoryService $inventoryService,
        private readonly BeautyFacilityCareService $facilityService
    ) {
    }

    public function index()
    {
        return $this->dashboard();
    }

    public function overview()
    {
        return $this->dashboard();
    }

    /**
     * MENU 1: Dashboard
     */
    public function dashboard()
    {
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();
        $weekEnd = now()->addDays(7)->toDateString();

        $kpis = $this->beauty->dashboardSummary();
        $todaysSchedule = BeautyBooking::whereDate('booking_date', $today)->orderBy('time_slot')->get();
        $tomorrowBookings = BeautyBooking::whereDate('booking_date', $tomorrow)->orderBy('time_slot')->get();
        $upcoming7Days = BeautyBooking::whereBetween('booking_date', [$today, $weekEnd])
            ->whereIn('status', ['Pending', 'Requested', 'Confirmed', 'Rescheduled', 'Checked In', 'In Service'])
            ->orderBy('booking_date')->orderBy('time_slot')->take(40)->get();

        // Real analytics calculations strictly from Beauty Parlour records
        $dailyBookingChart = BeautyBooking::selectRaw('DATE(booking_date) as day, count(*) as total')
            ->where('booking_date', '>=', now()->subDays(13)->toDateString())
            ->groupBy('day')->orderBy('day')->get();

        $popularServices = BeautyBooking::selectRaw('service_name, count(*) as bookings_count, COALESCE(SUM(total_amount),0) as revenue')
            ->whereNotNull('service_name')
            ->groupBy('service_name')->orderByDesc('bookings_count')->take(6)->get();

        $artistPerformance = BeautyBooking::selectRaw('specialist_name, count(*) as total_jobs, COALESCE(SUM(total_amount),0) as revenue')
            ->whereNotNull('specialist_name')
            ->groupBy('specialist_name')->orderByDesc('total_jobs')->take(8)->get();

        $statusDistribution = BeautyBooking::selectRaw('status, count(*) as total')->groupBy('status')->get();
        $paymentDistribution = BeautyInvoice::selectRaw('payment_status, count(*) as total, COALESCE(SUM(paid_amount),0) as collected')
            ->groupBy('payment_status')->get();

        $inventorySummary = $this->inventoryService->summary();
        $alerts = [
            'pending_confirmations' => BeautyBooking::whereIn('status', ['Pending', 'Requested'])->count(),
            'cancelled_today' => BeautyBooking::whereDate('cancelled_at', $today)->count(),
            'low_stock_items' => $inventorySummary['low_stock_items']->take(5),
            'expiring_items' => $inventorySummary['expiring_items']->take(5),
            'pending_invoices' => BeautyInvoice::where('payment_status', '!=', 'Paid')->where('status', 'Issued')->take(5)->get(),
            'maintenance_due' => BeautyEquipment::where('condition_status', '!=', 'Operational')->take(5)->get(),
            'recent_notifications' => NotificationRecord::where('category', 'parlour')->latest()->take(6)->get(),
        ];

        return view('admin.parlour.dashboard', [
            'kpis' => $kpis,
            'todaysSchedule' => $todaysSchedule,
            'tomorrowBookings' => $tomorrowBookings,
            'upcoming7Days' => $upcoming7Days,
            'dailyBookingChart' => $dailyBookingChart,
            'popularServices' => $popularServices,
            'artistPerformance' => $artistPerformance,
            'statusDistribution' => $statusDistribution,
            'paymentDistribution' => $paymentDistribution,
            'alerts' => $alerts,
            'services' => ParlourService::where('is_active', true)->orderBy('name_en')->get(),
            'artists' => ParlourArtist::where('is_active', true)->orderBy('name_en')->get(),
            'customers' => Customer::orderBy('name')->take(100)->get(),
            'branches' => ParlourBranch::where('is_active', true)->get(),
        ]);
    }

    /**
     * MENU 2: Bookings (List, 9 Tabs, New Booking, Calendar, Walk-in Queue, Waiting List)
     */
    public function bookings(Request $request)
    {
        $tab = trim((string) $request->query('tab', 'all'));
        $statusFilter = trim((string) $request->query('status', ''));
        $range = trim((string) $request->query('range', ''));
        $artistId = $request->query('artist_id');
        $serviceId = $request->query('service_id');
        $paymentStatus = trim((string) $request->query('payment_status', ''));
        $source = trim((string) $request->query('source', ''));
        $search = trim((string) $request->query('q', ''));
        $dateFrom = trim((string) $request->query('from', ''));
        $dateTo = trim((string) $request->query('to', ''));

        $query = BeautyBooking::with(['service', 'artist', 'invoice']);
        if ($statusFilter !== '' && $statusFilter !== 'All') {
            $query->where('status', $statusFilter);
        }
        if ($range === 'today') {
            $query->whereDate('booking_date', today());
        } elseif ($range === 'tomorrow') {
            $query->whereDate('booking_date', now()->addDay()->toDateString());
        } elseif ($range === 'week') {
            $query->whereBetween('booking_date', [now()->startOfWeek()->toDateString(), now()->endOfWeek()->toDateString()]);
        } elseif ($range === 'month') {
            $query->whereBetween('booking_date', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()]);
        }
        if ($dateFrom !== '') {
            $query->whereDate('booking_date', '>=', $dateFrom);
        }
        if ($dateTo !== '') {
            $query->whereDate('booking_date', '<=', $dateTo);
        }
        if ($artistId) {
            $query->where('parlour_artist_id', (int) $artistId);
        }
        if ($serviceId) {
            $query->where('parlour_service_id', (int) $serviceId);
        }
        if ($paymentStatus !== '') {
            $query->where('payment_status', $paymentStatus);
        }
        if ($source !== '') {
            $query->where('source', $source);
        }
        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('booking_code', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        $statusCounts = [
            'All' => BeautyBooking::count(),
            'Pending' => BeautyBooking::whereIn('status', ['Pending', 'Requested'])->count(),
            'Confirmed' => BeautyBooking::where('status', 'Confirmed')->count(),
            'Checked In' => BeautyBooking::where('status', 'Checked In')->count(),
            'In Service' => BeautyBooking::whereIn('status', ['In Service', 'In Progress'])->count(),
            'Completed' => BeautyBooking::where('status', 'Completed')->count(),
            'Cancelled' => BeautyBooking::where('status', 'Cancelled')->count(),
            'Rescheduled' => BeautyBooking::where('status', 'Rescheduled')->count(),
            'No-Show' => BeautyBooking::whereIn('status', ['No-Show', 'No Show'])->count(),
        ];

        return view('admin.parlour.bookings', [
            'tab' => $tab,
            'statusFilter' => $statusFilter ?: 'All',
            'statusCounts' => $statusCounts,
            'bookings' => $query->orderByDesc('booking_date')->orderByDesc('id')->paginate(25)->withQueryString(),
            'services' => ParlourService::where('is_active', true)->orderBy('name_en')->get(),
            'addons' => ParlourAddon::where('is_active', true)->get(),
            'artists' => ParlourArtist::where('is_active', true)->orderBy('name_en')->get(),
            'branches' => ParlourBranch::where('is_active', true)->get(),
            'customers' => Customer::orderBy('name')->take(120)->get(),
            'walkinQueue' => BeautyWalkinQueue::with(['service', 'artist'])->latest()->take(40)->get(),
            'waitingList' => BeautyWaitingList::with(['service', 'preferredArtist'])->latest()->take(40)->get(),
            'roomsChairs' => ParlourRoomChair::where('is_active', true)->get(),
            'slots' => ParlourSlot::with('artist')->where('slot_date', '>=', today()->toDateString())->orderBy('slot_date')->take(50)->get(),
        ]);
    }

    public function calendar()
    {
        return redirect()->route('admin.parlour.bookings', ['tab' => 'calendar']);
    }

    public function storeBooking(Request $request)
    {
        $request->validate([
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:20'],
        ]);

        try {
            $actor = $request->user()?->name ?? 'Admin';
            $serviceIds = array_values(array_filter((array) $request->input('service_ids', [])));
            if (count($serviceIds) === 0 && $request->filled('parlour_service_id')) {
                $serviceIds = [(string) $request->input('parlour_service_id')];
            }

            $booking = $this->beauty->createBooking([
                'branchId' => $request->input('branch_id_ref'),
                'date' => $request->input('booking_date'),
                'startTime' => $request->input('time_slot'),
                'customerId' => $request->input('customer_id'),
                'customerName' => $request->input('customer_name'),
                'customerPhone' => $request->input('customer_phone'),
                'customerEmail' => $request->input('customer_email'),
                'bookingType' => $request->filled('parlour_package_id') ? 'package' : 'service',
                'packageId' => $request->input('parlour_package_id'),
                'serviceIds' => $serviceIds,
                'addonIds' => (array) $request->input('addon_ids', []),
                'preferredStaffId' => $request->input('parlour_artist_id') ?: 'any',
                'discountAmount' => (float) $request->input('discount_amount', 0),
                'paidAmount' => (float) $request->input('advance_paid', 0),
                'specialNotes' => $request->input('special_notes'),
                'adminNote' => $request->input('staff_note'),
                'source' => $request->input('source', 'Admin'),
                'initialStatus' => $request->input('save_mode') === 'confirm' ? 'Confirmed' : 'Pending',
                'serviceLocation' => 'in_parlour',
            ], true, $actor);

            $this->audit->record('parlour', 'Booking Created', BeautyBooking::class, $booking->id, ['booking_code' => $booking->booking_code], $request);

            if ($request->input('save_mode') === 'invoice') {
                return redirect()->route('admin.parlour.billing', ['tab' => 'pos', 'booking_id' => $booking->id])
                    ->with('success', "Booking {$booking->booking_code} created. Ready to issue invoice.");
            }

            return back()->with('success', "Booking {$booking->booking_code} saved cleanly.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()])->withInput();
        }
    }

    public function updateBookingStatus(Request $request, BeautyBooking $booking)
    {
        $actionMap = [
            'Confirmed' => 'confirm',
            'Checked In' => 'checkin',
            'In Service' => 'start_service',
            'Completed' => 'complete',
            'Cancelled' => 'cancel',
            'No-Show' => 'no_show',
        ];
        $status = (string) $request->input('status', '');
        $action = (string) ($request->input('action') ?: ($actionMap[$status] ?? ''));
        if ($action === '') {
            return back()->withErrors(['booking' => 'Invalid booking workflow action.']);
        }

        try {
            $actor = $request->user()?->name ?? 'Admin';
            $this->beauty->handleAdminAction((string) $booking->id, [
                'action' => $action,
                'reason' => $request->input('reason'),
            ], $actor);
            $this->audit->record('parlour', "Booking {$action}", BeautyBooking::class, $booking->id, ['action' => $action], $request);

            return back()->with('success', "Booking {$booking->booking_code} updated ({$action}).");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()]);
        }
    }

    public function rescheduleBooking(Request $request, BeautyBooking $booking)
    {
        $data = $request->validate([
            'booking_date' => ['required', 'date'],
            'time_slot' => ['required', 'string', 'max:20'],
            'parlour_artist_id' => ['nullable', 'integer'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        try {
            $actor = $request->user()?->name ?? 'Admin';
            $history = is_array($booking->reschedule_history) ? $booking->reschedule_history : [];
            $history[] = [
                'from_date' => $booking->booking_date?->toDateString(),
                'from_time' => $booking->time_slot,
                'to_date' => $data['booking_date'],
                'to_time' => $data['time_slot'],
                'actor' => $actor,
                'reason' => $data['reason'] ?? 'Rescheduled by staff',
                'at' => now()->toIso8601String(),
            ];
            $booking->update(['reschedule_history' => $history]);

            $this->beauty->handleAdminAction((string) $booking->id, [
                'action' => 'reschedule',
                'date' => $data['booking_date'],
                'startTime' => $data['time_slot'],
                'staffId' => $data['parlour_artist_id'] ?? null,
                'reason' => $data['reason'] ?? null,
            ], $actor);

            return back()->with('success', "Booking {$booking->booking_code} rescheduled with history preserved.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['booking' => $e->getMessage()]);
        }
    }

    public function storeWalkin(Request $request)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'parlour_service_id' => ['nullable', 'integer', 'exists:parlour_services,id'],
            'parlour_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $walkin = $this->beauty->addWalkin($data);

        return back()->with('success', "Walk-in queue ticket {$walkin->queue_number} issued.");
    }

    public function advanceWalkin(Request $request, BeautyWalkinQueue $walkin)
    {
        $data = $request->validate(['status' => ['required', 'in:Waiting,In Service,Completed,Cancelled']]);
        $this->beauty->advanceWalkin($walkin->id, $data['status']);

        return back()->with('success', "Walk-in {$walkin->queue_number} moved to {$data['status']}.");
    }

    public function storeWaitingList(Request $request)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:140'],
            'contact_number' => ['required', 'string', 'max:40'],
            'parlour_service_id' => ['nullable', 'integer', 'exists:parlour_services,id'],
            'preferred_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'preferred_date' => ['required', 'date'],
            'preferred_time' => ['nullable', 'string', 'max:30'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $this->beauty->addWaitingList($data);

        return back()->with('success', 'Customer added to Beauty Parlour waiting list.');
    }

    public function exportBookingsCsv()
    {
        $rows = BeautyBooking::orderByDesc('booking_date')->get();
        $csv = "Booking ID,Customer,Phone,Service,Artist,Date,Start Time,End Time,Status,Payment Status,Total Amount\n";
        foreach ($rows as $r) {
            $csv .= sprintf(
                "\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",%.2f\n",
                $r->booking_code,
                str_replace('"', '""', $r->customer_name),
                $r->customer_phone,
                str_replace('"', '""', $r->service_name ?? ''),
                str_replace('"', '""', $r->specialist_name ?? ''),
                $r->booking_date?->toDateString() ?? '',
                $r->time_slot ?? '',
                $r->end_time ?? '',
                $r->status,
                $r->payment_status,
                (float) $r->total_amount
            );
        }

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="beauty-parlour-bookings-' . now()->format('Ymd') . '.csv"',
        ]);
    }

    /**
     * MENU 3: Services (Categories, Services, Add-ons, Combos, Settings)
     */
    public function services(Request $request)
    {
        return view('admin.parlour.services', [
            'tab' => $request->query('tab', 'services'),
            'categories' => ParlourCategory::orderBy('sort_order')->orderBy('id')->get(),
            'services' => ParlourService::orderBy('sort_order')->orderByDesc('id')->paginate(30),
            'addons' => ParlourAddon::orderByDesc('id')->get(),
            'combos' => ParlourServiceCombo::latest()->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
            'consumableProducts' => Product::where(fn ($q) => $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true))->get(),
            'serviceSettings' => SystemSetting::where('key', 'beauty_parlour_config')->value('value') ?? BeautyParlourSerializer::defaultConfig(),
        ]);
    }

    public function categories()
    {
        return redirect()->route('admin.parlour.services', ['tab' => 'categories']);
    }

    public function storeCategory(Request $request)
    {
        $data = $request->validate([
            'name_en' => ['required', 'string', 'max:140'],
            'description_en' => ['nullable', 'string', 'max:500'],
            'image' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer'],
        ]);

        ParlourCategory::create(array_merge($data, [
            'frontend_id' => 'cat-' . strtolower(Str::random(8)),
            'slug' => Str::slug($data['name_en']) . '-' . strtolower(Str::random(4)),
            'is_active' => true,
        ]));

        return back()->with('success', 'Service category created.');
    }

    public function toggleCategory(ParlourCategory $category)
    {
        $category->update(['is_active' => ! $category->is_active]);

        return back()->with('success', 'Category status updated.');
    }

    public function destroyCategory(ParlourCategory $category)
    {
        $category->delete();

        return back()->with('success', 'Service category deleted.');
    }

    public function storeService(Request $request)
    {
        $data = $request->validate([
            'category_name' => ['required', 'string', 'max:100'],
            'service_code' => ['nullable', 'string', 'max:60'],
            'name_en' => ['required', 'string', 'max:160'],
            'name_bn' => ['nullable', 'string', 'max:160'],
            'short_desc_en' => ['nullable', 'string', 'max:500'],
            'duration_minutes' => ['required', 'integer', 'min:10'],
            'buffer_minutes' => ['nullable', 'integer', 'min:0'],
            'price' => ['required', 'numeric', 'min:0'],
            'original_price' => ['nullable', 'numeric', 'min:0'],
            'advance_required' => ['nullable', 'boolean'],
            'advance_amount' => ['nullable', 'numeric', 'min:0'],
            'is_bridal' => ['nullable', 'boolean'],
            'publication_status' => ['nullable', 'in:Draft,Published,Archived'],
            'online_booking_enabled' => ['nullable', 'boolean'],
        ]);

        $pub = $data['publication_status'] ?? ($request->input('save_mode') === 'publish' ? 'Published' : 'Draft');
        ParlourService::create(array_merge($data, [
            'frontend_id' => 'bsrv-' . strtolower(Str::random(8)),
            'slug' => Str::slug($data['name_en']) . '-' . strtolower(Str::random(4)),
            'service_code' => $data['service_code'] ?? ('SRV-' . strtoupper(Str::random(5))),
            'publication_status' => $pub,
            'status' => $pub === 'Published' ? 'Active' : $pub,
            'is_active' => $pub === 'Published',
            'online_booking_enabled' => $request->boolean('online_booking_enabled', true),
        ]));

        return back()->with('success', 'Parlour service saved.');
    }

    public function updateService(Request $request, ParlourService $service)
    {
        $data = $request->validate([
            'category_name' => ['required', 'string', 'max:100'],
            'name_en' => ['required', 'string', 'max:160'],
            'name_bn' => ['nullable', 'string', 'max:160'],
            'duration_minutes' => ['required', 'integer', 'min:10'],
            'buffer_minutes' => ['nullable', 'integer', 'min:0'],
            'price' => ['required', 'numeric', 'min:0'],
            'original_price' => ['nullable', 'numeric', 'min:0'],
            'publication_status' => ['nullable', 'in:Draft,Published,Archived'],
        ]);

        $pub = $data['publication_status'] ?? $service->publication_status ?? 'Published';
        $service->update(array_merge($data, [
            'publication_status' => $pub,
            'status' => $pub === 'Published' ? 'Active' : $pub,
            'is_active' => $request->boolean('is_active', $pub === 'Published'),
        ]));

        return back()->with('success', 'Parlour service updated (existing bookings keep price snapshot).');
    }

    public function destroyService(ParlourService $service)
    {
        $service->delete();

        return back()->with('success', 'Parlour service archived/deleted.');
    }

    public function storeAddon(Request $request)
    {
        $data = $request->validate([
            'name_en' => ['required', 'string', 'max:140'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration_minutes' => ['required', 'integer', 'min:5'],
            'description_en' => ['nullable', 'string', 'max:400'],
        ]);

        ParlourAddon::create(array_merge($data, [
            'frontend_id' => 'addon-' . strtolower(Str::random(8)),
            'is_active' => true,
        ]));

        return back()->with('success', 'Add-on service created.');
    }

    public function storeCombo(Request $request)
    {
        $data = $request->validate([
            'combo_name' => ['required', 'string', 'max:160'],
            'included_service_ids' => ['required', 'array', 'min:2'],
            'combo_price' => ['required', 'numeric', 'min:0'],
            'valid_until' => ['nullable', 'date'],
        ]);

        $this->beauty->storeCombo($data);

        return back()->with('success', 'Combo service bundle saved.');
    }

    /**
     * MENU 4: Artists (Directory, Schedule & Breaks, Attendance via HR, Room/Chair, Performance)
     */
    public function artists(Request $request)
    {
        return view('admin.parlour.artists', [
            'tab' => $request->query('tab', 'list'),
            'artists' => ParlourArtist::with('staffMember')->latest()->paginate(25),
            'hrStaff' => StaffMember::orderBy('name')->get(),
            'services' => ParlourService::where('is_active', true)->orderBy('name_en')->get(),
            'attendances' => StaffAttendance::with('staffMember')->latest('date')->take(40)->get(),
            'roomsChairs' => ParlourRoomChair::orderBy('code')->get(),
            'performanceStats' => BeautyBooking::selectRaw('parlour_artist_id, specialist_name, count(*) as jobs, SUM(CASE WHEN status = "Completed" THEN 1 ELSE 0 END) as completed_jobs, COALESCE(SUM(total_amount),0) as revenue')
                ->whereNotNull('parlour_artist_id')
                ->groupBy('parlour_artist_id', 'specialist_name')
                ->get(),
        ]);
    }

    public function storeArtist(Request $request)
    {
        $data = $request->validate([
            'staff_member_id' => ['nullable', 'integer', 'exists:staff_members,id'],
            'employee_id' => ['nullable', 'string', 'max:60'],
            'name_en' => ['required', 'string', 'max:140'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:180'],
            'specialty' => ['nullable', 'string', 'max:120'],
            'experience_years' => ['nullable', 'integer', 'min:0'],
            'commission_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'room_chair_default' => ['nullable', 'string', 'max:80'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'branch_name' => ['nullable', 'string', 'max:120'],
            'joining_date' => ['nullable', 'date'],
        ]);

        ParlourArtist::create(array_merge($data, [
            'frontend_id' => 'sp-' . strtolower(Str::random(8)),
            'is_active' => true,
            'is_booking_enabled' => true,
            'working_hours' => BeautyParlourSerializer::defaultOpeningHours(),
        ]));

        return back()->with('success', 'Parlour artist added.');
    }

    public function destroyArtist(ParlourArtist $artist)
    {
        $artist->delete();

        return back()->with('success', 'Artist archived.');
    }

    public function storeRoomChair(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:120'],
            'kind' => ['required', 'in:Room,Chair,Suite,Wash Station'],
            'floor_zone' => ['nullable', 'string', 'max:80'],
            'assigned_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'status' => ['nullable', 'in:Available,Occupied,Cleaning,Maintenance'],
        ]);

        $this->beauty->storeRoomChair($data);

        return back()->with('success', 'Room / Chair allocation saved.');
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

        return back()->with('success', 'Schedule time slot created.');
    }

    public function toggleSlotBlock(ParlourSlot $slot)
    {
        $slot->update(['is_blocked' => ! $slot->is_blocked]);

        return back()->with('success', $slot->is_blocked ? 'Slot blocked.' : 'Slot unblocked.');
    }

    /**
     * MENU 5: Customers (Linked to Shared CRM, 360 Beauty Profile, Consultations, Reviews, Complaints, Follow-ups)
     */
    public function customers(Request $request)
    {
        $search = trim((string) $request->query('q', ''));
        $customersQuery = Customer::withCount(['beautyBookings'])->orderByDesc('beauty_bookings_count')->orderByDesc('id');
        if ($search !== '') {
            $customersQuery->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%"));
        }

        return view('admin.parlour.customers', [
            'tab' => $request->query('tab', 'directory'),
            'customers' => $customersQuery->paginate(25)->withQueryString(),
            'consultations' => BeautyConsultation::with(['customer', 'artist'])->latest()->take(40)->get(),
            'reviews' => CustomerReview::where(fn ($q) => $q->whereNull('product_id')->orWhere('division', 'Beauty Parlour'))->latest()->take(50)->get(),
            'complaints' => BeautyComplaint::with('customer')->latest()->take(40)->get(),
            'followups' => BeautyFollowup::with('customer')->orderBy('due_date')->take(40)->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
        ]);
    }

    public function reviews()
    {
        return redirect()->route('admin.parlour.customers', ['tab' => 'reviews']);
    }

    public function moderateReview(Request $request, CustomerReview $review)
    {
        $data = $request->validate([
            'status' => ['required', 'in:Approved,Rejected,Pending,Hidden'],
            'reply' => ['nullable', 'string', 'max:600'],
        ]);
        $review->update($data);

        return back()->with('success', 'Customer review moderated.');
    }

    public function storeConsultation(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'parlour_artist_id' => ['nullable', 'integer', 'exists:parlour_artists,id'],
            'skin_type' => ['nullable', 'string', 'max:80'],
            'hair_type' => ['nullable', 'string', 'max:80'],
            'allergies' => ['nullable', 'string', 'max:500'],
            'patch_test_result' => ['nullable', 'string', 'max:80'],
            'contraindications' => ['nullable', 'string', 'max:500'],
            'formula_notes' => ['nullable', 'string', 'max:1000'],
            'private_notes' => ['nullable', 'string', 'max:1000'],
            'consent_signed' => ['nullable', 'boolean'],
        ]);

        $this->beauty->storeConsultation($data, $request->user()?->name ?? 'Admin');

        return back()->with('success', 'Private consultation note recorded securely.');
    }

    public function storeComplaint(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
            'category' => ['required', 'string', 'max:80'],
            'severity' => ['required', 'in:Low,Medium,High,Critical'],
            'subject' => ['required', 'string', 'max:200'],
            'description' => ['required', 'string', 'max:1500'],
        ]);

        $ticket = $this->beauty->storeComplaint($data);

        return back()->with('success', "Complaint {$ticket->ticket_no} logged.");
    }

    public function storeFollowup(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'due_date' => ['required', 'date'],
            'channel' => ['required', 'in:Phone,WhatsApp,SMS,Email'],
            'notes' => ['nullable', 'string', 'max:600'],
        ]);

        $this->beauty->storeFollowup($data);

        return back()->with('success', 'Follow-up reminder scheduled.');
    }

    /**
     * MENU 6: Packages (Packages List, Create Package, Customer Packages, Memberships, Gift Cards, Promos)
     */
    public function packages(Request $request)
    {
        return view('admin.parlour.packages', [
            'tab' => $request->query('tab', 'packages'),
            'packages' => ParlourPackage::latest()->paginate(25),
            'services' => ParlourService::where('is_active', true)->orderBy('name_en')->get(),
            'customerPackages' => BeautyCustomerPackage::with(['package', 'customer'])->latest()->take(40)->get(),
            'memberships' => BeautyMembership::with('customer')->latest()->take(40)->get(),
            'giftCards' => GiftCard::latest()->take(40)->get(),
            'coupons' => Coupon::whereIn('division', ['All', 'Beauty Parlour'])->latest()->take(40)->get(),
            'customers' => Customer::orderBy('name')->take(100)->get(),
        ]);
    }

    public function storePackage(Request $request)
    {
        $data = $request->validate([
            'name_en' => ['required', 'string', 'max:160'],
            'package_code' => ['nullable', 'string', 'max:60'],
            'price' => ['required', 'numeric', 'min:0'],
            'discount_price' => ['nullable', 'numeric', 'min:0'],
            'total_sessions' => ['required', 'integer', 'min:1'],
            'validity_days' => ['required', 'integer', 'min:1'],
            'description_en' => ['nullable', 'string', 'max:500'],
            'service_ids' => ['nullable', 'array'],
        ]);

        ParlourPackage::create(array_merge($data, [
            'frontend_id' => 'pkg-' . strtolower(Str::random(8)),
            'slug' => Str::slug($data['name_en']) . '-' . strtolower(Str::random(4)),
            'package_code' => $data['package_code'] ?? ('PKG-' . strtoupper(Str::random(5))),
            'is_active' => true,
            'status' => 'Active',
        ]));

        return back()->with('success', 'Parlour package saved.');
    }

    public function destroyPackage(ParlourPackage $package)
    {
        $package->delete();

        return back()->with('success', 'Package archived.');
    }

    public function sellCustomerPackage(Request $request)
    {
        $data = $request->validate([
            'parlour_package_id' => ['required', 'integer', 'exists:parlour_packages,id'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['nullable', 'string', 'max:140'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
        ]);

        try {
            $rec = $this->beauty->sellCustomerPackage($data, $request->user()?->name ?? 'Admin');

            return back()->with('success', "Customer package {$rec->record_code} issued with {$rec->total_sessions} sessions.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['package' => $e->getMessage()]);
        }
    }

    public function redeemPackageSession(Request $request, BeautyCustomerPackage $customerPackage)
    {
        try {
            $updated = $this->beauty->redeemCustomerPackageSession($customerPackage->id, null, $request->user()?->name ?? 'Admin', $request->input('notes'));

            return back()->with('success', "Redeemed 1 session. Remaining: {$updated->remaining_sessions}.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['package' => $e->getMessage()]);
        }
    }

    public function storeMembership(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:40'],
            'tier_name' => ['required', 'string', 'max:80'],
            'fee' => ['required', 'numeric', 'min:0'],
            'discount_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'end_date' => ['nullable', 'date'],
        ]);

        $mem = $this->beauty->createMembership($data);

        return back()->with('success', "Membership {$mem->membership_code} activated.");
    }

    /**
     * MENU 7: Billing (Strictly separate from Showroom Sales)
     */
    public function billing(Request $request)
    {
        $today = today()->toDateString();
        $openCashier = CashierSession::where('status', 'Open')->latest('id')->first();

        return view('admin.parlour.billing', [
            'tab' => $request->query('tab', 'dashboard'),
            'todayRevenue' => (float) FinancialTransaction::where('division', 'Beauty Parlour')->where('type', 'Income')->whereDate('transacted_at', $today)->sum('amount'),
            'totalDue' => (float) BeautyInvoice::where('status', 'Issued')->sum('due_amount'),
            'invoices' => BeautyInvoice::with(['items', 'payments', 'booking'])->latest()->paginate(25),
            'payments' => BeautyPayment::with('invoice')->latest('paid_at')->take(40)->get(),
            'cashierSessions' => CashierSession::latest()->take(20)->get(),
            'openCashier' => $openCashier,
            'bookings' => BeautyBooking::orderByDesc('booking_date')->take(50)->get(),
            'services' => ParlourService::where('is_active', true)->get(),
            'addons' => ParlourAddon::where('is_active', true)->get(),
            'packages' => ParlourPackage::where('is_active', true)->get(),
            'products' => Product::where(fn ($q) => $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true))->where('stock_qty', '>', 0)->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
            'customers' => Customer::orderBy('name')->take(100)->get(),
            'accounts' => BankMfsAccount::where('is_active', true)->get(),
            'prefillBooking' => $request->filled('booking_id') ? BeautyBooking::find((int) $request->query('booking_id')) : null,
        ]);
    }

    public function createInvoice(BeautyBillingRequest $request)
    {
        try {
            $invoice = $this->billingService->createInvoice($request->validated(), $request->user()?->name ?? 'Admin');
            $this->audit->record('parlour', 'Beauty Invoice Created', BeautyInvoice::class, $invoice->id, ['invoice_no' => $invoice->invoice_no], $request);

            return back()->with('success', "Beauty Invoice {$invoice->invoice_no} issued (Total ৳{$invoice->total_amount}).");
        } catch (RuntimeException $e) {
            return back()->withErrors(['billing' => $e->getMessage()])->withInput();
        }
    }

    public function collectPayment(Request $request, BeautyInvoice $invoice)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', 'in:Cash,bKash,Nagad,Rocket,Bank Transfer,Card,Gift Card'],
            'transaction_ref' => ['nullable', 'string', 'max:120'],
            'gift_card_code' => ['nullable', 'string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        try {
            $payment = $this->billingService->collectPayment($invoice->id, $data, $request->user()?->name ?? 'Admin');

            return back()->with('success', "Payment {$payment->payment_no} (৳{$payment->amount}) recorded cleanly.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['billing' => $e->getMessage()]);
        }
    }

    public function processRefund(Request $request, BeautyInvoice $invoice)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', 'in:Cash,bKash,Nagad,Rocket,Bank Transfer,Card'],
            'reason' => ['required', 'string', 'max:400'],
        ]);

        try {
            $refund = $this->billingService->processRefund($invoice->id, (float) $data['amount'], $data['method'], $data['reason'], $request->user()?->name ?? 'Admin');

            return back()->with('success', "Refund {$refund->payment_no} processed and ledger reversed.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['billing' => $e->getMessage()]);
        }
    }

    /**
     * MENU 8: Inventory (Reuses Shared Product & StockMovement Tables)
     */
    public function inventory(Request $request)
    {
        $products = Product::where(fn ($q) => $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true))
            ->orderBy('name')->paginate(25);

        return view('admin.parlour.inventory', [
            'tab' => $request->query('tab', 'overview'),
            'summary' => $this->inventoryService->summary(),
            'products' => $products,
            'allParlourProducts' => Product::where(fn ($q) => $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true))->orderBy('name')->get(),
            'services' => ParlourService::where('is_active', true)->get(),
            'consumables' => ParlourServiceConsumable::with(['service', 'product'])->get(),
            'movements' => StockMovement::with('product')->whereHas('product', fn ($q) => $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true))->latest()->take(50)->get(),
            'suppliers' => Supplier::where('status', 'Active')->get(),
            'purchases' => Purchase::with('supplier')->where('division', 'Beauty Parlour')->latest()->take(25)->get(),
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function storeInventoryProduct(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'sku' => ['nullable', 'string', 'max:80'],
            'batch_number' => ['nullable', 'string', 'max:80'],
            'expiry_date' => ['nullable', 'date'],
            'category' => ['required', 'string', 'max:100'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'stock_qty' => ['required', 'integer', 'min:0'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:1'],
            'unit_label' => ['nullable', 'string', 'max:40'],
        ]);

        $product = $this->inventoryService->storeProduct(array_merge($data, ['actor_name' => $request->user()?->name ?? 'Admin']));

        return back()->with('success', "Beauty product {$product->name} added to inventory.");
    }

    public function adjustInventoryStock(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'direction' => ['required', 'in:in,out,adjust,transfer'],
            'quantity' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        try {
            $delta = $data['direction'] === 'in' ? (int) $data['quantity'] : -(int) $data['quantity'];
            $typeLabel = match ($data['direction']) {
                'in' => 'Beauty Stock In',
                'out' => 'Beauty Stock Out',
                'transfer' => 'Beauty Stock Transfer',
                default => 'Beauty Stock Adjustment',
            };
            $product = $this->inventoryService->adjustStock(
                (int) $data['product_id'],
                $delta,
                $typeLabel,
                $request->user()?->name ?? 'Admin',
                $data['notes'] ?? null
            );

            return back()->with('success', "Updated {$product->name} stock to {$product->stock_qty} {$product->unit_label}.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['inventory' => $e->getMessage()]);
        }
    }

    public function saveServiceConsumable(Request $request)
    {
        $data = $request->validate([
            'parlour_service_id' => ['required', 'integer', 'exists:parlour_services,id'],
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'qty_per_service' => ['required', 'numeric', 'min:0.01'],
            'unit' => ['nullable', 'string', 'max:40'],
        ]);

        $this->inventoryService->saveServiceConsumable(
            (int) $data['parlour_service_id'],
            (int) $data['product_id'],
            (float) $data['qty_per_service'],
            $data['unit'] ?? 'pcs',
            true
        );

        return back()->with('success', 'Service consumable rule linked.');
    }

    /**
     * MENU 9: Management (Internal Tabs ONLY: Gallery, Reports, Settings)
     */
    public function management(Request $request)
    {
        $tab = (string) $request->query('tab', 'gallery');
        $kpis = $this->beauty->dashboardSummary();
        $inv = $this->inventoryService->summary();
        $fac = $this->facilityService->overview();

        return view('admin.parlour.management', [
            'tab' => $tab,
            'gallery' => ParlourBeforeAfterGallery::latest()->paginate(24),
            'services' => ParlourService::where('is_active', true)->get(),
            'artists' => ParlourArtist::where('is_active', true)->get(),
            'branches' => ParlourBranch::orderBy('id')->get(),
            'settings' => SystemSetting::where('key', 'beauty_parlour_config')->value('value') ?? BeautyParlourSerializer::defaultConfig(),
            'kpis' => $kpis,
            'inventorySummary' => $inv,
            'facilityOverview' => $fac,
            'revenueByMethod' => FinancialTransaction::selectRaw('payment_method, COALESCE(SUM(amount),0) as total')
                ->where('division', 'Beauty Parlour')->where('type', 'Income')->groupBy('payment_method')->get(),
        ]);
    }

    public function gallery()
    {
        return redirect()->route('admin.parlour.management', ['tab' => 'gallery']);
    }

    public function branches()
    {
        return redirect()->route('admin.parlour.management', ['tab' => 'settings']);
    }

    public function settings()
    {
        return redirect()->route('admin.parlour.management', ['tab' => 'settings']);
    }

    public function storeGallery(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['nullable', 'string', 'max:60'],
            'before_image_url' => ['required', 'string', 'max:500'],
            'after_image_url' => ['required', 'string', 'max:500'],
            'artist_name' => ['nullable', 'string', 'max:140'],
            'customer_consent_signed' => ['nullable', 'boolean'],
            'visibility' => ['nullable', 'in:Public,Private'],
            'notes' => ['nullable', 'string'],
        ]);

        $consent = $request->boolean('customer_consent_signed', false);
        $isPublished = $consent && ($data['visibility'] ?? 'Public') === 'Public';

        ParlourBeforeAfterGallery::create(array_merge($data, [
            'frontend_id' => 'bgal-' . strtolower(Str::random(8)),
            'image' => $data['after_image_url'],
            'customer_consent_signed' => $consent,
            'is_published' => $isPublished,
        ]));

        return back()->with('success', $isPublished ? 'Gallery item published.' : 'Gallery item saved privately (requires signed consent for public publishing).');
    }

    public function saveSettings(Request $request)
    {
        $existing = SystemSetting::where('key', 'beauty_parlour_config')->value('value') ?? BeautyParlourSerializer::defaultConfig();
        $merged = array_replace_recursive($existing, $request->except(['_token']));

        $this->beauty->saveConfig($merged, $request->user()?->name ?? 'Admin');
        $this->audit->record('parlour', 'Settings Updated', null, null, ['keys' => array_keys($request->except(['_token']))], $request);

        return back()->with('success', 'Beauty Parlour settings saved.');
    }

    /**
     * MENU 10: Facility Care (Cleaning, Schedules, Sterilization, Equipment, Maintenance, Repairs, Incidents, Audits)
     */
    public function facilityCare(Request $request)
    {
        return view('admin.parlour.facility_care', [
            'tab' => $request->query('tab', 'dashboard'),
            'overview' => $this->facilityService->overview(),
            'tasks' => BeautyCleaningTask::with('schedule')->orderByDesc('task_date')->take(40)->get(),
            'schedules' => BeautyCleaningSchedule::latest()->take(30)->get(),
            'sterilizations' => BeautySterilizationRecord::with('equipment')->latest('sterilized_at')->take(40)->get(),
            'equipmentList' => BeautyEquipment::latest()->take(40)->get(),
            'maintenances' => BeautyMaintenanceRecord::with('equipment')->latest()->take(40)->get(),
            'incidents' => BeautySafetyIncident::latest('incident_at')->take(40)->get(),
            'inspections' => BeautyInspection::latest('inspection_date')->take(30)->get(),
        ]);
    }

    public function storeFacilityRecord(BeautyFacilityCareRequest $request)
    {
        $data = array_merge($request->validated(), $request->all());
        $actor = $request->user()?->name ?? 'Admin';
        $this->facilityService->createRecord($data['record_kind'], $data, $actor);
        $this->audit->record('parlour', "Facility Care: {$data['record_kind']}", null, null, $request->only(['record_kind', 'title', 'severity']), $request);

        return back()->with('success', 'Facility Care record saved.');
    }

    public function completeCleaningTask(Request $request, BeautyCleaningTask $task)
    {
        $this->facilityService->completeCleaningTask($task->id, $request->user()?->name ?? 'Admin');

        return back()->with('success', "Cleaning task '{$task->task_title}' verified.");
    }
}
