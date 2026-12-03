import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  FileCode2,
  KeyRound,
  Play,
  ShieldCheck,
  Terminal,
  Webhook,
  Wrench,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import { IntegrationPageHeader, StatusBadge } from './IntegrationUiShared';

interface ApiDocsViewProps {
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type LangTab = 'curl' | 'javascript' | 'php' | 'laravel';

export const ApiDocsView: React.FC<ApiDocsViewProps> = ({ onNotify }) => {
  const baseUrl = useMemo(
    () => (typeof window !== 'undefined' ? window.location.origin : 'https://erp.alvina.com.bd'),
    []
  );
  const [langTab, setLangTab] = useState<LangTab>('curl');
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResults, setDiagResults] = useState<any[] | null>(null);

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onNotify?.('success', `${label} copied.`);
  };

  const snippets: Record<LangTab, string> = {
    curl: `curl -X GET "${baseUrl}/api/v1/products?section=Skincare&page=1&limit=20" \\
  -H "Authorization: Bearer alv_live_YOUR_TOKEN" \\
  -H "Accept: application/json"`,
    javascript: `const res = await fetch("${baseUrl}/api/v1/orders", {
  method: "POST",
  headers: {
    "Authorization": "Bearer alv_live_YOUR_TOKEN",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    customer: "Afsana Rahman",
    phone: "01711000000",
    address: "Banani, Dhaka",
    businessCategory: "Dress",
    paymentMethod: "COD",
    items: [{ productId: 101, name: "Silk Anarkali", quantity: 1, price: 3200 }]
  })
});
const data = await res.json();`,
    php: `<?php
$payload = json_encode(["orderNumber" => "ORD-1001", "status" => "Delivered"]);
$secret  = getenv("ALVINA_WEBHOOK_SECRET");
$sigHeader = $_SERVER["HTTP_X_ALVINA_SIGNATURE"] ?? "";
$expected  = "sha256=" . hash_hmac("sha256", file_get_contents("php://input"), $secret);
if (!hash_equals($expected, $sigHeader)) {
    http_response_code(401);
    exit("Invalid ALVINA webhook signature");
}`,
    laravel: `use Illuminate\\Support\\Facades\\Http;

$response = Http::withToken(config('services.alvina.token'))
    ->timeout(5)
    ->get('${baseUrl}/api/v1/inventory', [
        'section' => 'Dress',
    ]);

return $response->json();`,
  };

  const runLiveDiagnostics = async () => {
    setDiagRunning(true);
    const res = await integrationsApi.runWebsiteDiagnostics();
    setDiagRunning(false);
    if (res.ok && res.data?.diagnostics) {
      setDiagResults(res.data.diagnostics);
      onNotify?.('info', 'Live API & Integration diagnostics finished.');
    } else {
      onNotify?.('error', res.error || 'Diagnostics failed.');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="API Docs"
        subtitle="Complete developer documentation for ALVINA Unified REST API (v1), Authentication, Dress/Skincare/Beauty Parlour endpoints, HMAC-SHA256 Webhooks & live Diagnostics."
        badges={
          <>
            <StatusBadge status="Active" size="sm" />
            <StatusBadge status="v1 REST API" size="sm" />
          </>
        }
        actions={
          <button
            type="button"
            disabled={diagRunning}
            onClick={runLiveDiagnostics}
            className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> {diagRunning ? 'Running Diagnostics...' : 'Run Interactive API Check'}
          </button>
        }
      />

      {diagResults && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {diagResults.map((d) => (
            <div key={d.testName} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-start justify-between gap-2 text-xs">
              <div>
                <div className="font-bold">{d.testName}</div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">{d.result}</div>
              </div>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      )}

      {/* Overview & Base URL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold flex items-center gap-2"><BookOpen className="w-4 h-4 text-[#831843]" /> Base URL &amp; Versioning</div>
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="font-mono text-xs">{baseUrl}/api/v1</span>
            <button type="button" onClick={() => copyText(`${baseUrl}/api/v1`, 'Base URL')} className="text-[#831843] text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)]">
            ALVINA uses <strong>v1</strong> (Active) for all storefront, mobile app, and external ERP clients. All responses are UTF-8 JSON with rate-limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`).
          </p>
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold flex items-center gap-2"><KeyRound className="w-4 h-4 text-[#831843]" /> Authentication Guide</div>
          <div className="text-xs space-y-1.5 text-[var(--admin-text-muted)]">
            <div>1. Issue a scoped token under <strong>API Management -&gt; API Tokens</strong>.</div>
            <div>2. Send <code className="font-mono text-[#831843]">Authorization: Bearer &lt;token&gt;</code> or <code className="font-mono text-[#831843]">x-api-key: &lt;token&gt;</code> on every request.</div>
            <div>3. Private product margins (<code className="font-mono">buyingPrice</code>), secrets, and OTP codes are never exposed by public endpoints.</div>
          </div>
        </div>
      </div>

      {/* Endpoints Reference */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
        <div className="text-sm font-bold flex items-center gap-2"><Terminal className="w-4 h-4 text-[#831843]" /> Endpoint Reference</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Method</th>
                <th className="py-2 pr-3">Endpoint</th>
                <th className="py-2 pr-3">Required Scope</th>
                <th className="py-2 pr-3">Query / Body Params</th>
                <th className="py-2">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {[
                ['GET', '/api/v1/health', 'Public', '—', 'Gateway operational status & active version'],
                ['GET', '/api/v1/products', 'products:read', 'section=Dress|Skincare, page, limit', 'Website-visible Dress & Skincare catalog (strips private cost)'],
                ['GET', '/api/v1/inventory', 'inventory:read', 'section', 'Live atomic stock summary across Dress & Skincare SKUs'],
                ['GET', '/api/v1/orders', 'orders:read', 'section, status, page, limit', 'Paginated order records filtered by business section'],
                ['POST', '/api/v1/orders', 'orders:write', 'customer, phone, address, items[], businessCategory', 'Ingest verified website order + enforce duplicate/stock checks'],
                ['GET', '/api/v1/customers', 'customers:read', 'page, limit', 'Masked CRM customer directory'],
                ['GET', '/api/v1/beauty/bookings', 'bookings:read', 'date, branchId', 'Separated Beauty Parlour appointment schedule'],
                ['POST', '/api/webhooks/courier', 'HMAC / Secret', 'consignment_id, status, courier', 'Inbound courier delivery status webhook'],
              ].map(([m, ep, sc, params, desc]) => (
                <tr key={ep + m}>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[#831843]">{m}</td>
                  <td className="py-2.5 pr-3 font-mono">{ep}</td>
                  <td className="py-2.5 pr-3 font-mono">{sc}</td>
                  <td className="py-2.5 pr-3 text-[11px]">{params}</td>
                  <td className="py-2.5 text-[var(--admin-text-muted)]">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-language Code Examples */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold flex items-center gap-2"><Code2 className="w-4 h-4 text-[#831843]" /> Integration Code Examples</div>
          <div className="flex gap-1.5">
            {(['curl', 'javascript', 'php', 'laravel'] as LangTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setLangTab(t)}
                className={`px-3 py-1 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                  langTab === t
                    ? 'keep-white bg-[#831843] text-white border-[#831843]'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="relative">
          <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">{snippets[langTab]}</pre>
          <button
            type="button"
            onClick={() => copyText(snippets[langTab], `${langTab.toUpperCase()} snippet`)}
            className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" /> Copy
          </button>
        </div>
      </div>

      {/* Webhooks & Error Codes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-2.5">
          <div className="text-sm font-bold flex items-center gap-2"><Webhook className="w-4 h-4 text-[#831843]" /> Webhook Security &amp; Idempotency</div>
          <ul className="text-xs text-[var(--admin-text-muted)] space-y-1.5 list-disc pl-4">
            <li>Every outbound webhook is signed using HMAC-SHA256 in <code className="font-mono">X-ALVINA-Signature: sha256=&lt;hex&gt;</code>.</li>
            <li>Deduplicate deliveries cleanly using the <code className="font-mono">X-Idempotency-Key</code> header.</li>
            <li>All destinations must use public HTTPS URLs (localhost/private-network targets are blocked by SSRF protection).</li>
            <li>Failed deliveries retry automatically up to the configured webhook retry limit.</li>
          </ul>
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-2.5">
          <div className="text-sm font-bold flex items-center gap-2"><Wrench className="w-4 h-4 text-[#831843]" /> Standard HTTP Status &amp; Error Codes</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>200 / 201</strong> — Success</div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>400 VALIDATION_ERROR</strong> — Bad payload</div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>401 INVALID_TOKEN</strong> — Missing/revoked token</div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>403 PERMISSION_DENIED</strong> — Missing scope or IP block</div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>429 RATE_LIMIT_EXCEEDED</strong> — RPM exceeded</div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]"><strong>503 API_DISABLED</strong> — Gateway paused</div>
          </div>
        </div>
      </div>
    </div>
  );
};
