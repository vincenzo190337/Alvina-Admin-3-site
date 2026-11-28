import React, { useState, useMemo } from 'react';
import { ExternalApiToken, Language } from '../../../types';
import {
  BookOpen,
  Search,
  Copy,
  Check,
  KeyRound,
  ShieldCheck,
  Webhook,
  AlertCircle,
  Gauge,
} from 'lucide-react';

interface ApiEndpointDoc {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  path: string;
  title: string;
  availability: 'Active' | 'Planned / Unavailable';
  auth: string;
  scope?: string;
  description: string;
  parameters: { name: string; location: 'header' | 'query' | 'body'; required: boolean; desc: string }[];
  requestExample: string;
  responseExample: string;
}

interface ApiDocsViewProps {
  apiTokens: ExternalApiToken[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const ApiDocsView: React.FC<ApiDocsViewProps> = ({
  apiTokens,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  const sampleToken = apiTokens.find((t) => t.status === 'Active')?.token || 'YOUR_BEARER_TOKEN';

  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>('ext-products');

  const endpoints: ApiEndpointDoc[] = useMemo(
    () => [
      {
        id: 'ext-products',
        method: 'GET',
        path: '/api/external/products',
        title: 'List Active Storefront Products',
        availability: 'Active',
        auth: 'Bearer Token or x-api-key',
        scope: 'products:read',
        description: 'Returns active storefront products with private buyingPrice/costPrice stripped for security.',
        parameters: [
          { name: 'Authorization', location: 'header', required: true, desc: 'Bearer <token> (or use x-api-key header)' },
          { name: 'storeId', location: 'query', required: false, desc: 'Optional multi-store filter ID' },
        ],
        requestExample: `curl -X GET "${baseUrl}/api/external/products" \\\n  -H "Authorization: Bearer ${sampleToken}"`,
        responseExample: `{\n  "ok": true,\n  "count": 2,\n  "products": [\n    {\n      "id": 101,\n      "name": "Velvet Kurti A03",\n      "price": 1450,\n      "stock": 18,\n      "status": "In Stock"\n    }\n  ]\n}`,
      },
      {
        id: 'ext-orders-get',
        method: 'GET',
        path: '/api/external/orders',
        title: 'List Non-Deleted Orders',
        availability: 'Active',
        auth: 'Bearer Token or x-api-key',
        scope: 'orders:read',
        description: 'Lists up to 100 latest non-deleted orders in JSON format.',
        parameters: [
          { name: 'Authorization', location: 'header', required: true, desc: 'Bearer <token> (or use x-api-key header)' },
        ],
        requestExample: `curl -X GET "${baseUrl}/api/external/orders" \\\n  -H "x-api-key: ${sampleToken}"`,
        responseExample: `{\n  "ok": true,\n  "count": 1,\n  "orders": [\n    {\n      "id": 2491,\n      "orderNumber": "WEB-1001",\n      "customer": "Sonia Rahman",\n      "total": 1379,\n      "status": "Pending"\n    }\n  ]\n}`,
      },
      {
        id: 'ext-orders-post',
        method: 'POST',
        path: '/api/external/orders',
        title: 'Create External Order (Order Ingestion)',
        availability: 'Active',
        auth: 'Bearer Token or x-api-key',
        scope: 'orders:write',
        description: 'Ingests a new order from an external storefront or mobile app, allocates orderNumber, and deducts stock.',
        parameters: [
          { name: 'x-api-key', location: 'header', required: true, desc: 'Active token with orders:write scope' },
          { name: 'customer', location: 'body', required: true, desc: 'Customer full name' },
          { name: 'phone', location: 'body', required: true, desc: 'Customer phone number' },
          { name: 'items', location: 'body', required: true, desc: 'Non-empty array of { productId, name, price, qty }' },
          { name: 'address', location: 'body', required: false, desc: 'Delivery address (defaults to Bangladesh)' },
        ],
        requestExample: `curl -X POST "${baseUrl}/api/external/orders" \\\n  -H "Content-Type: application/json" \\\n  -H "x-api-key: ${sampleToken}" \\\n  -d '{\n    "customer": "Sonia Rahman",\n    "phone": "01700000000",\n    "address": "Banani, Dhaka",\n    "items": [{"productId": 1, "name": "Azure Vine", "price": 1379, "qty": 1}]\n  }'`,
        responseExample: `{\n  "ok": true,\n  "order": {\n    "id": 54321,\n    "orderNumber": "WEB-1002",\n    "total": 1459,\n    "status": "Pending"\n  }\n}`,
      },
      {
        id: 'webhook-courier',
        method: 'POST',
        path: '/api/webhooks/courier',
        title: 'Inbound Courier Status Webhook',
        availability: 'Active',
        auth: 'Public Webhook Endpoint',
        description: 'Receives status callbacks from Steadfast / Pathao / RedX and updates matching order courierStatus & status.',
        parameters: [
          { name: 'tracking_code', location: 'body', required: true, desc: 'Tracking code, consignment_id, or merchant_order_id' },
          { name: 'status', location: 'body', required: true, desc: 'Courier status string (delivered, cancel, return, hold)' },
        ],
        requestExample: `curl -X POST "${baseUrl}/api/webhooks/courier" \\\n  -H "Content-Type: application/json" \\\n  -d '{"consignment_id":"CN-9921","status":"delivered"}'`,
        responseExample: `{\n  "ok": true,\n  "orderId": 2491,\n  "status": "Delivered"\n}`,
      },
      {
        id: 'health',
        method: 'GET',
        path: '/api/health',
        title: 'System Health Check',
        availability: 'Active',
        auth: 'Public',
        description: 'Lightweight uptime and database readiness probe.',
        parameters: [],
        requestExample: `curl -X GET "${baseUrl}/api/health"`,
        responseExample: `{\n  "ok": true,\n  "status": "healthy"\n}`,
      },
      {
        id: 'admin-courier-refresh',
        method: 'POST',
        path: '/api/orders/courier-refresh',
        title: 'Batch Courier Tracking Sync',
        availability: 'Active',
        auth: 'Admin Session Cookie + x-csrf-token',
        description: 'Fetches live tracking updates from active courier APIs for up to 50 orderIds per batch.',
        parameters: [
          { name: 'x-csrf-token', location: 'header', required: true, desc: 'CSRF token from GET /api/security/csrf' },
          { name: 'orderIds', location: 'body', required: true, desc: 'Array of numeric order IDs (max 50)' },
        ],
        requestExample: `POST /api/orders/courier-refresh\n{\n  "orderIds": [2491, 2405]\n}`,
        responseExample: `{\n  "ok": true,\n  "updatedCount": 2,\n  "skippedCount": 0,\n  "errorCount": 0\n}`,
      },
      {
        id: 'planned-order-update',
        method: 'PUT',
        path: '/api/external/orders/:id',
        title: 'Update External Order Status',
        availability: 'Planned / Unavailable',
        auth: 'Bearer Token (orders:write)',
        description: 'Not yet implemented on the current server. Use internal admin order routes or /api/webhooks/courier.',
        parameters: [],
        requestExample: `// Unavailable — Planned endpoint\nPUT ${baseUrl}/api/external/orders/2491`,
        responseExample: `{\n  "error": "Endpoint not implemented"\n}`,
      },
      {
        id: 'planned-inventory-patch',
        method: 'PATCH',
        path: '/api/external/inventory',
        title: 'External Stock Level Adjustment',
        availability: 'Planned / Unavailable',
        auth: 'Bearer Token (inventory:write)',
        description: 'Not yet implemented on the external API surface. Stock adjustments are currently handled via Admin UI.',
        parameters: [],
        requestExample: `// Unavailable — Planned endpoint\nPATCH ${baseUrl}/api/external/inventory`,
        responseExample: `{\n  "error": "Endpoint not implemented"\n}`,
      },
    ],
    [baseUrl, sampleToken]
  );

  const filteredEndpoints = useMemo(() => {
    if (!searchQuery.trim()) return endpoints;
    const q = searchQuery.toLowerCase();
    return endpoints.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        ep.path.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q)
    );
  }, [endpoints, searchQuery]);

  const activeEp = filteredEndpoints.find((e) => e.id === selectedEndpointId) || filteredEndpoints[0];

  const handleCopy = (id: string, value: string, label: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    onNotify?.('info', `${label} copied`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'ডেভেলপার এপিআই ডকুমেন্টেশন' : 'Developer API Documentation'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সক্রিয় REST এন্ডপয়েন্ট, Bearer প্রমাণীকরণ, ওয়েবহুক পেলোড, এরর কোড ও নিরাপত্তা নির্দেশিকা'
              : 'Verified documentation for active REST endpoints, Bearer/API-Key auth, webhooks, error codes & security rules'}
          </p>
        </div>
        <div className="relative text-xs">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'এন্ডপয়েন্ট খুঁজুন...' : 'Search endpoints or methods...'}
            className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none w-64"
          />
        </div>
      </div>

      {/* Overview, Auth, Tokens Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)]">1. API Overview & Base URL</div>
          <div className="font-mono text-[11px] p-2 rounded-lg bg-[var(--admin-surface)] text-[#2563EB] flex items-center justify-between gap-2">
            <span className="truncate">{baseUrl}</span>
            <button type="button" onClick={() => handleCopy('base-url', baseUrl, 'Base API URL')} className="cursor-pointer shrink-0">
              {copiedId === 'base-url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="text-[var(--admin-text-muted)]">JSON REST APIs over HTTPS with strict field sanitization.</p>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-[#2563EB]" />
            <span>2. Authentication & API Tokens</span>
          </div>
          <p className="text-[var(--admin-text-muted)]">
            Send <code className="text-[var(--admin-text)]">Authorization: Bearer &lt;token&gt;</code> or <code className="text-[var(--admin-text)]">x-api-key</code>. Active tokens: <strong>{apiTokens.filter((t) => t.status === 'Active').length}</strong>.
          </p>
          <button type="button" onClick={() => onNavigate('api_key_management')} className="text-[#2563EB] font-semibold hover:underline cursor-pointer">
            Manage API Tokens →
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-amber-400" />
            <span>3. Rate Limits & Retention</span>
          </div>
          <p className="text-[var(--admin-text-muted)]">
            Batch courier sync is capped at <strong>50 orders/call</strong>; request logs retain latest 150 calls. Dedicated gateway rate-limiting is planned for edge deployment.
          </p>
        </div>
      </div>

      {/* Endpoints Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sidebar list */}
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-3 space-y-1.5">
          <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">
            Endpoints & HTTP Methods
          </div>
          {filteredEndpoints.map((ep) => (
            <button
              key={ep.id}
              type="button"
              onClick={() => setSelectedEndpointId(ep.id)}
              className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                activeEp?.id === ep.id
                  ? 'bg-[#2563EB]/15 border-[#2563EB] text-[var(--admin-text)]'
                  : 'bg-[var(--admin-surface)] border-transparent text-[var(--admin-text-muted)] hover:border-[var(--admin-border)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${ep.method === 'GET' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'}`}>
                  {ep.method}
                </span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${ep.availability === 'Active' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {ep.availability === 'Active' ? 'Active' : 'Planned'}
                </span>
              </div>
              <div className="font-mono text-[11px] font-semibold text-[var(--admin-text)] mt-1 truncate">{ep.path}</div>
              <div className="text-[11px] truncate">{ep.title}</div>
            </button>
          ))}
        </div>

        {/* Endpoint Details */}
        {activeEp && (
          <div className="lg:col-span-2 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-[#2563EB]/20 text-[#2563EB]">{activeEp.method}</span>
                  <span className="font-mono font-bold text-sm text-[var(--admin-text)]">{activeEp.path}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeEp.availability === 'Active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {activeEp.availability}
                  </span>
                </div>
                <p className="text-[var(--admin-text-muted)] mt-1.5">{activeEp.description}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(`url-${activeEp.id}`, `${baseUrl}${activeEp.path}`, 'API URL')}
                className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedId === `url-${activeEp.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy API URL</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)]">Auth: <strong>{activeEp.auth}</strong></span>
              {activeEp.scope && <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[#2563EB] font-mono">Scope: {activeEp.scope}</span>}
            </div>

            {/* Parameters */}
            <div>
              <div className="font-bold text-[var(--admin-text)] mb-2">Request Parameters</div>
              {activeEp.parameters.length === 0 ? (
                <div className="text-[var(--admin-text-muted)]">No required parameters.</div>
              ) : (
                <div className="border border-[var(--admin-border)] rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] uppercase text-[10px]">
                      <tr>
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">In</th>
                        <th className="p-2.5">Required</th>
                        <th className="p-2.5">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {activeEp.parameters.map((pr) => (
                        <tr key={pr.name}>
                          <td className="p-2.5 font-mono font-bold text-[var(--admin-text)]">{pr.name}</td>
                          <td className="p-2.5 text-[var(--admin-text-muted)]">{pr.location}</td>
                          <td className="p-2.5">{pr.required ? <span className="text-rose-400 font-bold">Yes</span> : 'No'}</td>
                          <td className="p-2.5 text-[var(--admin-text-muted)]">{pr.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Request & Response Examples */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[var(--admin-text)]">Request Example</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`req-${activeEp.id}`, activeEp.requestExample, 'Request Example')}
                    className="text-[#2563EB] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === `req-${activeEp.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy Request</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] overflow-x-auto">
                  {activeEp.requestExample}
                </pre>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[var(--admin-text)]">Response Example</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`res-${activeEp.id}`, activeEp.responseExample, 'Response Example')}
                    className="text-[#2563EB] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === `res-${activeEp.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy Response</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px] text-emerald-300 overflow-x-auto">
                  {activeEp.responseExample}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error Codes, Webhook Guide & Security Guidelines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            <span>Error Codes</span>
          </div>
          <ul className="space-y-1 text-[var(--admin-text-muted)] font-mono text-[11px]">
            <li><strong>400</strong> — Invalid or missing payload fields</li>
            <li><strong>401</strong> — Missing Bearer token / x-api-key</li>
            <li><strong>403</strong> — Invalid, revoked, or under-scoped token</li>
            <li><strong>404</strong> — Resource not found</li>
            <li><strong>500</strong> — Unexpected server exception</li>
          </ul>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <Webhook className="w-4 h-4 text-sky-400" />
            <span>Webhook Documentation</span>
          </div>
          <p className="text-[var(--admin-text-muted)]">
            Courier status callbacks hit <code className="text-[var(--admin-text)]">POST /api/webhooks/courier</code> with <code>tracking_code</code> / <code>consignment_id</code> and <code>status</code> (<code>delivered</code>, <code>cancel</code>, <code>return</code>, <code>hold</code>).
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
          <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Security Guidelines</span>
          </div>
          <ul className="space-y-1 text-[var(--admin-text-muted)] text-[11px] list-disc pl-4">
            <li>Use least-privilege scopes per integration token.</li>
            <li>Never expose admin session cookies or CSRF tokens publicly.</li>
            <li>Private cost/buying prices are automatically stripped from product feeds.</li>
            <li>Courier Base URLs enforce SSRF private-IP blocking.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
