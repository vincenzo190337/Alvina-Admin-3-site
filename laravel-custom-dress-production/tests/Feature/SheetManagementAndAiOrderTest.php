<?php

namespace Tests\Feature;

use App\Models\AiOrder\AiOrderSession;
use App\Models\SheetManagement\SmPermission;
use App\Models\SheetManagement\SmSpreadsheet;
use App\Models\User;
use App\Policies\SheetManagementPolicy;
use App\Services\AiOrder\AiOrderExtractionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SheetManagementAndAiOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_sheet_permission_revocation_blocks_staff_immediately(): void
    {
        $staff = User::factory()->create(['role' => 'Staff']);
        $sheet = SmSpreadsheet::create([
            'google_spreadsheet_id' => 'test-sheet-1',
            'title' => 'Order Book Master',
        ]);

        $perm = SmPermission::create([
            'spreadsheet_id' => $sheet->id,
            'staff_user_id' => $staff->id,
            'actions' => ['view', 'edit'],
            'active' => true,
        ]);

        $policy = new SheetManagementPolicy();
        $this->assertTrue($policy->allowsSpreadsheetAction($staff, $sheet, 'edit'));

        // Immediately revoke
        $perm->update(['active' => false, 'revoked_at' => now()]);
        $this->assertFalse($policy->allowsSpreadsheetAction($staff, $sheet, 'edit'));
        $this->assertFalse($policy->allowsSpreadsheetAction($staff, $sheet, 'view'));
    }

    public function test_ai_order_invoice_prevents_duplicate_billing(): void
    {
        $session = AiOrderSession::create([
            'idempotency_key' => 'test-key-1',
            'raw_input_text' => 'Nusrat 01712345678 80 ALT 2pcs',
            'extraction_json' => ['customerName' => 'Nusrat'],
            'billing_json' => ['subtotal' => 7000, 'discountAmount' => 0, 'deliveryCharge' => 80, 'grandTotal' => 7080, 'advancePaid' => 500, 'dueAmount' => 6580],
            'status' => 'Order Confirmed',
        ]);

        $svc = new AiOrderExtractionService();
        $first = $svc->generateBill($session, 'Admin');
        $invoiceId = $first->created_invoice_id;
        $this->assertNotNull($invoiceId);

        $second = $svc->generateBill($first->fresh(), 'Admin');
        $this->assertSame($invoiceId, $second->created_invoice_id);
        $this->assertDatabaseHas('ai_order_audit_logs', [
            'session_id' => $session->id,
            'action' => 'DUPLICATE_BLOCKED',
        ]);
    }
}
