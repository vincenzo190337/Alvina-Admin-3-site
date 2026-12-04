<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LandingAbExperiment;
use App\Models\LandingForm;
use App\Models\LandingPage;
use App\Models\LandingPageVersion;
use App\Models\LandingRedirect;
use App\Models\LandingTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LandingPagesController extends Controller
{
    public const VALID_CATEGORIES = [
        'General / Brand',
        'Dress',
        'Skincare',
        'Beauty Parlour',
        'Campaign',
        'Offers',
        'Product Collection',
        'Product Promotion',
        'Service Booking',
        'Lead Generation',
        'Seasonal / Festival',
        'Coming Soon',
    ];

    public const VALID_TEMPLATE_CATEGORIES = [
        'Dress',
        'Skincare',
        'Beauty Parlour',
        'Campaign',
        'Offers',
        'Product Collection',
    ];

    public function index(): JsonResponse
    {
        $pages = LandingPage::query()->with(['versions'])->latest('updated_at')->get();
        $redirects = LandingRedirect::query()->latest()->get();
        $templates = LandingTemplate::query()->orderByDesc('is_default')->latest()->get();

        return response()->json([
            'ok' => true,
            'landings' => $pages,
            'redirects' => $redirects,
            'templates' => $templates,
        ]);
    }

    public function save(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'page_category' => ['nullable', 'string', 'in:' . implode(',', self::VALID_CATEGORIES)],
            'website_section' => ['nullable', 'string', 'in:Dress,Skincare,Beauty Parlour,General'],
            'render_mode' => ['nullable', 'string', 'in:builder,imported_code'],
            'status' => ['nullable', 'string', 'in:Draft,Published,Scheduled,Archived'],
            'visibility' => ['nullable', 'string', 'in:public,unlisted,private'],
            'page_title' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'thumbnail' => ['nullable', 'string', 'max:500'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'og_image' => ['nullable', 'string', 'max:500'],
            'seo_schema_json' => ['nullable', 'string'],
            'lazy_load_images' => ['nullable', 'boolean'],
            'blocks' => ['nullable', 'array'],
            'whatsapp_cta' => ['nullable', 'array'],
            'campaign_link' => ['nullable', 'array'],
            'scheduled_at' => ['nullable', 'date'],
            'expiry_at' => ['nullable', 'date'],
            'version_note' => ['nullable', 'string', 'max:255'],
        ]);

        $slug = Str::slug($data['slug'] ?? $data['name']) ?: ('landing-' . time());
        $existing = !empty($data['id']) ? LandingPage::find($data['id']) : null;

        // Auto-create 301 redirect if slug changed
        if ($existing && $existing->slug !== $slug) {
            LandingRedirect::updateOrCreate(
                ['from_slug' => $existing->slug],
                [
                    'to_slug' => $slug,
                    'target_page_id' => $existing->id,
                    'status_code' => 301,
                    'is_active' => true,
                    'created_by' => optional($request->user())->name ?? 'Admin',
                ]
            );
        }

        // Auto-unpublish if expiry date is already in the past
        $status = $data['status'] ?? ($existing?->status ?? 'Draft');
        if (!empty($data['expiry_at']) && strtotime((string) $data['expiry_at']) < time() && $status === 'Published') {
            $status = 'Archived';
        }

        $actor = optional($request->user())->name ?? 'Admin';
        $nextVersion = $existing ? ($existing->version + 1) : 1;

        $payload = [
            'name' => $data['name'],
            'slug' => $slug,
            'page_category' => $data['page_category'] ?? ($existing?->page_category ?? 'General / Brand'),
            'website_section' => $data['website_section'] ?? ($existing?->website_section ?? 'General'),
            'render_mode' => $data['render_mode'] ?? ($existing?->render_mode ?? 'builder'),
            'status' => $status,
            'visibility' => $data['visibility'] ?? ($existing?->visibility ?? 'public'),
            'draft_preview_token' => $existing?->draft_preview_token ?: Str::random(32),
            'page_title' => $data['page_title'] ?? $existing?->page_title,
            'description' => $data['description'] ?? $existing?->description,
            'thumbnail' => $data['thumbnail'] ?? $existing?->thumbnail,
            'seo_title' => $data['seo_title'] ?? $existing?->seo_title,
            'seo_description' => $data['seo_description'] ?? $existing?->seo_description,
            'og_image' => $data['og_image'] ?? $existing?->og_image,
            'seo_schema_json' => $data['seo_schema_json'] ?? $existing?->seo_schema_json,
            'lazy_load_images' => $data['lazy_load_images'] ?? ($existing?->lazy_load_images ?? true),
            'blocks' => $data['blocks'] ?? ($existing?->blocks ?? []),
            'whatsapp_cta' => $data['whatsapp_cta'] ?? $existing?->whatsapp_cta,
            'campaign_link' => $data['campaign_link'] ?? $existing?->campaign_link,
            'scheduled_at' => $data['scheduled_at'] ?? $existing?->scheduled_at,
            'expiry_at' => $data['expiry_at'] ?? $existing?->expiry_at,
            'version' => $nextVersion,
            'updated_by' => $actor,
        ];

        if ($existing) {
            $existing->update($payload);
            $page = $existing->fresh();
        } else {
            $payload['created_by'] = $actor;
            $page = LandingPage::create($payload);
        }

        $this->recordVersionSnapshot($page, $actor, $data['version_note'] ?? 'Saved');

        return response()->json([
            'ok' => true,
            'landing' => $page->load('versions'),
        ]);
    }

    public function rollback(Request $request, int $id): JsonResponse
    {
        $page = LandingPage::findOrFail($id);
        $versionId = (int) $request->input('version_id');
        $snapshot = LandingPageVersion::where('landing_page_id', $page->id)
            ->where('id', $versionId)
            ->firstOrFail();

        $actor = optional($request->user())->name ?? 'Admin';
        $page->update([
            'blocks' => $snapshot->blocks ?? $page->blocks,
            'imported_code' => $snapshot->imported_code ?? $page->imported_code,
            'version' => $page->version + 1,
            'updated_by' => $actor,
        ]);

        $this->recordVersionSnapshot($page, $actor, "Rollback to v{$snapshot->version_number}");

        return response()->json([
            'ok' => true,
            'landing' => $page->fresh()->load('versions'),
        ]);
    }

    public function exportBackup(int $id): JsonResponse
    {
        $page = LandingPage::with('versions')->findOrFail($id);
        $redirects = LandingRedirect::where('target_page_id', $page->id)->get();

        return response()->json([
            'ok' => true,
            'backup' => [
                'format' => 'alvina-landing-v2',
                'exported_at' => now()->toIso8601String(),
                'landing' => $page->toArray(),
                'redirects' => $redirects->toArray(),
            ],
        ]);
    }

    public function restoreBackup(Request $request): JsonResponse
    {
        $backup = $request->input('backup');
        if (!is_array($backup) || empty($backup['landing']) || !is_array($backup['landing'])) {
            return response()->json(['ok' => false, 'error' => 'Invalid landing backup JSON.'], 422);
        }

        $raw = $backup['landing'];
        $baseSlug = Str::slug((string) ($raw['slug'] ?? $raw['name'] ?? 'restored-page')) ?: ('restored-' . time());
        $slug = LandingPage::where('slug', $baseSlug)->exists() ? ($baseSlug . '-restored-' . time()) : $baseSlug;
        $actor = optional($request->user())->name ?? 'Admin';

        $page = LandingPage::create([
            'name' => (string) ($raw['name'] ?? 'Restored Landing Page'),
            'slug' => $slug,
            'page_category' => in_array($raw['page_category'] ?? '', self::VALID_CATEGORIES, true)
                ? $raw['page_category']
                : 'General / Brand',
            'website_section' => in_array($raw['website_section'] ?? '', ['Dress', 'Skincare', 'Beauty Parlour', 'General'], true)
                ? $raw['website_section']
                : 'General',
            'render_mode' => ($raw['render_mode'] ?? '') === 'imported_code' ? 'imported_code' : 'builder',
            'status' => 'Draft',
            'visibility' => 'public',
            'draft_preview_token' => Str::random(32),
            'seo_title' => $raw['seo_title'] ?? null,
            'seo_description' => $raw['seo_description'] ?? null,
            'og_image' => $raw['og_image'] ?? null,
            'seo_schema_json' => $raw['seo_schema_json'] ?? null,
            'lazy_load_images' => $raw['lazy_load_images'] ?? true,
            'blocks' => $raw['blocks'] ?? [],
            'whatsapp_cta' => $raw['whatsapp_cta'] ?? null,
            'imported_code' => $raw['imported_code'] ?? null,
            'version' => 1,
            'created_by' => $actor,
            'updated_by' => $actor,
        ]);

        $this->recordVersionSnapshot($page, $actor, 'Restored from backup');

        return response()->json(['ok' => true, 'landing' => $page->load('versions')], 201);
    }

    public function importCode(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'page_category' => ['nullable', 'string', 'in:' . implode(',', self::VALID_CATEGORIES)],
            'website_section' => ['nullable', 'string', 'in:Dress,Skincare,Beauty Parlour,General'],
            'html' => ['required', 'string'],
            'css' => ['nullable', 'string'],
            'js' => ['nullable', 'string'],
            'target_page_id' => ['nullable', 'integer'],
        ]);

        $warnings = [];
        $html = $this->sanitizeImportedSegment((string) $data['html'], $warnings);
        $css = $this->sanitizeImportedSegment((string) ($data['css'] ?? ''), $warnings);
        $js = $this->sanitizeImportedJs((string) ($data['js'] ?? ''), $warnings);

        $actor = optional($request->user())->name ?? 'Admin';
        $importedCode = [
            'html' => $html,
            'css' => $css,
            'js' => $js,
            'security_warnings' => array_values(array_unique($warnings)),
            'updated_at' => now()->toIso8601String(),
            'updated_by' => $actor,
        ];

        $existing = !empty($data['target_page_id']) ? LandingPage::find($data['target_page_id']) : null;
        if ($existing) {
            $existing->update([
                'name' => $data['name'],
                'render_mode' => 'imported_code',
                'status' => 'Draft',
                'imported_code' => $importedCode,
                'version' => $existing->version + 1,
                'updated_by' => $actor,
            ]);
            $page = $existing->fresh();
        } else {
            $baseSlug = Str::slug($data['slug'] ?? $data['name']) ?: ('imported-' . time());
            $slug = LandingPage::where('slug', $baseSlug)->exists() ? ($baseSlug . '-' . time()) : $baseSlug;
            $page = LandingPage::create([
                'name' => $data['name'],
                'slug' => $slug,
                'page_category' => $data['page_category'] ?? 'Campaign',
                'website_section' => $data['website_section'] ?? 'General',
                'render_mode' => 'imported_code',
                'status' => 'Draft',
                'visibility' => 'public',
                'draft_preview_token' => Str::random(32),
                'imported_code' => $importedCode,
                'version' => 1,
                'created_by' => $actor,
                'updated_by' => $actor,
            ]);
        }

        $this->recordVersionSnapshot($page, $actor, 'Code Import');

        return response()->json([
            'ok' => true,
            'landing' => $page->load('versions'),
            'warnings' => $importedCode['security_warnings'],
        ]);
    }

    public function resolvePublic(Request $request, string $slug): JsonResponse
    {
        $current = strtolower(trim($slug));
        $redirectedFrom = null;
        $visited = [$current => true];

        for ($i = 0; $i < 5; $i++) {
            $rule = LandingRedirect::where('from_slug', $current)->where('is_active', true)->first();
            if (!$rule) {
                break;
            }
            $next = strtolower(trim($rule->to_slug));
            if (!$next || isset($visited[$next])) {
                break;
            }
            if ($redirectedFrom === null) {
                $redirectedFrom = $current;
            }
            $rule->increment('hits');
            $visited[$next] = true;
            $current = $next;
        }

        $page = LandingPage::whereRaw('LOWER(slug) = ?', [$current])->first();
        if (!$page) {
            return response()->json(['ok' => false, 'error' => 'Landing page not found.'], 404);
        }

        $previewToken = (string) $request->query('previewToken', '');
        $hasValidToken = $previewToken !== '' && $page->draft_preview_token && hash_equals($page->draft_preview_token, $previewToken);

        $isPublished = $page->status === 'Published'
            || ($page->status === 'Scheduled' && $page->scheduled_at && $page->scheduled_at->isPast());
        $isExpired = $page->expiry_at && $page->expiry_at->isPast();

        if ((!$isPublished || $isExpired || $page->visibility === 'private') && !$hasValidToken) {
            return response()->json(['ok' => false, 'error' => 'Landing page is not publicly available.'], 404);
        }

        $activeExp = LandingAbExperiment::where('landing_page_id', $page->id)
            ->where('status', 'Running')
            ->first();

        $forms = LandingForm::where('status', 'Active')->get();

        return response()->json([
            'ok' => true,
            'landing' => $page,
            'redirected_from' => $redirectedFrom,
            'redirect_to' => $redirectedFrom ? $current : null,
            'active_experiment' => $activeExp,
            'forms' => $forms,
        ]);
    }

    private function recordVersionSnapshot(LandingPage $page, string $actor, string $note): void
    {
        LandingPageVersion::create([
            'landing_page_id' => $page->id,
            'version_number' => $page->version,
            'status' => $page->status,
            'note' => $note,
            'blocks' => $page->blocks,
            'imported_code' => $page->imported_code,
            'saved_by' => $actor,
            'saved_at' => now(),
        ]);

        // Retain strictly last 5 versions per page
        $keepIds = LandingPageVersion::where('landing_page_id', $page->id)
            ->orderByDesc('version_number')
            ->orderByDesc('id')
            ->limit(5)
            ->pluck('id');

        LandingPageVersion::where('landing_page_id', $page->id)
            ->whereNotIn('id', $keepIds)
            ->delete();
    }

    private function sanitizeImportedSegment(string $input, array &$warnings): string
    {
        $patterns = [
            '/<iframe\b[^>]*>.*?<\/iframe>/is' => 'Removed unsafe iframe tag',
            '/<object\b[^>]*>.*?<\/object>/is' => 'Removed unsafe object tag',
            '/<embed\b[^>]*>/is' => 'Removed unsafe embed tag',
            '/<meta[^>]*http-equiv\s*=\s*["\']?refresh[^>]*>/is' => 'Removed meta refresh redirect',
        ];
        $clean = $input;
        foreach ($patterns as $rx => $msg) {
            $next = preg_replace($rx, '', $clean, -1, $count);
            if ($count > 0 && $next !== null) {
                $clean = $next;
                $warnings[] = $msg;
            }
        }
        return $clean;
    }

    private function sanitizeImportedJs(string $js, array &$warnings): string
    {
        $blocked = [
            '/\bdocument\.cookie\b/i' => 'Blocked document.cookie access',
            '/\blocalStorage\b/i' => 'Blocked localStorage access',
            '/\bsessionStorage\b/i' => 'Blocked sessionStorage access',
            '/\bwindow\.(parent|top)\b/i' => 'Blocked parent/top frame access',
            '/\beval\s*\(/i' => 'Blocked eval()',
            '/\bnew\s+Function\s*\(/i' => 'Blocked new Function()',
        ];
        $clean = $js;
        foreach ($blocked as $rx => $msg) {
            $next = preg_replace($rx, '/* blocked */', $clean, -1, $count);
            if ($count > 0 && $next !== null) {
                $clean = $next;
                $warnings[] = $msg;
            }
        }
        return $clean;
    }
}
