<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCouponRequest;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerSegment;
use App\Models\LandingForm;
use App\Models\MarketingCampaign;
use App\Models\NewsletterSubscriber;
use App\Models\NotificationRecord;
use App\Models\Product;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminMarketingController extends Controller
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly AuditLogService $audit
    ) {
    }

    public function index()
    {
        return view('admin.marketing.index', [
            'coupons' => Coupon::latest()->paginate(25),
            'campaigns' => MarketingCampaign::latest()->take(20)->get(),
            'dispatches' => NotificationRecord::where('category', 'campaign')->latest()->take(20)->get(),
        ]);
    }

    public function dashboard()
    {
        return view('admin.marketing.dashboard', [
            'activeCoupons' => Coupon::where('status', 'Active')->count(),
            'campaignsCount' => MarketingCampaign::count(),
            'subscribersCount' => NewsletterSubscriber::where('status', 'Subscribed')->count(),
            'recentCampaigns' => MarketingCampaign::latest()->take(10)->get(),
        ]);
    }

    public function campaigns()
    {
        return view('admin.marketing.campaigns', [
            'campaigns' => MarketingCampaign::latest()->paginate(25),
        ]);
    }

    public function storeCampaign(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'channel' => ['required', 'in:SMS,WhatsApp,Email,Meta Ads,TikTok Ads,Flash Sale'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'utm_campaign' => ['nullable', 'string', 'max:100'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'scheduled_at' => ['nullable', 'date'],
        ]);

        MarketingCampaign::create(array_merge($data, [
            'code' => 'CMP-' . strtoupper(Str::random(6)),
            'status' => 'Active',
        ]));

        return back()->with('success', 'Marketing campaign saved.');
    }

    public function toggleCampaign(MarketingCampaign $campaign)
    {
        $campaign->update(['status' => $campaign->status === 'Active' ? 'Paused' : 'Active']);

        return back()->with('success', 'Campaign status updated.');
    }

    public function coupons()
    {
        return view('admin.marketing.coupons', [
            'coupons' => Coupon::latest()->paginate(25),
        ]);
    }

    public function destroyCoupon(Coupon $coupon)
    {
        $coupon->delete();

        return back()->with('success', 'Coupon deleted.');
    }

    public function flashSales()
    {
        return view('admin.marketing.flash-sales', [
            'flashSales' => MarketingCampaign::where('channel', 'Flash Sale')->latest()->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function storeFlashSale(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'scheduled_at' => ['nullable', 'date'],
        ]);

        MarketingCampaign::create([
            'code' => 'FLS-' . strtoupper(Str::random(6)),
            'name' => $data['name'],
            'channel' => 'Flash Sale',
            'division' => $data['division'],
            'scheduled_at' => $data['scheduled_at'] ?? now(),
            'status' => 'Active',
        ]);

        return back()->with('success', 'Flash sale campaign saved.');
    }

    public function giftCards()
    {
        return view('admin.marketing.gift-cards', [
            'giftCoupons' => Coupon::where('code', 'like', 'GIFT%')->latest()->paginate(25),
        ]);
    }

    public function automations()
    {
        return view('admin.marketing.automations', [
            'rules' => SystemSetting::where('key', 'marketing_automations')->value('value') ?? [
                'abandoned_cart_sms' => false,
                'birthday_coupon' => false,
                'winback_30_days' => false,
            ],
        ]);
    }

    public function saveAutomations(Request $request)
    {
        SystemSetting::updateOrCreate(
            ['key' => 'marketing_automations'],
            ['section' => 'marketing', 'value' => $request->except(['_token']), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return back()->with('success', 'Marketing automation rules saved.');
    }

    public function audiences()
    {
        return view('admin.marketing.audiences', [
            'segments' => CustomerSegment::latest()->get(),
            'totalCustomers' => Customer::count(),
            'subscribers' => NewsletterSubscriber::where('status', 'Subscribed')->count(),
        ]);
    }

    public function newsletter()
    {
        return view('admin.marketing.newsletter', [
            'subscribers' => NewsletterSubscriber::latest()->paginate(30),
            'forms' => LandingForm::latest()->get(),
        ]);
    }

    public function adsChannels()
    {
        return view('admin.marketing.ads-channels', [
            'campaigns' => MarketingCampaign::whereIn('channel', ['Meta Ads', 'TikTok Ads'])->latest()->get(),
        ]);
    }

    public function calendar()
    {
        return view('admin.marketing.calendar', [
            'campaigns' => MarketingCampaign::orderBy('scheduled_at')->get(),
        ]);
    }

    public function reports()
    {
        return view('admin.marketing.reports', [
            'campaigns' => MarketingCampaign::latest()->get(),
            'coupons' => Coupon::orderByDesc('used_count')->take(25)->get(),
        ]);
    }

    public function storeCoupon(StoreCouponRequest $request)
    {
        $data = $request->validated();
        $data['code'] = strtoupper(trim($data['code']));

        $coupon = Coupon::create($data);
        $this->audit->record('marketing', 'Coupon Created', Coupon::class, $coupon->id, ['code' => $coupon->code], $request);

        return back()->with('success', "Coupon {$coupon->code} created.");
    }

    public function toggleCoupon(Coupon $coupon)
    {
        $coupon->update(['status' => $coupon->status === 'Active' ? 'Inactive' : 'Active']);

        return back()->with('success', 'Coupon status toggled.');
    }

    public function sendCampaign(Request $request)
    {
        $data = $request->validate([
            'channel' => ['required', 'in:sms,whatsapp,email'],
            'target' => ['required', 'string', 'max:180'],
            'title' => ['nullable', 'string', 'max:160'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        if ($data['channel'] === 'sms') {
            $this->notifications->dispatchSms($data['target'], $data['message'], 'campaign');
        } elseif ($data['channel'] === 'whatsapp') {
            $this->notifications->dispatchWhatsApp($data['target'], $data['message'], 'campaign');
        } else {
            $this->notifications->dispatchEmail($data['target'], $data['title'] ?? 'ALVINA Update', $data['message'], 'campaign');
        }

        return back()->with('success', 'Campaign message dispatched.');
    }
}
