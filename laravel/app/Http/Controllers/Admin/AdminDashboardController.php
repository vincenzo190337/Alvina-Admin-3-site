<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityAuditLog;
use App\Models\BeautyBooking;
use App\Models\Customer;
use App\Models\NotificationRecord;
use App\Models\OperationTask;
use App\Models\Order;
use App\Models\Product;
use App\Services\FeatureFlagService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminDashboardController extends Controller
{
    public function __construct(private readonly FeatureFlagService $features)
    {
    }

    public function index(Request $request)
    {
        $dressOrders = Order::where('division', 'Dress')->count();
        $skincareOrders = Order::where('division', 'Skincare')->count();
        $parlourBookings = BeautyBooking::count();

        $totalRevenue = (float) Order::where('status', '!=', 'Cancelled')->sum('total_amount');
        $pendingOrders = Order::where('status', 'Pending')->count();
        $lowStockProducts = Product::whereColumn('stock_qty', '<=', 'low_stock_threshold')->take(8)->get();

        return view('admin.dashboard', [
            'features' => $this->features->all(),
            'kpis' => [
                'totalRevenue' => $totalRevenue,
                'pendingOrders' => $pendingOrders,
                'dressOrders' => $dressOrders,
                'skincareOrders' => $skincareOrders,
                'parlourBookings' => $parlourBookings,
                'totalCustomers' => Customer::count(),
                'unreadNotifications' => NotificationRecord::where('status', '!=', 'Read')->count(),
            ],
            'recentOrders' => Order::with('items')->latest()->take(10)->get(),
            'recentBookings' => BeautyBooking::latest()->take(6)->get(),
            'lowStockProducts' => $lowStockProducts,
        ]);
    }

    public function analytics()
    {
        return view('admin.dashboard.analytics', [
            'dressRevenue' => (float) Order::where('division', 'Dress')->where('status', '!=', 'Cancelled')->sum('total_amount'),
            'skincareRevenue' => (float) Order::where('division', 'Skincare')->where('status', '!=', 'Cancelled')->sum('total_amount'),
            'parlourRevenue' => (float) BeautyBooking::where('status', '!=', 'Cancelled')->sum('total_amount'),
            'statusBreakdown' => Order::selectRaw('status, count(*) as count')->groupBy('status')->get(),
        ]);
    }

    public function salesSummary()
    {
        return view('admin.dashboard.sales-summary', [
            'orders' => Order::latest()->take(50)->get(),
            'totalRevenue' => (float) Order::where('status', '!=', 'Cancelled')->sum('total_amount'),
        ]);
    }

    public function divisionPulse()
    {
        return view('admin.dashboard.division-pulse', [
            'dressOrders' => Order::where('division', 'Dress')->count(),
            'skincareOrders' => Order::where('division', 'Skincare')->count(),
            'parlourBookings' => BeautyBooking::count(),
        ]);
    }

    public function liveActivity()
    {
        return view('admin.dashboard.live-activity', [
            'logs' => ActivityAuditLog::orderByDesc('occurred_at')->take(50)->get(),
        ]);
    }

    public function alerts()
    {
        return view('admin.dashboard.alerts', [
            'notifications' => NotificationRecord::latest()->take(40)->get(),
        ]);
    }

    public function lowStock()
    {
        return view('admin.dashboard.low-stock', [
            'products' => Product::whereColumn('stock_qty', '<=', 'low_stock_threshold')->orderBy('stock_qty')->get(),
        ]);
    }

    public function pendingQueues()
    {
        return view('admin.dashboard.pending-queues', [
            'pendingOrders' => Order::where('status', 'Pending')->latest()->take(25)->get(),
            'pendingBookings' => BeautyBooking::where('status', 'Pending')->latest()->take(20)->get(),
            'openTasks' => OperationTask::where('status', '!=', 'Completed')->latest()->take(20)->get(),
        ]);
    }

    public function exportSummary(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Metric', 'Value']);
            fputcsv($out, ['Dress Orders', Order::where('division', 'Dress')->count()]);
            fputcsv($out, ['Skincare Orders', Order::where('division', 'Skincare')->count()]);
            fputcsv($out, ['Parlour Bookings', BeautyBooking::count()]);
            fputcsv($out, ['Total Customers', Customer::count()]);
            fputcsv($out, ['Gross Order Revenue (BDT)', Order::where('status', '!=', 'Cancelled')->sum('total_amount')]);
            fclose($out);
        }, 'alvina-executive-summary.csv', ['Content-Type' => 'text/csv']);
    }

    public function storeQuickNote(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'division' => ['nullable', 'in:All,Dress,Skincare,Beauty Parlour'],
        ]);

        OperationTask::create([
            'title' => $data['title'],
            'division' => $data['division'] ?? 'All',
            'priority' => 'Normal',
            'status' => 'Pending',
        ]);

        return back()->with('success', 'Executive note added to action queue.');
    }

    public function refreshKpis()
    {
        return redirect()->route('admin.dashboard')->with('success', 'Executive KPIs refreshed.');
    }
}
