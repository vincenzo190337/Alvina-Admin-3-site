<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LandingAbExperiment;
use App\Models\LandingAnalyticsEvent;
use App\Models\LandingPage;
use App\Models\LandingPageVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LandingAbTestingController extends Controller
{
    public const TESTABLE_ELEMENTS = [
        'Headline',
        'Hero Image',
        'Banner',
        'CTA Button',
        'Colors',
        'Product Arrangement',
        'Offers',
        'Forms',
        'Page Layout',
    ];

    public function index(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'experiments' => LandingAbExperiment::query()->latest('updated_at')->get(),
            'events' => LandingAnalyticsEvent::query()->latest()->limit(500)->get(),
        ]);
    }

    public function save(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:180'],
            'landing_page_id' => ['required', 'integer', 'exists:landing_pages,id'],
            'testable_element' => ['required', 'string', 'in:' . implode(',', self::TESTABLE_ELEMENTS)],
            'version_a_label' => ['nullable', 'string', 'max:120'],
            'version_b_label' => ['nullable', 'string', 'max:120'],
            'version_a_summary' => ['nullable', 'string'],
            'version_b_summary' => ['nullable', 'string'],
            'variant_b_blocks' => ['nullable', 'array'],
            'traffic_split_percent' => ['integer', 'min:10', 'max:90'],
            'start_date' => ['required', 'string', 'max:40'],
            'end_date' => ['nullable', 'string', 'max:40'],
            'target_audience' => ['required', 'string', 'max:40'],
            'conversion_goal' => ['required', 'string', 'max:40'],
            'status' => ['nullable', 'string', 'in:Draft,Running,Paused,Completed'],
        ]);

        $page = LandingPage::findOrFail($data['landing_page_id']);
        $id = $data['id'] ?? ('exp-' . Str::random(10));
        $existing = LandingAbExperiment::find($id);

        $exp = LandingAbExperiment::updateOrCreate(
            ['id' => $id],
            [
                'name' => $data['name'],
                'landing_page_id' => $page->id,
                'landing_page_name' => $page->name,
                'landing_page_slug' => $page->slug,
                'website_section' => $page->website_section,
                'testable_element' => $data['testable_element'],
                'version_a_label' => $data['version_a_label'] ?? 'Version A (Original)',
                'version_b_label' => $data['version_b_label'] ?? 'Version B (Variant)',
                'version_a_summary' => $data['version_a_summary'] ?? null,
                'version_b_summary' => $data['version_b_summary'] ?? null,
                'variant_b_blocks' => $data['variant_b_blocks'] ?? ($existing?->variant_b_blocks ?? $page->blocks),
                'traffic_split_percent' => $data['traffic_split_percent'],
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'] ?? null,
                'target_audience' => $data['target_audience'],
                'conversion_goal' => $data['conversion_goal'],
                'status' => $data['status'] ?? ($existing?->status ?? 'Draft'),
                'metrics' => $existing?->metrics ?? [
                    'A' => ['visitors' => 0, 'clicks' => 0, 'formSubmissions' => 0, 'orders' => 0, 'bookings' => 0],
                    'B' => ['visitors' => 0, 'clicks' => 0, 'formSubmissions' => 0, 'orders' => 0, 'bookings' => 0],
                ],
                'created_by' => $existing?->created_by ?? (optional($request->user())->name ?? 'Admin'),
            ]
        );

        return response()->json(['ok' => true, 'experiment' => $exp]);
    }

    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $exp = LandingAbExperiment::findOrFail($id);
        $data = $request->validate([
            'status' => ['required', 'string', 'in:Draft,Running,Paused,Completed'],
        ]);

        $exp->update(['status' => $data['status']]);

        return response()->json(['ok' => true, 'experiment' => $exp->fresh()]);
    }

    public function selectWinner(Request $request, string $id): JsonResponse
    {
        $exp = LandingAbExperiment::findOrFail($id);
        $data = $request->validate([
            'winner' => ['required', 'string', 'in:A,B'],
            'apply_to_page' => ['boolean'],
        ]);

        $apply = $data['apply_to_page'] ?? true;
        $page = null;

        if ($apply && $data['winner'] === 'B' && is_array($exp->variant_b_blocks) && count($exp->variant_b_blocks) > 0) {
            $page = LandingPage::find($exp->landing_page_id);
            if ($page) {
                $actor = optional($request->user())->name ?? 'Admin';
                $page->update([
                    'blocks' => $exp->variant_b_blocks,
                    'version' => $page->version + 1,
                    'updated_by' => $actor,
                ]);
                LandingPageVersion::create([
                    'landing_page_id' => $page->id,
                    'version_number' => $page->version,
                    'status' => $page->status,
                    'note' => "Applied A/B Winner (Version B) from {$exp->name}",
                    'blocks' => $page->blocks,
                    'imported_code' => $page->imported_code,
                    'saved_by' => $actor,
                    'saved_at' => now(),
                ]);

                $keepIds = LandingPageVersion::where('landing_page_id', $page->id)
                    ->orderByDesc('version_number')
                    ->orderByDesc('id')
                    ->limit(5)
                    ->pluck('id');
                LandingPageVersion::where('landing_page_id', $page->id)
                    ->whereNotIn('id', $keepIds)
                    ->delete();
            }
        }

        $exp->update([
            'winner' => $data['winner'],
            'winner_applied' => $apply,
            'status' => 'Completed',
        ]);

        return response()->json([
            'ok' => true,
            'experiment' => $exp->fresh(),
            'landing' => $page?->fresh(),
        ]);
    }

    public function trackEvent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'landing_page_id' => ['nullable', 'integer'],
            'slug' => ['nullable', 'string', 'max:180'],
            'event_type' => ['required', 'string', 'max:40'],
            'variant' => ['nullable', 'string', 'in:A,B'],
            'traffic_source' => ['nullable', 'string', 'max:40'],
            'device' => ['nullable', 'string', 'max:20'],
            'utm_source' => ['nullable', 'string', 'max:120'],
            'utm_campaign' => ['nullable', 'string', 'max:120'],
            'visitor_id' => ['nullable', 'string', 'max:80'],
            'session_id' => ['nullable', 'string', 'max:80'],
            'product_id' => ['nullable', 'integer'],
            'order_id' => ['nullable', 'integer'],
            'revenue' => ['nullable', 'numeric', 'min:0'],
        ]);

        $variant = $data['variant'] ?? 'A';
        $event = LandingAnalyticsEvent::create([
            'landing_page_id' => $data['landing_page_id'] ?? null,
            'slug' => $data['slug'] ?? null,
            'event_type' => $data['event_type'],
            'variant' => $variant,
            'traffic_source' => $data['traffic_source'] ?? 'Direct',
            'device' => $data['device'] ?? 'desktop',
            'utm_source' => $data['utm_source'] ?? null,
            'utm_campaign' => $data['utm_campaign'] ?? null,
            'visitor_id' => $data['visitor_id'] ?? null,
            'session_id' => $data['session_id'] ?? null,
            'product_id' => $data['product_id'] ?? null,
            'order_id' => $data['order_id'] ?? null,
            'revenue' => $data['revenue'] ?? 0,
        ]);

        if (!empty($data['landing_page_id'])) {
            $exp = LandingAbExperiment::where('landing_page_id', (int) $data['landing_page_id'])
                ->where('status', 'Running')
                ->first();
            if ($exp) {
                $metrics = $exp->metrics ?? [
                    'A' => ['visitors' => 0, 'clicks' => 0, 'formSubmissions' => 0, 'orders' => 0, 'bookings' => 0],
                    'B' => ['visitors' => 0, 'clicks' => 0, 'formSubmissions' => 0, 'orders' => 0, 'bookings' => 0],
                ];
                $evType = $data['event_type'];
                if ($evType === 'view' || $evType === 'page_view') {
                    $metrics[$variant]['visitors'] = (int) ($metrics[$variant]['visitors'] ?? 0) + 1;
                } elseif (in_array($evType, ['cta_click', 'product_click', 'add_to_cart', 'checkout_start'], true)) {
                    $metrics[$variant]['clicks'] = (int) ($metrics[$variant]['clicks'] ?? 0) + 1;
                } elseif ($evType === 'purchase') {
                    $metrics[$variant]['orders'] = (int) ($metrics[$variant]['orders'] ?? 0) + 1;
                } elseif ($evType === 'booking_completed') {
                    $metrics[$variant]['bookings'] = (int) ($metrics[$variant]['bookings'] ?? 0) + 1;
                }
                $exp->update(['metrics' => $metrics]);
            }
        }

        return response()->json(['ok' => true, 'event' => $event], 201);
    }
}
