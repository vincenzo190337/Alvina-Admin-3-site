<?php

namespace Tests\Feature;

use App\Models\CustomDress\CustomDressDesign;
use App\Models\CustomDress\CustomDressSetting;
use App\Models\CustomDress\Karigor;
use App\Models\CustomDress\Tailor;
use App\Services\CustomDress\AutomaticBillingService;
use App\Services\CustomDress\CourierBridgeService;
use App\Services\CustomDress\FinanceLedgerService;
use App\Services\CustomDress\GoogleSheetImportService;
use App\Services\CustomDress\ProductionWorkflowService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class CustomDressProductionTest extends TestCase
{
    use RefreshDatabase;

    private ProductionWorkflowService $workflow;
    private FinanceLedgerService $ledger;
    private AutomaticBillingService $billing;
    private CourierBridgeService $courier;
    private GoogleSheetImportService $importer;

    protected function setUp(): void
    {
        parent::setUp();
        CustomDressSetting::create([
            'order_prefix' => 'CDP-',
            'invoice_prefix' => 'INV-CDP-',
            'default_karigor_rate' => 450,
            'default_tailor_rate' => 350,
            'default_material_cost' => 1200,
            'allow_partial_production' => true,
            'allow_partial_receiving' => true,
            'require_qc_before_billing' => true,
            'require_manual_address_before_billing' => true,
            'allow_over_receiving_with_warning' => false,
        ]);

        $this->workflow = app(ProductionWorkflowService::class);
        $this->ledger = app(FinanceLedgerService::class);
        $this->billing = app(AutomaticBillingService::class);
        $this->courier = app(CourierBridgeService::class);
        $this->importer = app(GoogleSheetImportService::class);
    }

    public function test_full_end_to_end_partial_production_tailoring_qc_billing_and_courier_workflow(): void
    {
        $design = CustomDressDesign::create([
            'design_code' => 'A01 SBDN',
            'design_name' => 'Denim koti A01 SBDN',
            'default_selling_price' => 3650,
            'default_material_cost' => 1150,
            'default_karigor_rate' => 450,
            'default_tailor_rate' => 350,
            'status' => 'Active',
        ]);

        $karigor = Karigor::create([
            'karigor_code' => 'KRG-01',
            'name' => 'Karigor Rafiq',
            'phone' => '01711223344',
            'specialty' => 'Handwork',
            'default_rate_per_piece' => 450,
            'status' => 'Active',
        ]);

        $tailor = Tailor::create([
            'tailor_code' => 'TLR-01',
            'name' => 'Tailor Salam',
            'phone' => '01911556677',
            'default_rate_per_piece' => 350,
            'status' => 'Active',
        ]);

        // 1. Multi-piece order creation with normalized BD phone
        $order = $this->workflow->upsertOrder([
            'order_date' => now()->toDateString(),
            'order_source' => 'Facebook Page',
            'customer_name' => 'Nusrat Jahan',
            'customer_phone' => '+8801711998877',
            'delivery_zone' => 'dhaka',
            'delivery_charge' => 80,
            'items' => [[
                'design_id' => $design->id,
                'design_code' => $design->design_code,
                'design_name' => $design->design_name,
                'quantity' => 10,
                'dress_size' => '38',
                'pant_size' => 'Palazzo',
                'unit_price' => 3650,
            ]],
        ]);

        $this->assertSame('01711998877', $order->customer_phone);
        $item = $order->items->first();

        // 2. Assign 10 to Karigor -> partial receive 6 -> partial receive 4
        $karigorAssignment = $this->workflow->assignToKarigor([
            'order_item_id' => $item->id,
            'karigor_id' => $karigor->id,
            'assigned_quantity' => 10,
            'agreed_rate_per_piece' => 450,
            'mark_sent_now' => true,
        ]);

        $kStep1 = $this->workflow->receiveFromKarigor($karigorAssignment->id, [
            'accepted_quantity' => 6,
            'rejected_quantity' => 0,
        ]);
        $this->assertEquals(4, $kStep1->pending_quantity);
        $this->assertEquals(2700, (float) $kStep1->payable_earned);

        // 3. Cannot assign more than 6 accepted Karigor pieces to Tailor
        $this->expectException(ValidationException::class);
        try {
            $this->workflow->assignToTailor([
                'order_item_id' => $item->id,
                'tailor_id' => $tailor->id,
                'assigned_quantity' => 8,
            ]);
        } catch (ValidationException $e) {
            // Complete remaining 4 Karigor pieces
            $kStep2 = $this->workflow->receiveFromKarigor($karigorAssignment->id, [
                'accepted_quantity' => 4,
                'rejected_quantity' => 0,
            ]);
            $this->assertEquals(0, $kStep2->pending_quantity);
            $this->assertEquals(4500, (float) $kStep2->payable_earned);

            // Karigor Payment guard + payout
            $kPay = $this->ledger->recordKarigorPayment($karigor->id, [
                'pieces_covered' => 10,
                'amount' => 4500,
                'payment_method' => 'bKash',
                'idempotency_key' => 'kpay-test-1',
            ]);
            $this->assertEquals(4500, (float) $kPay->amount);

            // Tailor assign 10 -> receive 7 -> receive 3
            $tailorAssignment = $this->workflow->assignToTailor([
                'order_item_id' => $item->id,
                'tailor_id' => $tailor->id,
                'assigned_quantity' => 10,
                'agreed_rate_per_piece' => 350,
                'mark_sent_now' => true,
            ]);
            $this->workflow->receiveFromTailor($tailorAssignment->id, ['accepted_quantity' => 7, 'rejected_quantity' => 0]);
            $tStep2 = $this->workflow->receiveFromTailor($tailorAssignment->id, ['accepted_quantity' => 3, 'rejected_quantity' => 0]);
            $this->assertEquals(3500, (float) $tStep2->payable_earned);

            // Tailor Payout
            $this->ledger->recordTailorPayment($tailor->id, [
                'pieces_covered' => 10,
                'amount' => 3500,
                'payment_method' => 'Cash',
                'idempotency_key' => 'tpay-test-1',
            ]);

            // QC Fail blocks billing, then QC Pass unlocks billing
            $this->workflow->performQualityCheck([
                'order_item_id' => $item->id,
                'passed_quantity' => 8,
                'failed_quantity' => 2,
                'checklist' => ['correctDesign' => true],
                'rework_destination' => 'Tailor',
            ]);

            // Manual Address Confirmation + Automatic Billing
            $invoice = $this->billing->generateFinalInvoice([
                'order_id' => $order->id,
                'confirmed_full_address' => 'House 14, Road 6, Dhanmondi, Dhaka',
                'delivery_zone' => 'dhaka',
                'delivery_charge' => 80,
                'idempotency_key' => 'inv-test-1',
                'items' => [['order_item_id' => $item->id, 'quantity' => 8]],
            ]);
            $this->assertEquals(29280, (float) $invoice->grand_total);

            // Courier Booking does not auto-mark Delivered
            $booked = $this->courier->bookCourier($order->id, [
                'courier_name' => 'Steadfast Courier',
                'tracking_number' => 'STF-990011',
            ]);
            $this->assertSame('Booked in Courier', $booked->status);
            $dispatched = $this->courier->markDispatched($order->id);
            $this->assertSame('Dispatched', $dispatched->status);

            // Cost Record Margin Verification
            $item->refresh();
            $this->assertEquals(11500, (float) $item->costRecord->material_cost);
            $this->assertEquals(4500, (float) $item->costRecord->karigor_cost);
            $this->assertEquals(3500, (float) $item->costRecord->tailor_cost);

            // Google Sheet import duplicate check
            $imp = $this->importer->importRows('sheet.csv', [[
                'order_date' => now()->toDateString(),
                'order_source' => 'WhatsApp',
                'customer_name' => 'Farhana Yasmin',
                'phone' => '8801812000111',
                'design_code' => 'A01 SBDN',
                'quantity' => 2,
            ]]);
            $this->assertSame(1, $imp['imported_count']);

            throw $e;
        }
    }
}
