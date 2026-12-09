<?php

namespace App\Http\Controllers\CustomDress;

use App\Http\Controllers\Controller;
use App\Models\CustomDress\CustomDressCostRecord;
use App\Models\CustomDress\CustomDressInvoice;
use App\Models\CustomDress\CustomDressOrder;
use App\Models\CustomDress\Karigor;
use App\Models\CustomDress\Tailor;

class ReportsController extends Controller
{
    public function index()
    {
        $this->authorize('cdp.reports.view');

        return response()->json([
            'orders_summary' => [
                'total_orders' => CustomDressOrder::where('status', '!=', 'Cancelled')->count(),
                'total_pieces' => (int) CustomDressOrder::where('status', '!=', 'Cancelled')->sum('total_quantity'),
                'invoiced_total' => (float) CustomDressInvoice::sum('grand_total'),
            ],
            'karigor_summary' => Karigor::with(['assignments', 'payments'])->get(),
            'tailor_summary' => Tailor::with(['assignments', 'payments'])->get(),
            'cost_margin_summary' => [
                'selling_revenue' => (float) CustomDressCostRecord::sum('selling_revenue'),
                'karigor_cost' => (float) CustomDressCostRecord::sum('karigor_cost'),
                'tailor_cost' => (float) CustomDressCostRecord::sum('tailor_cost'),
                'material_cost' => (float) CustomDressCostRecord::sum('material_cost'),
                'total_direct_cost' => (float) CustomDressCostRecord::sum('total_direct_cost'),
                'gross_margin' => (float) CustomDressCostRecord::sum('gross_margin'),
            ],
        ]);
    }
}
