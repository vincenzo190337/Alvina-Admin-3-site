<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LandingAbExperiment;
use App\Models\LandingAnalyticsEvent;
use App\Models\LandingForm;
use App\Models\LandingLead;
use App\Models\LandingPage;
use App\Models\LandingPageVersion;
use App\Models\LandingRedirect;
use App\Models\LandingTemplate;
use App\Models\MediaRecord;
use App\Models\Product;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminLandingController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index()
    {
        return view('admin.landings.index', [
            'pages' => LandingPage::latest()->paginate(20),
            'templates' => LandingTemplate::latest()->get(),
            'redirects' => LandingRedirect::latest()->get(),
            'forms' => LandingForm::latest()->get(),
            'leads' => LandingLead::latest()->take(30)->get(),
            'experiments' => LandingAbExperiment::latest()->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
            'media' => MediaRecord::latest()->take(60)->get(),
        ]);
    }

    public function overview()
    {
        return view('admin.landings.overview', [
            'totalPages' => LandingPage::count(),
            'publishedPages' => LandingPage::where('status', 'Published')->count(),
            'totalLeads' => LandingLead::count(),
            'runningExperiments' => LandingAbExperiment::where('status', 'Running')->count(),
            'recentPages' => LandingPage::latest()->take(10)->get(),
        ]);
    }

    public function create()
    {
        return view('admin.landings.create', [
            'templates' => LandingTemplate::latest()->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function builder(LandingPage $page)
    {
        return view('admin.landings.builder', [
            'page' => $page->load('versions'),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
            'media' => MediaRecord::latest()->take(60)->get(),
        ]);
    }

    public function publish(LandingPage $page)
    {
        $page->update([
            'status' => 'Published',
            'published_at' => now(),
        ]);

        return back()->with('success', "Landing page '{$page->name}' published live.");
    }

    public function rollback(LandingPage $page, LandingPageVersion $version)
    {
        if ($version->landing_page_id !== $page->id) {
            abort(404);
        }

        $snapshot = is_array($version->snapshot) ? $version->snapshot : [];
        $page->update([
            'name' => $snapshot['name'] ?? $page->name,
            'page_title' => $snapshot['page_title'] ?? $page->page_title,
            'description' => $snapshot['description'] ?? $page->description,
            'blocks' => $snapshot['blocks'] ?? $page->blocks,
        ]);

        return back()->with('success', "Rolled back to version #{$version->version_number}.");
    }

    public function destroy(LandingPage $page)
    {
        $page->delete();

        return back()->with('success', 'Landing page deleted.');
    }

    public function templates()
    {
        return view('admin.landings.templates', [
            'templates' => LandingTemplate::latest()->paginate(24),
        ]);
    }

    public function storeTemplate(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'category' => ['required', 'string', 'max:80'],
            'thumbnail' => ['nullable', 'string', 'max:500'],
            'blocks_json' => ['nullable', 'string'],
        ]);

        LandingTemplate::create([
            'name' => $data['name'],
            'category' => $data['category'],
            'thumbnail' => $data['thumbnail'] ?? null,
            'blocks' => ! empty($data['blocks_json']) ? (json_decode($data['blocks_json'], true) ?: []) : [],
        ]);

        return back()->with('success', 'Landing template saved.');
    }

    public function destroyTemplate(LandingTemplate $template)
    {
        $template->delete();

        return back()->with('success', 'Template deleted.');
    }

    public function codeImporter()
    {
        return view('admin.landings.code-importer');
    }

    public function importCode(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'raw_html' => ['required', 'string', 'max:200000'],
            'custom_css' => ['nullable', 'string', 'max:50000'],
        ]);

        $sanitizedHtml = $this->sanitizeImportedHtml($data['raw_html']);
        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']) . '-' . strtolower(Str::random(4));

        $page = LandingPage::create([
            'name' => $data['name'],
            'slug' => $slug,
            'page_category' => 'Custom HTML',
            'website_section' => 'Custom',
            'status' => 'Draft',
            'draft_preview_token' => Str::random(24),
            'page_title' => $data['name'],
            'blocks' => [
                [
                    'id' => 'imported-' . Str::random(6),
                    'type' => 'sandbox_html',
                    'html' => $sanitizedHtml,
                    'css' => strip_tags((string) ($data['custom_css'] ?? '')),
                ],
            ],
            'updated_by' => $request->user()?->name ?? 'Admin',
        ]);

        return redirect()->route('admin.landings.builder', $page)->with('success', 'HTML imported safely into sandboxed landing page.');
    }

    private function sanitizeImportedHtml(string $html): string
    {
        $clean = preg_replace('/<\s*(script|iframe|object|embed|applet|meta|link|base)[^>]*>.*?<\s*\/\s*\1\s*>/is', '', $html) ?? '';
        $clean = preg_replace('/<\s*(script|iframe|object|embed|applet|meta|link|base)[^>]*\/?>/is', '', $clean) ?? '';
        $clean = preg_replace('/\son[a-z]+\s*=\s*(["\']).*?\1/is', '', $clean) ?? '';
        $clean = preg_replace('/\son[a-z]+\s*=\s*[^\s>]+/is', '', $clean) ?? '';
        $clean = preg_replace('/(href|src|action)\s*=\s*(["\'])\s*(javascript|vbscript|data:text\/html):.*?\2/is', '$1="#"', $clean) ?? '';

        return $clean;
    }

    public function formsLeads()
    {
        return view('admin.landings.forms-leads', [
            'forms' => LandingForm::latest()->get(),
            'leads' => LandingLead::with('landingPage')->latest()->paginate(30),
        ]);
    }

    public function storeForm(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'fields_json' => ['nullable', 'string'],
        ]);

        LandingForm::create([
            'name' => $data['name'],
            'fields' => ! empty($data['fields_json']) ? (json_decode($data['fields_json'], true) ?: []) : [],
            'is_active' => true,
        ]);

        return back()->with('success', 'Landing form saved.');
    }

    public function abTesting()
    {
        return view('admin.landings.ab-testing', [
            'experiments' => LandingAbExperiment::with(['pageA', 'pageB'])->latest()->get(),
            'pages' => LandingPage::orderBy('name')->get(),
        ]);
    }

    public function storeAbExperiment(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'page_a_id' => ['required', 'integer', 'exists:landing_pages,id'],
            'page_b_id' => ['required', 'integer', 'exists:landing_pages,id', 'different:page_a_id'],
            'traffic_split_a_pct' => ['required', 'integer', 'min:10', 'max:90'],
        ]);

        LandingAbExperiment::create(array_merge($data, ['status' => 'Running']));

        return back()->with('success', 'A/B experiment started.');
    }

    public function selectAbWinner(Request $request, LandingAbExperiment $experiment)
    {
        $data = $request->validate(['winner_variant' => ['required', 'in:A,B']]);
        $experiment->update([
            'winner_variant' => $data['winner_variant'],
            'status' => 'Completed',
        ]);

        return back()->with('success', "Variant {$data['winner_variant']} selected as winner.");
    }

    public function analytics()
    {
        return view('admin.landings.analytics', [
            'events' => LandingAnalyticsEvent::with('landingPage')->latest()->paginate(35),
            'pages' => LandingPage::orderBy('name')->get(),
        ]);
    }

    public function redirects()
    {
        return view('admin.landings.redirects', [
            'redirects' => LandingRedirect::latest()->paginate(30),
        ]);
    }

    public function destroyRedirect(LandingRedirect $redirect)
    {
        $redirect->delete();

        return back()->with('success', 'Redirect rule deleted.');
    }

    public function exportJson(LandingPage $page): StreamedResponse
    {
        $payload = json_encode($page->toArray(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

        return response()->streamDownload(function () use ($payload): void {
            echo $payload;
        }, "landing-{$page->slug}.json", ['Content-Type' => 'application/json']);
    }

    public function restoreJson(Request $request)
    {
        $request->validate(['file' => ['required', 'file', 'mimes:json,txt', 'max:2048']]);
        $decoded = json_decode(file_get_contents($request->file('file')->getRealPath()) ?: '', true);

        if (! is_array($decoded) || empty($decoded['name'])) {
            return back()->withErrors(['file' => 'Invalid landing page JSON backup file.']);
        }

        $page = LandingPage::create([
            'name' => (string) $decoded['name'] . ' (Restored)',
            'slug' => Str::slug((string) ($decoded['slug'] ?? $decoded['name'])) . '-' . strtolower(Str::random(4)),
            'page_category' => (string) ($decoded['page_category'] ?? 'Dress'),
            'website_section' => (string) ($decoded['website_section'] ?? 'Dress Collection'),
            'status' => 'Draft',
            'draft_preview_token' => Str::random(24),
            'page_title' => (string) ($decoded['page_title'] ?? $decoded['name']),
            'description' => $decoded['description'] ?? null,
            'blocks' => is_array($decoded['blocks'] ?? null) ? $decoded['blocks'] : [],
            'updated_by' => $request->user()?->name ?? 'Admin',
        ]);

        return redirect()->route('admin.landings.builder', $page)->with('success', 'Landing page restored from JSON backup.');
    }

    public function storePage(Request $request)
    {
        $data = $request->validate([
            'id' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'page_category' => ['nullable', 'string', 'max:80'],
            'website_section' => ['nullable', 'string', 'max:80'],
            'status' => ['nullable', 'string', 'in:Draft,Published,Scheduled'],
            'page_title' => ['nullable', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'thumbnail' => ['nullable', 'string', 'max:500'],
            'blocks_json' => ['nullable', 'string'],
        ]);

        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);
        $blocks = ! empty($data['blocks_json']) ? json_decode($data['blocks_json'], true) : [];

        $page = LandingPage::updateOrCreate(
            ['id' => $data['id'] ?? 0],
            [
                'name' => $data['name'],
                'slug' => $slug,
                'page_category' => $data['page_category'] ?? 'Dress',
                'website_section' => $data['website_section'] ?? 'Dress Collection',
                'status' => $data['status'] ?? 'Draft',
                'draft_preview_token' => Str::random(24),
                'page_title' => $data['page_title'] ?? $data['name'],
                'description' => $data['description'] ?? null,
                'thumbnail' => $data['thumbnail'] ?? null,
                'blocks' => is_array($blocks) ? $blocks : [],
                'updated_by' => $request->user()?->name ?? 'Admin',
            ]
        );

        $nextVersion = ((int) $page->versions()->max('version_number')) + 1;
        LandingPageVersion::create([
            'landing_page_id' => $page->id,
            'version_number' => $nextVersion,
            'snapshot' => $page->toArray(),
            'saved_by' => $request->user()?->name ?? 'Admin',
        ]);

        $this->audit->record('landings', 'Landing Page Saved', LandingPage::class, $page->id, ['slug' => $page->slug], $request);

        return back()->with('success', "Landing page '{$page->name}' saved.");
    }

    public function storeRedirect(Request $request)
    {
        $data = $request->validate([
            'from_slug' => ['required', 'string', 'max:180'],
            'to_slug' => ['required', 'string', 'max:180'],
            'status_code' => ['required', 'in:301,302'],
        ]);

        LandingRedirect::updateOrCreate(
            ['from_slug' => trim($data['from_slug'], '/')],
            ['to_slug' => trim($data['to_slug'], '/'), 'status_code' => (int) $data['status_code'], 'is_active' => true]
        );

        return back()->with('success', 'Redirect rule saved.');
    }

    public function updateLeadStatus(Request $request, LandingLead $lead)
    {
        $data = $request->validate(['status' => ['required', 'string', 'max:40']]);
        $lead->update(['status' => $data['status']]);

        return back()->with('success', 'Lead status updated.');
    }
}
