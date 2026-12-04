<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\LandingAbExperiment;
use App\Models\LandingForm;
use App\Models\LandingLead;
use App\Models\LandingLeadSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LandingFormsLeadsController extends Controller
{
    public const VALID_FORM_TYPES = [
        'Contact Form',
        'Newsletter Form',
        'Customer Registration',
        'Product Inquiry',
        'Preorder Form',
        'Beauty Appointment Form',
        'Campaign Form',
        'Custom Form',
    ];

    public const VALID_LEAD_STATUSES = [
        'New',
        'Contacted',
        'Qualified',
        'Converted',
        'Rejected',
    ];

    private const DISPOSABLE_DOMAINS = [
        'mailinator.com',
        'tempmail.com',
        '10minutemail.com',
        'guerrillamail.com',
        'yopmail.com',
    ];

    public function index(): JsonResponse
    {
        $settings = LandingLeadSetting::first() ?? LandingLeadSetting::create([
            'assignment_mode' => 'manual',
            'section_assignees' => ['Dress' => null, 'Skincare' => null, 'Beauty Parlour' => null, 'General' => null],
            'notify_on_new_lead' => true,
            'notify_channels' => ['inApp' => true, 'email' => false, 'whatsapp' => false],
            'duplicate_detection' => ['enabled' => true, 'primaryKey' => 'phone_then_email', 'mergeBehavior' => 'link_existing_crm'],
            'retention_days' => 365,
            'consent_required_by_default' => true,
            'consent_default_text' => 'I agree to be contacted regarding my inquiry.',
            'auto_add_to_crm' => true,
            'spam_protection_enabled' => true,
            'honeypot_enabled' => true,
            'default_success_message' => 'Thank you! We received your submission.',
        ]);

        return response()->json([
            'ok' => true,
            'forms' => LandingForm::query()->latest('updated_at')->get(),
            'leads' => LandingLead::query()->latest('created_at')->get(),
            'settings' => $settings,
        ]);
    }

    public function saveForm(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:160'],
            'form_type' => ['required', 'string', 'in:' . implode(',', self::VALID_FORM_TYPES)],
            'website_section' => ['required', 'string', 'in:Dress,Skincare,Beauty Parlour,General'],
            'linked_landing_page_ids' => ['nullable', 'array'],
            'fields' => ['required', 'array', 'min:1'],
            'consent_enabled' => ['boolean'],
            'consent_text' => ['nullable', 'string', 'max:300'],
            'consent_required' => ['boolean'],
            'success_message' => ['nullable', 'string', 'max:300'],
            'redirect_url' => ['nullable', 'string', 'max:400'],
            'spam_protection' => ['nullable', 'array'],
            'status' => ['nullable', 'string', 'in:Active,Draft,Inactive'],
        ]);

        $id = $data['id'] ?? ('form-' . Str::random(10));
        $form = LandingForm::updateOrCreate(
            ['id' => $id],
            [
                'name' => $data['name'],
                'form_type' => $data['form_type'],
                'website_section' => $data['website_section'],
                'linked_landing_page_ids' => $data['linked_landing_page_ids'] ?? [],
                'fields' => $data['fields'],
                'consent_enabled' => $data['consent_enabled'] ?? true,
                'consent_text' => $data['consent_text'] ?? 'I agree to be contacted regarding this inquiry.',
                'consent_required' => $data['consent_required'] ?? true,
                'success_message' => $data['success_message'] ?? 'Thank you! We received your request.',
                'redirect_url' => $data['redirect_url'] ?? null,
                'spam_protection' => $data['spam_protection'] ?? [
                    'honeypotEnabled' => true,
                    'rateLimitSeconds' => 30,
                    'blockDisposableEmails' => true,
                ],
                'status' => $data['status'] ?? 'Active',
                'created_by' => optional($request->user())->name ?? 'Admin',
            ]
        );

        return response()->json(['ok' => true, 'form' => $form]);
    }

    public function deleteForm(string $id): JsonResponse
    {
        LandingForm::where('id', $id)->delete();
        return response()->json(['ok' => true]);
    }

    public function updateLead(Request $request, string $id): JsonResponse
    {
        $lead = LandingLead::findOrFail($id);
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:' . implode(',', self::VALID_LEAD_STATUSES)],
            'assigned_staff_id' => ['nullable', 'integer'],
            'assigned_staff_name' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string'],
        ]);

        $lead->update($data);

        return response()->json(['ok' => true, 'lead' => $lead->fresh()]);
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $settings = LandingLeadSetting::first() ?? new LandingLeadSetting();
        $settings->fill($request->only([
            'assignment_mode',
            'default_staff_id',
            'section_assignees',
            'notify_on_new_lead',
            'notify_channels',
            'duplicate_detection',
            'retention_days',
            'consent_required_by_default',
            'consent_default_text',
            'auto_add_to_crm',
            'spam_protection_enabled',
            'honeypot_enabled',
            'default_success_message',
            'default_redirect_url',
        ]));
        $settings->save();

        return response()->json(['ok' => true, 'settings' => $settings]);
    }

    public function submitPublic(Request $request): JsonResponse
    {
        if (trim((string) $request->input('_hp', '')) !== '') {
            return response()->json(['ok' => false, 'error' => 'Spam check failed.'], 422);
        }

        $form = $request->filled('form_id') ? LandingForm::find((string) $request->input('form_id')) : null;
        $settings = LandingLeadSetting::first();
        $payload = is_array($request->input('payload')) ? $request->input('payload') : [];

        $name = trim((string) ($request->input('name') ?: ($payload['name'] ?? '')));
        $phoneRaw = trim((string) ($request->input('phone') ?: ($payload['phone'] ?? '')));
        $email = strtolower(trim((string) ($request->input('email') ?: ($payload['email'] ?? ''))));

        if ($email !== '' && ($form?->spam_protection['blockDisposableEmails'] ?? true)) {
            $domain = substr(strrchr($email, '@') ?: '', 1);
            if (in_array($domain, self::DISPOSABLE_DOMAINS, true)) {
                return response()->json(['ok' => false, 'error' => 'Disposable email addresses are not accepted.'], 422);
            }
        }

        if ($form && $form->consent_enabled && $form->consent_required && !$request->boolean('consent_accepted')) {
            return response()->json(['ok' => false, 'error' => 'Consent acceptance is required.'], 422);
        }

        if ($name === '' || ($phoneRaw === '' && $email === '')) {
            return response()->json(['ok' => false, 'error' => 'Name and phone or email are required.'], 422);
        }

        // CRM Duplicate Prevention: Phone-First, then Email
        $normalizedPhone = preg_replace('/\D+/', '', $phoneRaw);
        $matchedCustomer = null;
        $matchedBy = 'created_new';

        if ($normalizedPhone !== '') {
            $matchedCustomer = Customer::where('phone', $phoneRaw)
                ->orWhere('phone', $normalizedPhone)
                ->first();
            if ($matchedCustomer) {
                $matchedBy = 'phone';
            }
        }

        if (!$matchedCustomer && $email !== '') {
            $matchedCustomer = Customer::whereRaw('LOWER(email) = ?', [$email])->first();
            if ($matchedCustomer) {
                $matchedBy = 'email';
            }
        }

        if (!$matchedCustomer && ($settings?->auto_add_to_crm ?? true) && $normalizedPhone !== '') {
            $matchedCustomer = Customer::create([
                'customer_code' => 'CRM-' . strtoupper(Str::random(6)),
                'name' => $name,
                'phone' => $phoneRaw ?: $normalizedPhone,
                'email' => $email ?: null,
                'segment' => 'Lead',
            ]);
        }

        $lead = LandingLead::create([
            'id' => 'lead-' . Str::random(10),
            'form_id' => $form?->id,
            'form_name' => $form?->name ?? (string) $request->input('form_name', 'Lead Form'),
            'landing_page_id' => $request->input('landing_page_id'),
            'source_page_title' => (string) $request->input('source_page_title', ''),
            'source_slug' => (string) $request->input('source_slug', ''),
            'website_section' => (string) $request->input('website_section', $form?->website_section ?? 'General'),
            'name' => $name,
            'phone' => $phoneRaw,
            'email' => $email ?: null,
            'status' => 'New',
            'matched_crm_customer_id' => $matchedCustomer?->id,
            'matched_by' => $matchedBy,
            'payload' => $payload,
            'consent_accepted' => $request->boolean('consent_accepted', true),
            'utm_source' => $request->input('utm_source'),
            'utm_medium' => $request->input('utm_medium'),
            'utm_campaign' => $request->input('utm_campaign'),
        ]);

        if ($form) {
            $form->increment('submissions_count');
        }

        // Increment running A/B experiment form submissions
        if ($request->filled('landing_page_id')) {
            $variant = $request->input('variant') === 'B' ? 'B' : 'A';
            $exp = LandingAbExperiment::where('landing_page_id', (int) $request->input('landing_page_id'))
                ->where('status', 'Running')
                ->first();
            if ($exp) {
                $metrics = $exp->metrics ?? ['A' => [], 'B' => []];
                $metrics[$variant]['formSubmissions'] = (int) ($metrics[$variant]['formSubmissions'] ?? 0) + 1;
                $exp->update(['metrics' => $metrics]);
            }
        }

        return response()->json([
            'ok' => true,
            'lead' => $lead,
            'duplicate_detected' => $matchedBy !== 'created_new',
            'crm_customer_id' => $matchedCustomer?->id,
            'success_message' => $form?->success_message ?? ($settings?->default_success_message ?? 'Thank you!'),
            'redirect_url' => $form?->redirect_url ?? $settings?->default_redirect_url,
        ], 201);
    }
}
