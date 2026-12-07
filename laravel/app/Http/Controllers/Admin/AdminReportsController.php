<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BeautyBooking;
use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\OperationTask;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\Product;
use App\Models\ShowroomSale;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminReportsController extends Controller
{
    public function overview(Request $request)
    {
        $division = (string) $request->query('division', 'All');
        $orders = Order::when($division !== 'All', fn ($q) => $q->where('division', $division));

        return view('admin.reports.overview', [
            'division' => $division,
            'kpis' => [
                'grossSales' => (float) (clone $orders)->where('status', '!=', 'Cancelled')->sum('total_amount'),
                'ordersCount' => (clone $orders)->count(),
                'deliveredOrders' => (clone $orders)->where('status', 'Delivered')->count(),
                'posSales' => (float) ShowroomSale::sum('total_amount'),
                'parlourRevenue' => (float) BeautyBooking::where('status', '!=', 'Cancelled')->sum('total_amount'),
                'expenses' => (float) Expense::sum('amount'),
            ],
        ]);
    }

    public function salesOrders(Request $request)
    {
        $query = Order::latest();
        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->filled('status') && $request->input('status') !== 'All') {
            $query->where('status', (string) $request->input('status'));
        }

        return view('admin.reports.sales-orders', [
            'orders' => $query->paginate(30)->withQueryString(),
            'statusBreakdown' => Order::selectRaw('status, count(*) as total, coalesce(sum(total_amount),0) as amount')
                ->groupBy('status')
                ->get(),
        ]);
    }

    public function finance(Request $request)
    {
        $subReport = (string) $request->query('sub', 'daily_cashbook');

        return $this->financeSubReport($request, $subReport);
    }

    public function financeSubReport(Request $request, string $subReport = 'daily_cashbook')
    {
        return view('admin.reports.finance', [
            'subReport' => $subReport,
            'income' => (float) FinancialTransaction::where('type', 'Income')->sum('net_amount'),
            'expense' => (float) FinancialTransaction::where('type', 'Expense')->sum('net_amount'),
            'refund' => (float) FinancialTransaction::where('type', 'Refund')->sum('net_amount'),
            'transactions' => FinancialTransaction::orderByDesc('transacted_at')->take(100)->get(),
            'settlements' => CodSettlement::latest()->take(50)->get(),
            'expenses' => Expense::latest()->take(50)->get(),
        ]);
    }

    public function productsInventory()
    {
        return view('admin.reports.products-inventory', [
            'products' => Product::orderBy('stock_qty')->paginate(30),
            'lowStockCount' => Product::whereColumn('stock_qty', '<=', 'low_stock_threshold')->count(),
            'outOfStockCount' => Product::where('stock_qty', '<=', 0)->count(),
        ]);
    }

    public function customersGrowth()
    {
        return view('admin.reports.customers-growth', [
            'topCustomers' => Customer::orderByDesc('total_spent')->take(25)->get(),
            'totalCustomers' => Customer::count(),
            'repeatCustomers' => Customer::where('total_orders', '>', 1)->count(),
            'blockedCustomers' => Customer::where('is_blacklisted', true)->count(),
        ]);
    }

    public function operations()
    {
        return view('admin.reports.operations', [
            'couriers' => Courier::all(),
            'exchangesCount' => OrderExchange::count(),
            'openTasks' => OperationTask::where('status', '!=', 'Completed')->count(),
            'completedTasks' => OperationTask::where('status', 'Completed')->count(),
        ]);
    }

    public function beautyParlour()
    {
        return view('admin.reports.beauty-parlour', [
            'bookings' => BeautyBooking::orderByDesc('booking_date')->paginate(30),
            'totalBookings' => BeautyBooking::count(),
            'completedBookings' => BeautyBooking::where('status', 'Completed')->count(),
            'totalRevenue' => (float) BeautyBooking::where('status', '!=', 'Cancelled')->sum('total_amount'),
        ]);
    }

    public function exportReport(string $reportType): StreamedResponse
    {
        return response()->streamDownload(function () use ($reportType): void {
            $out = fopen('php://output', 'w');
            if ($reportType === 'finance') {
                fputcsv($out, ['Date', 'Type', 'Division', 'Method', 'Gross', 'Net', 'Reference']);
                foreach (FinancialTransaction::orderByDesc('transacted_at')->take(1000)->get() as $tx) {
                    fputcsv($out, [$tx->transacted_at?->toDateTimeString(), $tx->type, $tx->division, $tx->payment_method, $tx->amount, $tx->net_amount, $tx->reference_no]);
                }
            } elseif ($reportType === 'products') {
                fputcsv($out, ['SKU', 'Name', 'Division', 'Category', 'Cost', 'Price', 'Stock']);
                foreach (Product::orderBy('name')->get() as $p) {
                    fputcsv($out, [$p->sku, $p->name, $p->division, $p->category, $p->cost_price, $p->selling_price, $p->stock_qty]);
                }
            } elseif ($reportType === 'parlour') {
                fputcsv($out, ['Booking Code', 'Customer', 'Phone', 'Service', 'Date', 'Total', 'Status']);
                foreach (BeautyBooking::orderByDesc('booking_date')->get() as $b) {
                    fputcsv($out, [$b->booking_code, $b->customer_name, $b->customer_phone, $b->service_name, $b->booking_date, $b->total_amount, $b->status]);
                }
            } else {
                fputcsv($out, ['Order No', 'Customer', 'Phone', 'Division', 'Total', 'Payment', 'Status']);
                foreach (Order::latest()->take(1000)->get() as $o) {
                    fputcsv($out, [$o->order_number, $o->customer_name, $o->customer_phone, $o->division, $o->total_amount, $o->payment_method, $o->status]);
                }
            }
            fclose($out);
        }, "alvina-report-{$reportType}.csv", ['Content-Type' => 'text/csv']);
    }

    public function printReport(string $reportType)
    {
        return view('admin.reports.print', [
            'reportType' => $reportType,
            'orders' => Order::latest()->take(50)->get(),
            'transactions' => FinancialTransaction::orderByDesc('transacted_at')->take(50)->get(),
        ]);
    }
}
