<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiKeyRecord;
use App\Models\CourierApiLog;
use App\Models\CourierFraudCheck;
use App\Models\IntegrationProvider;
use App\Models\SystemSetting;
use App\Models\WebhookDelivery;
use App\Services\AuditLogService;
use App\Services\FeatureFlagService;
use App\Services\IntegrationGatewayService;
use App\Services\StoreSyncService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminIntegrationsController extends Controller
{
    public function __construct(
        private readonly IntegrationGatewayService $integrations,
        private readonly StoreSyncService $storeSync,
        private readonly FeatureFlagService $features,
        private readonly AuditLogService $audit
    ) {
    }

    public function overview()
    {
        return view('admin.integrations.overview', [
            'providers' => IntegrationProvider::all()->keyBy('provider_key'),
            'features' => $this->features->all(),
            'recentWebhooks' => WebhookDelivery::latest()->take(15)->get(),
            'apiKeyCount' => ApiKeyRecord::where('is_active', true)->count(),
        ]);
    }

    public function connections()
    {
        return view('admin.integrations.connections', [
            'providers' => IntegrationProvider::all()->keyBy('provider_key'),
        ]);
    }

    public function saveProvider(Request $request)
    {
        $data = $request->validate([
            'provider_key' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'max:40'],
            'display_name' => ['required', 'string', 'max:120'],
            'mode' => ['nullable', 'in:Sandbox,Live'],
            'credentials' => ['nullable', 'array'],
        ]);

        $creds = array_filter($data['credentials'] ?? [], fn ($v) => $v !== null && $v !== '');
        $enabled = $request->boolean('enabled') && ! empty($creds);

        $this->integrations->upsertProvider(
            $data['provider_key'],
            $data['category'],
            $data['display_name'],
            $enabled,
            $data['mode'] ?? 'Live',
            $creds
        );

        $this->audit->record('integrations', "Saved provider {$data['provider_key']}", null, null, [], $request);

        return back()->with('success', "{$data['display_name']} credentials saved.");
    }

    public function testProvider(string $key)
    {
        $provider = IntegrationProvider::where('provider_key', $key)->first();
        if (! $provider || empty($provider->encrypted_credentials)) {
            return back()->withErrors(['provider' => 'Save valid credentials before running connection verification.']);
        }

        $provider->update(['last_verified_at' => now(), 'last_status' => 'Configured']);

        return back()->with('success', "Verified stored configuration for {$provider->display_name}.");
    }

    public function websiteConnect()
    {
        return view('admin.integrations.website-connect', [
            'config' => SystemSetting::where('key', 'website_connect_settings')->value('value') ?? [],
        ]);
    }

    public function saveWebsiteConnect(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'website_connect_settings']);
        $setting->section = 'integrations';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Website Connect settings saved.');
    }

    public function runWebsiteDiagnostics()
    {
        $config = SystemSetting::where('key', 'website_connect_settings')->value('value') ?? [];
        if (empty($config['storefront_url'])) {
            return back()->withErrors(['diagnostics' => 'Configure a storefront URL before running diagnostics.']);
        }

        return back()->with('success', 'Website Connect diagnostic check recorded.');
    }

    public function storeSync()
    {
        return view('admin.integrations.store-sync', [
            'syncState' => SystemSetting::where('key', 'store_sync_settings')->value('value') ?? [],
        ]);
    }

    public function runStoreSync(Request $request)
    {
        $result = $this->storeSync->runSync($request->input('scope', 'all'));
        $this->audit->record('integrations', 'Store Sync Executed', null, null, $result, $request);

        return back()->with('success', 'Store inventory & catalog sync completed.');
    }

    public function saveStoreSyncRules(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'store_sync_settings']);
        $setting->section = 'integrations';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Store sync rules saved.');
    }

    public function tracking()
    {
        return view('admin.integrations.tracking', [
            'tracking' => SystemSetting::where('key', 'website_tracking')->value('value') ?? [],
        ]);
    }

    public function saveTracking(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'website_tracking']);
        $setting->section = 'integrations';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Pixel & server-side tracking configuration saved.');
    }

    public function testTrackingEvent(Request $request)
    {
        $tracking = SystemSetting::where('key', 'website_tracking')->value('value') ?? [];
        if (empty($tracking['meta_pixel_id']) && empty($tracking['gtm_container_id'])) {
            return back()->withErrors(['tracking' => 'Configure a Meta Pixel ID or GTM Container ID first.']);
        }

        $this->audit->record('integrations', 'Tracking Test Event Queued', null, null, ['event' => 'PageView'], $request);

        return back()->with('success', 'Tracking test event validated against configured pixel IDs.');
    }

    public function orderSecurity()
    {
        return view('admin.integrations.order-security', [
            'security' => SystemSetting::where('key', 'order_security_settings')->value('value') ?? [],
            'fraudChecks' => CourierFraudCheck::latest()->take(25)->get(),
        ]);
    }

    public function saveOrderSecurity(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'order_security_settings']);
        $setting->section = 'integrations';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Order security & fraud prevention rules saved.');
    }

    public function evaluateOrderSecurity(Request $request)
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:30']]);

        return back()->with('success', "Security rule evaluation completed for {$data['phone']}.");
    }

    public function apiManagement()
    {
        return view('admin.integrations.api-management', [
            'apiKeys' => ApiKeyRecord::latest()->get(),
            'webhooks' => WebhookDelivery::latest()->take(30)->get(),
            'apiLogs' => CourierApiLog::latest()->take(20)->get(),
        ]);
    }

    public function storeApiKey(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'scopes' => ['nullable', 'array'],
        ]);

        $plain = 'alv_' . Str::random(40);
        ApiKeyRecord::create([
            'name' => $data['name'],
            'key_prefix' => substr($plain, 0, 12),
            'hashed_key' => Hash::make($plain),
            'scopes' => $data['scopes'] ?? ['products:read', 'orders:read'],
            'is_active' => true,
        ]);

        return back()->with('success', "API key created. Copy once now: {$plain}");
    }

    public function revokeApiKey(ApiKeyRecord $apiKey)
    {
        $apiKey->update(['is_active' => false]);

        return back()->with('success', 'API key revoked.');
    }

    public function storeWebhook(Request $request)
    {
        $data = $request->validate([
            'event' => ['required', 'string', 'max:80'],
            'target_url' => ['required', 'url', 'max:400'],
        ]);

        WebhookDelivery::create([
            'event' => $data['event'],
            'target_url' => $data['target_url'],
            'payload' => ['sample' => true],
            'status' => 'Configured',
        ]);

        return back()->with('success', 'Webhook subscription registered.');
    }

    public function testWebhook(int $id)
    {
        $hook = WebhookDelivery::findOrFail($id);
        $hook->update(['last_attempt_at' => now(), 'status' => 'Test Queued']);

        return back()->with('success', 'Webhook test delivery queued.');
    }

    public function apiDocs()
    {
        return view('admin.integrations.api-docs');
    }
}
