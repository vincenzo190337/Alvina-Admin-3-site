<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlockList;
use App\Models\Coupon;
use App\Models\CourierFraudCheck;
use App\Models\Customer;
use App\Models\CustomerFeedback;
use App\Models\CustomerNote;
use App\Models\CustomerReview;
use App\Models\CustomerSegment;
use App\Models\CustomerTag;
use App\Models\LoyaltyLedger;
use App\Models\Order;
use App\Models\ReferralRecord;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminCustomerController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index(Request $request)
    {
        $query = Customer::latest();
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($q) => $q->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%"));
        }

        return view('admin.customers.index', [
            'customers' => $query->paginate(25)->withQueryString(),
            'blockList' => BlockList::latest()->take(40)->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'phone' => ['required', 'string', 'max:30', 'unique:customers,phone'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:400'],
            'district' => ['nullable', 'string', 'max:80'],
            'area' => ['nullable', 'string', 'max:80'],
        ]);

        $customer = Customer::create(array_merge($data, [
            'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
            'referral_code' => strtoupper(Str::random(8)),
        ]));

        $this->audit->record('customers', 'Customer Added', Customer::class, $customer->id, [], $request);

        return back()->with('success', "Customer {$customer->name} added.");
    }

    public function show(Customer $customer)
    {
        return view('admin.customers.show', [
            'customer' => $customer->load(['orders.items', 'notes', 'feedback', 'loyaltyLedger']),
        ]);
    }

    public function update(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:400'],
            'district' => ['nullable', 'string', 'max:80'],
            'area' => ['nullable', 'string', 'max:80'],
            'tags' => ['nullable', 'array'],
        ]);

        $customer->update($data);

        return back()->with('success', 'Customer profile updated.');
    }

    public function orderHistory(Customer $customer)
    {
        return view('admin.customers.orders', [
            'customer' => $customer,
            'orders' => Order::with('items')->where('customer_id', $customer->id)->latest()->paginate(25),
        ]);
    }

    public function segments()
    {
        return view('admin.customers.segments', [
            'segments' => CustomerSegment::latest()->get(),
            'totalCustomers' => Customer::count(),
            'vipCustomers' => Customer::where('total_spent', '>=', 10000)->count(),
            'repeatCustomers' => Customer::where('total_orders', '>', 1)->count(),
        ]);
    }

    public function storeSegment(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:300'],
            'min_spent' => ['nullable', 'numeric', 'min:0'],
        ]);

        CustomerSegment::create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']) . '-' . strtolower(Str::random(4)),
            'description' => $data['description'] ?? null,
            'rules' => ['min_spent' => (float) ($data['min_spent'] ?? 0)],
            'is_active' => true,
        ]);

        return back()->with('success', 'Customer segment created.');
    }

    public function destroySegment(CustomerSegment $segment)
    {
        $segment->delete();

        return back()->with('success', 'Segment removed.');
    }

    public function tags()
    {
        return view('admin.customers.tags', [
            'tags' => CustomerTag::orderBy('name')->get(),
        ]);
    }

    public function storeTag(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60', 'unique:customer_tags,name'],
            'color' => ['nullable', 'string', 'max:20'],
        ]);

        CustomerTag::create([
            'name' => $data['name'],
            'color' => $data['color'] ?? '#A085AB',
        ]);

        return back()->with('success', 'Customer tag created.');
    }

    public function destroyTag(CustomerTag $tag)
    {
        $tag->delete();

        return back()->with('success', 'Tag deleted.');
    }

    public function notesFeedback()
    {
        return view('admin.customers.notes-feedback', [
            'notes' => CustomerNote::with('customer')->latest()->paginate(25),
            'feedbackList' => CustomerFeedback::with(['customer', 'order'])->latest()->take(30)->get(),
            'customers' => Customer::orderBy('name')->take(100)->get(),
        ]);
    }

    public function storeNote(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'note' => ['required', 'string', 'max:1000'],
            'is_pinned' => ['nullable', 'boolean'],
        ]);

        CustomerNote::create([
            'customer_id' => $data['customer_id'],
            'author_name' => $request->user()?->name ?? 'Admin',
            'note' => $data['note'],
            'is_pinned' => $request->boolean('is_pinned'),
        ]);

        return back()->with('success', 'Customer note saved.');
    }

    public function reviews()
    {
        return view('admin.customers.reviews', [
            'reviews' => CustomerReview::with(['product', 'customer'])->latest()->paginate(25),
        ]);
    }

    public function discountsReferences()
    {
        return view('admin.customers.discounts-references', [
            'coupons' => Coupon::latest()->paginate(20),
            'referrals' => ReferralRecord::with(['referrer', 'referred'])->latest()->take(30)->get(),
        ]);
    }

    public function blocklist()
    {
        return view('admin.customers.blocklist', [
            'blockList' => BlockList::latest()->paginate(30),
        ]);
    }

    public function destroyBlockRule(BlockList $rule)
    {
        $rule->delete();

        return back()->with('success', 'Blocklist rule deleted.');
    }

    public function fraudHistory()
    {
        return view('admin.customers.fraud-check', [
            'fraudChecks' => CourierFraudCheck::latest()->paginate(30),
        ]);
    }

    public function import(Request $request)
    {
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:2048']]);
        $rows = array_map('str_getcsv', file($request->file('file')->getRealPath()));
        array_shift($rows);
        $count = 0;

        foreach ($rows as $row) {
            if (count($row) < 2) {
                continue;
            }
            $name = trim((string) $row[0]);
            $phone = trim((string) $row[1]);
            if ($name === '' || $phone === '') {
                continue;
            }
            Customer::updateOrCreate(
                ['phone' => $phone],
                [
                    'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                    'name' => $name,
                    'email' => $row[2] ?? null,
                    'address' => $row[3] ?? null,
                    'referral_code' => strtoupper(Str::random(8)),
                ]
            );
            $count++;
        }

        return back()->with('success', "Imported {$count} customer(s).");
    }

    public function export(): StreamedResponse
    {
        $customers = Customer::latest()->get();

        return response()->streamDownload(function () use ($customers): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Code', 'Name', 'Phone', 'Email', 'Orders', 'Total Spent', 'Loyalty Points', 'Blacklisted']);
            foreach ($customers as $c) {
                fputcsv($out, [$c->customer_code, $c->name, $c->phone, $c->email, $c->total_orders, $c->total_spent, $c->loyalty_points, $c->is_blacklisted ? 'Yes' : 'No']);
            }
            fclose($out);
        }, 'alvina-customers.csv', ['Content-Type' => 'text/csv']);
    }

    public function toggleBlock(Request $request, Customer $customer)
    {
        $blocked = ! $customer->is_blacklisted;
        $customer->update([
            'is_blacklisted' => $blocked,
            'risk_level' => $blocked ? 'Critical' : 'Low',
        ]);

        if ($blocked) {
            BlockList::updateOrCreate(
                ['type' => 'phone', 'value' => $customer->phone],
                ['reason' => (string) $request->input('reason', 'Blacklisted from Admin CRM'), 'blocked_by' => $request->user()?->name, 'is_active' => true]
            );
        } else {
            BlockList::where('type', 'phone')->where('value', $customer->phone)->update(['is_active' => false]);
        }

        $this->audit->record('customers', $blocked ? 'Customer Blocked' : 'Customer Unblocked', Customer::class, $customer->id, [], $request);

        return back()->with('success', 'Customer block status updated.');
    }

    public function storeBlockRule(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:phone,email,ip'],
            'value' => ['required', 'string', 'max:180'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        BlockList::create([
            'type' => $data['type'],
            'value' => trim($data['value']),
            'reason' => $data['reason'] ?? null,
            'blocked_by' => $request->user()?->name ?? 'Admin',
            'is_active' => true,
        ]);

        return back()->with('success', 'Blocklist rule added.');
    }

    public function loyalty()
    {
        return view('admin.customers.loyalty', [
            'ledgers' => LoyaltyLedger::with('customer')->latest()->paginate(30),
            'customers' => Customer::orderBy('name')->take(100)->get(),
            'referrals' => ReferralRecord::with(['referrer', 'referred'])->latest()->paginate(20),
        ]);
    }

    public function adjustLoyalty(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'points_delta' => ['required', 'integer', 'not_in:0'],
            'description' => ['nullable', 'string', 'max:240'],
        ]);

        DB::transaction(function () use ($data, $request): void {
            $customer = Customer::lockForUpdate()->findOrFail((int) $data['customer_id']);
            $balance = max(0, (int) $customer->loyalty_points + (int) $data['points_delta']);
            $customer->update(['loyalty_points' => $balance]);

            LoyaltyLedger::create([
                'customer_id' => $customer->id,
                'points_delta' => (int) $data['points_delta'],
                'balance_after' => $balance,
                'type' => $data['points_delta'] > 0 ? 'Adjust+' : 'Adjust-',
                'description' => $data['description'] ?? 'CRM point adjustment',
                'created_by' => $request->user()?->name ?? 'Admin',
            ]);
        });

        return back()->with('success', 'Loyalty points updated.');
    }

    public function referrals()
    {
        return view('admin.customers.referrals', [
            'referrals' => ReferralRecord::with(['referrer', 'referred'])->latest()->paginate(30),
        ]);
    }

    public function payoutReferral(Request $request)
    {
        $data = $request->validate([
            'referral_id' => ['required', 'integer', 'exists:referral_records,id'],
        ]);

        ReferralRecord::where('id', (int) $data['referral_id'])->update([
            'status' => 'Paid',
            'paid_at' => now(),
        ]);

        return back()->with('success', 'Referral reward marked paid.');
    }
}
