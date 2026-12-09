<?php

namespace Tests\Feature;

use App\Models\FinancialTransaction;
use App\Models\Order;
use App\Models\ParlourArtist;
use App\Models\ParlourBranch;
use App\Models\ParlourCategory;
use App\Models\ParlourPackage;
use App\Models\ParlourService;
use App\Models\Product;
use App\Models\User;
use App\Services\BeautyBillingService;
use App\Services\BeautyFacilityCareService;
use App\Services\BeautyInventoryService;
use App\Services\BeautyParlourService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class BeautyParlourModuleTest extends TestCase
{
    use RefreshDatabase;

    private function seedParlourFixture(): array
    {
        $branch = ParlourBranch::create([
            'frontend_id' => 'br-banani',
            'name_en' => 'ALVINA Banani Studio',
            'is_active' => true,
            'max_concurrent_bookings' => 3,
            'opening_hours' => collect(range(0, 6))->map(fn (int $d) => [
                'day' => $d,
                'isOpen' => true,
                'open' => '10:00',
                'close' => '21:00',
            ])->all(),
        ]);

        $category = ParlourCategory::create([
            'frontend_id' => 'bcat-facial',
            'name_en' => 'Facial & Skin',
            'is_active' => true,
        ]);

        $service = ParlourService::create([
            'frontend_id' => 'bsrv-hydra',
            'name_en' => 'Hydra Glow Facial',
            'category_name' => 'Facial & Skin',
            'category_id' => $category->id,
            'price' => 3500,
            'duration_minutes' => 60,
            'buffer_minutes' => 15,
            'is_active' => true,
            'status' => 'Published',
            'publication_status' => 'Published',
            'branch_ids' => ['br-banani'],
        ]);

        $artist = ParlourArtist::create([
            'frontend_id' => 'sp-nabila',
            'name_en' => 'Nabila Rahman',
            'phone' => '01711112222',
            'branch_ids' => ['br-banani'],
            'assigned_service_ids' => ['bsrv-hydra'],
            'is_active' => true,
            'is_booking_enabled' => true,
            'availability_status' => 'Available',
            'working_days' => [0, 1, 2, 3, 4, 5, 6],
            'working_hours' => collect(range(0, 6))->map(fn (int $d) => [
                'day' => $d,
                'off' => false,
                'open' => '10:00',
                'close' => '21:00',
            ])->all(),
        ]);

        return compact('branch', 'category', 'service', 'artist');
    }

    public function test_double_booking_for_same_artist_and_time_is_prevented(): void
    {
        ['service' => $service, 'artist' => $artist] = $this->seedParlourFixture();
        $parlour = app(BeautyParlourService::class);
        $date = now()->addDays(2)->toDateString();

        $first = $parlour->createBooking([
            'serviceLocation' => 'in_parlour',
            'branchId' => 'br-banani',
            'preferredStaffId' => $artist->frontend_id,
            'date' => $date,
            'startTime' => '11:00',
            'customerName' => 'Ayesha Khan',
            'customerPhone' => '01711223344',
            'serviceIds' => [$service->frontend_id],
        ], true, 'Admin');

        $this->assertSame('Pending', $first->status);
        $this->assertSame(3500.0, (float) $first->total_amount);

        $this->expectException(RuntimeException::class);
        $parlour->createBooking([
            'serviceLocation' => 'in_parlour',
            'branchId' => 'br-banani',
            'preferredStaffId' => $artist->frontend_id,
            'date' => $date,
            'startTime' => '11:00',
            'customerName' => 'Sabina Yasmin',
            'customerPhone' => '01811223344',
            'serviceIds' => [$service->frontend_id],
        ], true, 'Admin');
    }

    public function test_payment_collection_never_auto_completes_booking_and_isolates_finance(): void
    {
        ['service' => $service, 'artist' => $artist] = $this->seedParlourFixture();
        $parlour = app(BeautyParlourService::class);
        $billing = app(BeautyBillingService::class);
        $date = now()->addDays(3)->toDateString();

        $booking = $parlour->createBooking([
            'serviceLocation' => 'in_parlour',
            'branchId' => 'br-banani',
            'preferredStaffId' => $artist->frontend_id,
            'date' => $date,
            'startTime' => '13:00',
            'customerName' => 'Farhana Karim',
            'customerPhone' => '01911223344',
            'serviceIds' => [$service->frontend_id],
        ], true, 'Admin');

        $invoice = $billing->createInvoice([
            'beauty_booking_id' => $booking->id,
            'customer_name' => $booking->customer_name,
            'customer_phone' => $booking->customer_phone,
            'items' => [[
                'item_type' => 'Service',
                'reference_id' => $service->id,
                'title' => $service->name_en,
                'quantity' => 1,
                'unit_price' => 3500,
            ]],
        ], 'Admin');

        // Partial payment
        $billing->collectPayment($invoice->id, ['amount' => 1500, 'method' => 'bKash'], 'Admin');
        $invoice->refresh();
        $booking->refresh();
        $this->assertSame('Partial', $invoice->payment_status);
        $this->assertSame(2000.0, (float) $invoice->due_amount);
        $this->assertSame('Pending', $booking->status); // Must NOT auto-complete

        // Remaining payment
        $billing->collectPayment($invoice->id, ['amount' => 2000, 'method' => 'Cash'], 'Admin');
        $invoice->refresh();
        $booking->refresh();
        $this->assertSame('Paid', $invoice->payment_status);
        $this->assertSame('Paid', $booking->payment_status);
        $this->assertSame('Pending', $booking->status); // Payment must STILL not mark appointment Completed

        // Isolated into FinancialTransaction with Beauty Parlour division; untouched Orders table
        $this->assertSame(2, FinancialTransaction::where('division', 'Beauty Parlour')->count());
        $this->assertSame(0, Order::count());

        // Refund check
        $billing->processRefund($invoice->id, 500, 'Cash', 'Adjusted add-on', 'Admin');
        $invoice->refresh();
        $this->assertSame(500.0, (float) $invoice->refunded_amount);
    }

    public function test_consumables_auto_deduct_on_complete_and_prevent_negative_stock(): void
    {
        ['service' => $service, 'artist' => $artist] = $this->seedParlourFixture();
        $parlour = app(BeautyParlourService::class);
        $inventory = app(BeautyInventoryService::class);

        $dressProduct = Product::create([
            'sku' => 'DRESS-001',
            'name' => 'Bridal Lehenga Red',
            'slug' => 'bridal-lehenga-red',
            'division' => 'Dress',
            'parlour_consumable' => false,
            'category' => 'Dress',
            'cost_price' => 12000,
            'selling_price' => 18000,
            'stock_qty' => 10,
            'status' => 'Active',
        ]);

        $serumProduct = $inventory->storeProduct([
            'name' => 'Hydra Serum Pod',
            'sku' => 'BP-SERUM-1',
            'stock_qty' => 5,
            'cost_price' => 300,
            'selling_price' => 600,
            'parlour_consumable' => true,
        ]);

        $inventory->saveServiceConsumable($service->id, $serumProduct->id, 2, 'pcs', true);

        $date = now()->addDays(4)->toDateString();
        $booking = $parlour->createBooking([
            'serviceLocation' => 'in_parlour',
            'branchId' => 'br-banani',
            'preferredStaffId' => $artist->frontend_id,
            'date' => $date,
            'startTime' => '15:00',
            'customerName' => 'Tania Haque',
            'customerPhone' => '01611223344',
            'serviceIds' => [$service->frontend_id],
        ], true, 'Admin');

        $parlour->handleAdminAction((string) $booking->id, ['action' => 'confirm'], 'Admin');
        $parlour->handleAdminAction((string) $booking->id, ['action' => 'checkin'], 'Admin');
        $parlour->handleAdminAction((string) $booking->id, ['action' => 'start_service'], 'Admin');
        $parlour->handleAdminAction((string) $booking->id, ['action' => 'complete'], 'Admin');

        $serumProduct->refresh();
        $dressProduct->refresh();
        $this->assertSame(3, (int) $serumProduct->stock_qty);
        $this->assertSame(10, (int) $dressProduct->stock_qty);

        // Non-negative stock guard
        $this->expectException(RuntimeException::class);
        $inventory->adjustStock($serumProduct->id, -10, 'Manual Usage', 'Admin');
    }

    public function test_package_session_redemption_and_facility_care_audit(): void
    {
        $parlour = app(BeautyParlourService::class);
        $facility = app(BeautyFacilityCareService::class);

        $pkg = ParlourPackage::create([
            'frontend_id' => 'bpkg-1',
            'name_en' => 'Bridal 3-Session Glow',
            'price' => 12000,
            'discount_price' => 9900,
            'service_ids' => [],
            'is_active' => true,
            'status' => 'Active',
        ]);

        $cp = $parlour->sellCustomerPackage([
            'parlour_package_id' => $pkg->id,
            'customer_name' => 'Raisa Ahmed',
            'customer_phone' => '01511223344',
            'total_sessions' => 2,
            'amount_paid' => 9900,
        ], 'Admin');

        $parlour->redeemCustomerPackageSession($cp->id, null, 'Admin', 'Session 1');
        $parlour->redeemCustomerPackageSession($cp->id, null, 'Admin', 'Session 2');
        $cp->refresh();
        $this->assertSame(0, (int) $cp->remaining_sessions);

        $facility->createRecord('cleaning_task', ['title' => 'Sanitize Facial Room 1', 'area_name' => 'Facial Room 1'], 'Admin');
        $facility->createRecord('sterilization', ['tools_summary' => 'Tweezer & Extraction Set', 'method' => 'UV Cabinet'], 'Admin');
        $overview = $facility->overview();
        $this->assertSame(1, $overview['pending_cleaning_tasks']);
        $this->assertSame(1, $overview['sterilizations_today']);
    }

    public function test_unauthorized_staff_cannot_access_beauty_billing_or_facility_care(): void
    {
        $staff = User::create([
            'name' => 'Dress Clerk',
            'email' => 'dressclerk@alvina.test',
            'password' => bcrypt('secret-pass-123'),
            'role' => 'Staff',
            'is_active' => true,
            'granted_permissions' => ['orders.update_status'],
        ]);

        $this->actingAs($staff)
            ->get('/admin/parlour/billing')
            ->assertRedirect(route('admin.dashboard'));

        $this->actingAs($staff)
            ->getJson('/admin/parlour/facility-care')
            ->assertStatus(403);
    }
}
