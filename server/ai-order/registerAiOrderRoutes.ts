import type express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { permissionService, type GranularPermission } from '../../src/services/permissions/permissionsService.ts';
import type { CustomDressServerDeps } from '../custom-dress/registerCustomDressRoutes.ts';
import { normalizeBdPhone } from '../custom-dress/registerCustomDressRoutes.ts';
import { ensureSheetManagementDbShape } from '../sheet-management/registerSheetManagementRoutes.ts';

const DEFAULT_AI_ORDER_SETTINGS = {
  preferredProvider: 'gemini',
  autoCreateCustomerIfNotFound: true,
  autoGenerateBillOnConfirm: false,
  defaultDeliveryZone: 'dhaka',
  defaultSize: '38',
  syncToSheetWorkspaceOnConfirm: true,
};

function nowIso(): string {
  return new Date().toISOString();
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function ensureAiOrderDbShape(db: any): boolean {
  let mutated = false;
  if (!Array.isArray(db.aiOrderSessions)) {
    db.aiOrderSessions = [];
    mutated = true;
  }
  if (!Array.isArray(db.aiOrderAuditLogs)) {
    db.aiOrderAuditLogs = [];
    mutated = true;
  }
  if (!db.aiOrderSettings || typeof db.aiOrderSettings !== 'object') {
    db.aiOrderSettings = { ...DEFAULT_AI_ORDER_SETTINGS };
    mutated = true;
  }
  return mutated;
}

function getEffectivePermissionsForUser(db: any, user: any): string[] {
  const overrideRole = db.rolePermissionsOverrides?.[permissionService.normalizeRole(user.role)];
  const rolePerms = Array.isArray(overrideRole) ? overrideRole : [];
  const staffMatch = Array.isArray(db.staff)
    ? db.staff.find(
        (s: any) =>
          String(s.id) === String(user.id) ||
          (s.email && user.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
          (s.name && user.name && s.name.toLowerCase() === user.name.toLowerCase())
      )
    : null;
  const staffPerms = Array.isArray(staffMatch?.grantedPermissions) ? staffMatch.grantedPermissions : [];
  return Array.from(new Set([...(user.grantedPermissions || []), ...rolePerms, ...staffPerms]));
}

function checkPermission(db: any, user: any, perm: GranularPermission): boolean {
  if (!user) return false;
  if (user.role === 'Founder' || user.role === 'Super Admin' || user.role === 'Admin') return true;
  return permissionService.hasPermission(user.role, perm, getEffectivePermissionsForUser(db, user));
}

function appendAiAudit(db: any, sessionId: string, action: string, actor: string, details: string): void {
  ensureAiOrderDbShape(db);
  db.aiOrderAuditLogs.unshift({
    id: uid('aio-aud'),
    sessionId,
    action,
    actor,
    details,
    createdAt: nowIso(),
  });
  if (db.aiOrderAuditLogs.length > 500) db.aiOrderAuditLogs = db.aiOrderAuditLogs.slice(0, 500);
}

function findCustomerCandidates(db: any, phoneRaw: string | null, extractedName: string | null) {
  const normalized = normalizeBdPhone(phoneRaw || '');
  const candidates: any[] = [];
  const seen = new Set<string>();

  if (normalized) {
    (db.customers || []).forEach((c: any) => {
      if (normalizeBdPhone(c.phone) === normalized || normalizeBdPhone(c.altPhone) === normalized) {
        const key = `crm-${c.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        const mismatch = Boolean(
          extractedName &&
            c.name &&
            c.name.trim().toLowerCase() !== extractedName.trim().toLowerCase()
        );
        candidates.push({
          customerId: String(c.id),
          name: c.name || 'Unnamed CRM Customer',
          phone: c.phone || normalized,
          normalizedPhone: normalized,
          address: c.address || '',
          area: c.area || c.district || '',
          deliveryZone: c.area === 'outside' ? 'outside' : c.area === 'sub_dhaka' ? 'sub_dhaka' : 'dhaka',
          totalPreviousOrders: Number(c.totalOrders || 0),
          nameMismatchWarning: mismatch,
          source: 'CRM',
        });
      }
    });

    (db.customDressCustomerAddresses || []).forEach((a: any) => {
      if (a.normalizedPhone === normalized) {
        const mismatch = Boolean(
          extractedName &&
            a.recipientName &&
            a.recipientName.trim().toLowerCase() !== extractedName.trim().toLowerCase()
        );
        candidates.push({
          customerId: a.customerId || undefined,
          name: a.recipientName || extractedName || 'Saved Recipient',
          phone: a.customerPhone || normalized,
          normalizedPhone: normalized,
          address: a.fullAddress || '',
          area: a.area || a.city || '',
          deliveryZone: a.deliveryZone || 'dhaka',
          totalPreviousOrders: Number(a.usageCount || 1),
          nameMismatchWarning: mismatch,
          source: 'Saved Address',
        });
      }
    });
  }

  return candidates;
}

function findDesignCandidates(db: any, queries: string[]) {
  const cleanQueries = queries.map((q) => String(q || '').trim().toLowerCase()).filter(Boolean);
  const candidates: any[] = [];

  (db.customDressDesigns || []).forEach((d: any) => {
    if (d.isArchived) return;
    const hay = `${d.designCode || ''} ${d.designName || ''} ${d.category || ''}`.toLowerCase();
    let score = 0;
    cleanQueries.forEach((q) => {
      if (String(d.designCode || '').toLowerCase() === q) score += 100;
      else if (hay.includes(q)) score += 65;
      else {
        q.split(/\s+/).forEach((tok) => {
          if (tok.length >= 2 && hay.includes(tok)) score += 20;
        });
      }
    });
    if (score > 0 || cleanQueries.length === 0) {
      candidates.push({
        id: d.id,
        source: 'Design Catalog',
        code: d.designCode,
        name: d.designName,
        imageUrl: d.imageUrl,
        sellingPrice: Number(d.defaultSellingPrice || 0),
        karigorCost: Number(d.defaultKarigorRate || 0),
        tailorCost: Number(d.defaultTailorRate || 0),
        sheetTabTitle: d.designCode,
        matchScore: score || 10,
      });
    }
  });

  (db.products || []).forEach((p: any) => {
    const hay = `${p.sku || ''} ${p.name || ''} ${p.category || ''}`.toLowerCase();
    let score = 0;
    cleanQueries.forEach((q) => {
      if (String(p.sku || '').toLowerCase() === q) score += 95;
      else if (hay.includes(q)) score += 60;
      else {
        q.split(/\s+/).forEach((tok) => {
          if (tok.length >= 2 && hay.includes(tok)) score += 18;
        });
      }
    });
    if (score > 0) {
      candidates.push({
        id: `prod-${p.id}`,
        source: 'Product Catalog',
        code: p.sku || `ALV-${p.id}`,
        name: p.name,
        imageUrl: p.image,
        sellingPrice: Number(p.price || 0),
        karigorCost: 0,
        tailorCost: 0,
        matchScore: score,
      });
    }
  });

  (db.sheetWorksheets || []).forEach((w: any) => {
    if (!w.isDressCodeTab) return;
    const hay = `${w.title || ''} ${w.dressCode || ''}`.toLowerCase();
    let score = 0;
    cleanQueries.forEach((q) => {
      if (String(w.dressCode || '').toLowerCase() === q || String(w.title || '').toLowerCase() === q) score += 90;
      else if (hay.includes(q)) score += 55;
    });
    if (score > 0) {
      candidates.push({
        id: w.id,
        source: 'Sheet Tab',
        code: w.dressCode || w.title,
        name: w.title,
        sellingPrice: 0,
        karigorCost: 0,
        tailorCost: 0,
        sheetTabTitle: w.title,
        matchScore: score,
      });
    }
  });

  return candidates.sort((a, b) => b.matchScore - a.matchScore).slice(0, 12);
}

function calculateAiBillingBreakdown(db: any, extraction: any) {
  const subtotal = (extraction.items || []).reduce(
    (s: number, it: any) => s + Math.max(1, num(it.quantity, 1)) * Math.max(0, num(it.unitPrice, 0)),
    0
  );
  const discountAmount = Math.max(0, num(extraction.discountAmount, 0));
  const zone: 'dhaka' | 'sub_dhaka' | 'outside' =
    extraction.deliveryZone === 'outside'
      ? 'outside'
      : extraction.deliveryZone === 'sub_dhaka'
      ? 'sub_dhaka'
      : 'dhaka';
  const stdCharge =
    zone === 'dhaka'
      ? num(db.config?.dhakaFee, 80)
      : zone === 'sub_dhaka'
      ? num(db.config?.subDhakaFee, 100)
      : num(db.config?.outsideFee, 150);

  const deliveryCharge =
    extraction.deliveryChargeOverride !== null &&
    extraction.deliveryChargeOverride !== undefined &&
    extraction.deliveryChargeOverride !== ''
      ? Math.max(0, num(extraction.deliveryChargeOverride, stdCharge))
      : stdCharge;

  const advancePaid = Math.max(0, num(extraction.advancePaid, 0));
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryCharge);
  const dueAmount = Math.max(0, grandTotal - advancePaid);

  return {
    subtotal,
    discountAmount,
    deliveryZone: zone,
    deliveryCharge,
    taxAmount: 0,
    grandTotal,
    advancePaid,
    dueAmount,
  };
}

function getAvailableProviders(db: any) {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const conns = Array.isArray(db.externalConnections) ? db.externalConnections : [];
  const hasOpenAi = conns.some(
    (c: any) => String(c.provider || c.name || '').toLowerCase().includes('openai') && c.enabled && c.apiKey
  );
  const hasAnthropic = conns.some(
    (c: any) => String(c.provider || c.name || '').toLowerCase().includes('anthropic') && c.enabled && c.apiKey
  );
  return [
    { id: 'gemini' as const, label: 'Gemini AI (Primary Engine)', active: hasGemini },
    { id: 'openai' as const, label: 'OpenAI (Connected API)', active: hasOpenAi },
    { id: 'anthropic' as const, label: 'Anthropic Claude (Connected API)', active: hasAnthropic },
  ];
}

async function runStructuredExtractionWithProvider(
  db: any,
  rawText: string,
  preferredProvider: 'gemini' | 'openai' | 'anthropic'
): Promise<any> {
  const knownCodes = [
    ...(db.customDressDesigns || []).map((d: any) => `${d.designCode} (${d.designName}, price=${d.defaultSellingPrice})`),
    ...(db.sheetWorksheets || []).filter((w: any) => w.isDressCodeTab).map((w: any) => `SheetTab:${w.title}`),
  ]
    .slice(0, 40)
    .join('; ');

  const systemPrompt = `You are ALVINA Fashion & Atelier Order Extraction AI in Bangladesh.
Extract structured customer order data from unstructured Bangla, English, or Banglish inbox/WhatsApp text.
CRITICAL ANTI-HALLUCINATION RULES:
1. NEVER invent or guess phone numbers, addresses, prices, discounts, or advance payments that do not appear in the message. Leave missing string fields empty ("") and missing numeric amounts as 0 (or null for deliveryChargeOverride).
2. Add any missing critical field names (e.g. "customerPhone", "deliveryAddress", "dressNameOrCode", "unitPrice") into missingFields.
3. Add any ambiguous field names into uncertainFields.
4. Known ALVINA Dress Codes / Sheet Tabs for matching reference: ${knownCodes || '80 ALT, 32 JHD, 41 JHD, 42 SJN, 43 SJN, 48 SJN, Denim koti set A01 SBDN'}.
5. Infer deliveryZone as "dhaka" (inside Dhaka city), "sub_dhaka" (Savar, Gazipur, Narayanganj, Keraniganj, Tongi), or "outside" (outside Dhaka districts). Default "dhaka" only if Dhaka is mentioned; otherwise flag deliveryZone in uncertainFields if city/district is unclear.`;

  if (preferredProvider === 'openai' || preferredProvider === 'anthropic') {
    const conn = (db.externalConnections || []).find(
      (c: any) =>
        String(c.provider || c.name || '').toLowerCase().includes(preferredProvider) &&
        c.enabled &&
        c.apiKey
    );
    if (!conn) {
      throw new Error(`${preferredProvider.toUpperCase()} provider is not configured in Integrations. Switch to Gemini or configure an active connection.`);
    }

    if (preferredProvider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${conn.apiKey}`,
        },
        body: JSON.stringify({
          model: conn.model || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `${systemPrompt}\nRespond strictly with JSON object matching AiOrderExtractionResult.` },
            { role: 'user', content: rawText },
          ],
        }),
      });
      const json: any = await resp.json();
      if (!resp.ok) throw new Error(json?.error?.message || 'OpenAI extraction failed.');
      const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}');
      return { ...parsed, providerUsed: 'OpenAI', modelUsed: conn.model || 'gpt-4o-mini' };
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured on the server.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${systemPrompt}\n\nRAW CUSTOMER ORDER MESSAGE:\n"""\n${rawText}\n"""`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING },
          customerPhone: { type: Type.STRING },
          deliveryAddress: { type: Type.STRING },
          area: { type: Type.STRING },
          deliveryZone: { type: Type.STRING },
          orderSource: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dressNameOrCode: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                size: { type: Type.STRING },
                pantSize: { type: Type.STRING },
                unitPrice: { type: Type.NUMBER },
                notes: { type: Type.STRING },
              },
              required: ['dressNameOrCode', 'quantity'],
            },
          },
          discountAmount: { type: Type.NUMBER },
          advancePaid: { type: Type.NUMBER },
          deliveryChargeOverride: { type: Type.NUMBER },
          deliveryNote: { type: Type.STRING },
          uncertainFields: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingFields: { type: Type.ARRAY, items: { type: Type.STRING } },
          confidenceScore: { type: Type.NUMBER },
        },
        required: ['items', 'uncertainFields', 'missingFields'],
      },
    },
  });

  const text = response.text || '{}';
  const parsed = JSON.parse(text);
  return {
    ...parsed,
    providerUsed: 'Gemini',
    modelUsed: 'gemini-4-hydrogen',
  };
}

function buildAiOrderStateBundle(db: any) {
  return {
    sessions: db.aiOrderSessions || [],
    auditLogs: db.aiOrderAuditLogs || [],
    settings: { ...DEFAULT_AI_ORDER_SETTINGS, ...(db.aiOrderSettings || {}) },
    availableProviders: getAvailableProviders(db),
  };
}

export function registerAiOrderRoutes(app: express.Express, deps: CustomDressServerDeps): void {
  const { readDb, withTransaction, verifyCsrf, sanitizeDeep, pushServerNotification } = deps;

  app.get('/api/ai-order/state', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const db = await readDb();
    ensureAiOrderDbShape(db);
    if (!checkPermission(db, user, 'ai_order.view')) {
      res.status(403).json({ error: 'Missing permission: ai_order.view' });
      return;
    }
    res.json({ ok: true, state: buildAiOrderStateBundle(db) });
  });

  app.post('/api/ai-order/match', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const db = await readDb();
    ensureAiOrderDbShape(db);
    ensureSheetManagementDbShape(db);
    if (!checkPermission(db, user, 'ai_order.view') && !checkPermission(db, user, 'ai_order.analyze')) {
      res.status(403).json({ error: 'Missing permission: ai_order.view' });
      return;
    }
    const customerCandidates = findCustomerCandidates(db, body.phone || null, body.customerName || null);
    const queries = Array.isArray(body.items) ? body.items.map((it: any) => it.dressNameOrCode) : [];
    const designCandidates = findDesignCandidates(db, queries);
    res.json({ ok: true, customerCandidates, designCandidates });
  });

  app.post('/api/ai-order/analyze', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const rawInputText = String(body.rawInputText || '').trim();
    if (!rawInputText) {
      res.status(400).json({ error: 'Paste customer message or raw order text first.' });
      return;
    }

    const dbPre = await readDb();
    ensureAiOrderDbShape(dbPre);
    ensureSheetManagementDbShape(dbPre);
    if (!checkPermission(dbPre, user, 'ai_order.analyze')) {
      res.status(403).json({ error: 'Missing permission: ai_order.analyze' });
      return;
    }

    const provider = body.preferredProvider || dbPre.aiOrderSettings?.preferredProvider || 'gemini';

    let rawAi: any;
    try {
      rawAi = await runStructuredExtractionWithProvider(dbPre, rawInputText, provider);
    } catch (err: any) {
      res.status(502).json({ error: err?.message || 'AI order extraction service failed.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureAiOrderDbShape(db);
      ensureSheetManagementDbShape(db);

      const normalizedPhone = normalizeBdPhone(rawAi.customerPhone || '') || null;
      const customerCandidates = findCustomerCandidates(db, rawAi.customerPhone || null, rawAi.customerName || null);
      const rawItems = Array.isArray(rawAi.items) ? rawAi.items : [];
      const itemQueries = rawItems.map((it: any) => String(it.dressNameOrCode || ''));
      const designCandidates = findDesignCandidates(db, itemQueries);

      const enrichedItems = rawItems.map((it: any) => {
        const q = String(it.dressNameOrCode || '').trim().toLowerCase();
        const bestDes = (db.customDressDesigns || []).find(
          (d: any) =>
            !d.isArchived &&
            (String(d.designCode || '').toLowerCase() === q ||
              String(d.designName || '').toLowerCase().includes(q) ||
              q.includes(String(d.designCode || '').toLowerCase()))
        );
        const bestProd = !bestDes
          ? (db.products || []).find(
              (p: any) =>
                String(p.sku || '').toLowerCase() === q ||
                String(p.name || '').toLowerCase().includes(q)
            )
          : null;
        const bestTab = (db.sheetWorksheets || []).find(
          (w: any) =>
            w.isDressCodeTab &&
            (String(w.dressCode || '').toLowerCase() === q ||
              String(w.title || '').toLowerCase() === q ||
              q.includes(String(w.dressCode || '').toLowerCase()))
        );

        const extractedPrice = num(it.unitPrice, 0);
        const catalogPrice = bestDes ? num(bestDes.defaultSellingPrice, 0) : bestProd ? num(bestProd.price, 0) : 0;

        return {
          dressNameOrCode: String(it.dressNameOrCode || bestDes?.designCode || '').trim(),
          matchedDesignId: bestDes?.id,
          matchedProductId: bestProd?.id,
          matchedSheetTab: bestTab?.title || bestDes?.designCode,
          quantity: Math.max(1, num(it.quantity, 1)),
          size: String(it.size || db.aiOrderSettings?.defaultSize || '38').trim(),
          pantSize: it.pantSize ? String(it.pantSize).trim() : undefined,
          unitPrice: extractedPrice > 0 ? extractedPrice : catalogPrice,
          notes: it.notes ? String(it.notes).trim() : undefined,
        };
      });

      const missing = new Set<string>(Array.isArray(rawAi.missingFields) ? rawAi.missingFields : []);
      if (!normalizedPhone) missing.add('customerPhone');
      if (!rawAi.deliveryAddress || !String(rawAi.deliveryAddress).trim()) missing.add('deliveryAddress');
      if (enrichedItems.length === 0) missing.add('items');
      if (enrichedItems.some((i: any) => i.unitPrice <= 0)) missing.add('unitPrice');

      const extraction = {
        customerName: rawAi.customerName ? String(rawAi.customerName).trim() : null,
        customerPhone: rawAi.customerPhone ? String(rawAi.customerPhone).trim() : null,
        normalizedPhone,
        deliveryAddress: rawAi.deliveryAddress ? String(rawAi.deliveryAddress).trim() : null,
        area: rawAi.area ? String(rawAi.area).trim() : null,
        deliveryZone:
          rawAi.deliveryZone === 'outside'
            ? 'outside'
            : rawAi.deliveryZone === 'sub_dhaka'
            ? 'sub_dhaka'
            : db.aiOrderSettings?.defaultDeliveryZone || 'dhaka',
        orderSource: ['Facebook Page', 'Website', 'WhatsApp', 'Manual'].includes(rawAi.orderSource)
          ? rawAi.orderSource
          : 'Facebook Page',
        items: enrichedItems,
        discountAmount: Math.max(0, num(rawAi.discountAmount, 0)),
        advancePaid: Math.max(0, num(rawAi.advancePaid, 0)),
        deliveryChargeOverride:
          rawAi.deliveryChargeOverride !== undefined && rawAi.deliveryChargeOverride !== null && rawAi.deliveryChargeOverride > 0
            ? num(rawAi.deliveryChargeOverride)
            : null,
        deliveryNote: rawAi.deliveryNote ? String(rawAi.deliveryNote).trim() : null,
        uncertainFields: Array.isArray(rawAi.uncertainFields) ? rawAi.uncertainFields : [],
        missingFields: Array.from(missing),
        confidenceScore: Math.min(100, Math.max(0, num(rawAi.confidenceScore, 80))),
        providerUsed: rawAi.providerUsed || 'Gemini',
        modelUsed: rawAi.modelUsed || 'gemini-4-hydrogen',
      };

      const billing = calculateAiBillingBreakdown(db, extraction);
      const now = nowIso();
      const session = {
        id: uid('aio-sess'),
        idempotencyKey: body.idempotencyKey || uid('aio-key'),
        rawInputText,
        extraction,
        customerCandidates,
        designCandidates,
        billing,
        status: 'Analyzed',
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
      };
      db.aiOrderSessions.unshift(session);
      if (db.aiOrderSessions.length > 150) db.aiOrderSessions = db.aiOrderSessions.slice(0, 150);

      appendAiAudit(
        db,
        session.id,
        'ANALYZE',
        user.name || 'Admin Desk',
        `Analyzed AI order via ${extraction.providerUsed} (${enrichedItems.length} item(s), phone=${normalizedPhone || 'none'})`
      );

      return { session, state: buildAiOrderStateBundle(db) };
    });

    res.json({ ok: true, session: result.session, state: result.state });
  });

  app.post('/api/ai-order/sessions/:sessionId/confirm', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureAiOrderDbShape(db);
      ensureSheetManagementDbShape(db);
      if (!checkPermission(db, user, 'ai_order.confirm')) {
        return { status: 403, error: 'Missing permission: ai_order.confirm' };
      }

      const session = db.aiOrderSessions.find((s: any) => s.id === req.params.sessionId);
      if (!session) return { status: 404, error: 'AI Order session not found.' };
      if (session.status === 'Order Confirmed' || session.status === 'Billed') {
        const existingOrder = (db.orders || []).find((o: any) => o.id === session.createdOrderId);
        return { status: 200, session, order: existingOrder, state: buildAiOrderStateBundle(db) };
      }

      const ext = body.extraction || session.extraction;
      const normalizedPhone = normalizeBdPhone(ext.customerPhone || ext.normalizedPhone || '');
      if (!normalizedPhone) return { status: 400, error: 'Customer phone number is required before confirming order.' };
      if (!ext.customerName || !String(ext.customerName).trim()) return { status: 400, error: 'Customer name is required.' };
      if (!ext.deliveryAddress || !String(ext.deliveryAddress).trim()) {
        return { status: 400, error: 'Full delivery address must be confirmed before order creation.' };
      }
      if (!Array.isArray(ext.items) || ext.items.length === 0) {
        return { status: 400, error: 'At least one dress/product item is required.' };
      }

      const now = nowIso();
      const billing = body.billing || calculateAiBillingBreakdown(db, ext);

      // 1. Customer Lookup / Safe Creation (never auto-overwrite different customer name unless explicitly selected)
      let customer = body.selectedCustomerId
        ? (db.customers || []).find((c: any) => String(c.id) === String(body.selectedCustomerId))
        : (db.customers || []).find(
            (c: any) =>
              normalizeBdPhone(c.phone) === normalizedPhone &&
              String(c.name || '').trim().toLowerCase() === String(ext.customerName || '').trim().toLowerCase()
          );

      if (!customer) {
        if (body.allowCreateNewCustomer === false) {
          return { status: 400, error: 'Existing customer mismatch — confirm creating a separate customer record.' };
        }
        if (!Array.isArray(db.customers)) db.customers = [];
        customer = {
          id: Date.now() + Math.floor(Math.random() * 500),
          name: String(ext.customerName).trim(),
          phone: normalizedPhone,
          address: String(ext.deliveryAddress).trim(),
          area: ext.deliveryZone || 'dhaka',
          status: 'Active',
          source: ext.orderSource || 'Facebook Page',
          totalOrders: 0,
          totalSpent: 0,
          createdAt: now,
        };
        db.customers.unshift(customer);
      }

      // Save address record into Custom Dress Saved Addresses for reuse
      if (!Array.isArray(db.customDressCustomerAddresses)) db.customDressCustomerAddresses = [];
      const addrId = uid('cdp-addr');
      db.customDressCustomerAddresses.unshift({
        id: addrId,
        customerId: String(customer.id),
        customerPhone: normalizedPhone,
        normalizedPhone,
        recipientName: String(ext.customerName).trim(),
        recipientPhone: normalizedPhone,
        label: 'Primary',
        fullAddress: String(ext.deliveryAddress).trim(),
        city: ext.deliveryZone === 'dhaka' ? 'Dhaka' : '',
        area: ext.area || ext.deliveryZone,
        deliveryZone: billing.deliveryZone,
        isDefault: true,
        source: 'Order Confirmation',
        confirmedBy: user.name || 'Admin Desk',
        confirmedAt: now,
        usageCount: 1,
        lastUsedAt: now,
      });

      // 2. Create Custom Dress Order inside `db.customDressOrders`
      if (!db.customDressSettings) {
        db.customDressSettings = { orderPrefix: 'ALV-ORD-', nextOrderNumber: 10001, invoicePrefix: 'INV-CDP-', nextInvoiceNumber: 5001 };
      }
      const nextOrdNum = num(db.customDressSettings.nextOrderNumber, 10001);
      const orderCode = `${db.customDressSettings.orderPrefix || 'ALV-ORD-'}${nextOrdNum}`;
      db.customDressSettings.nextOrderNumber = nextOrdNum + 1;

      const cdpItems = ext.items.map((it: any) => {
        const des = (db.customDressDesigns || []).find((d: any) => d.id === it.matchedDesignId);
        const qty = Math.max(1, num(it.quantity, 1));
        const price = Math.max(0, num(it.unitPrice, des?.defaultSellingPrice || 0));
        return {
          id: uid('cdp-item'),
          designId: des?.id || '',
          designCode: des?.designCode || String(it.dressNameOrCode || 'CUSTOM').trim(),
          designName: des?.designName || String(it.dressNameOrCode || 'Custom Dress').trim(),
          category: des?.category || 'Custom Dress',
          referenceImageUrl: des?.imageUrl,
          dressSize: String(it.size || '38'),
          pantSize: it.pantSize || undefined,
          orderedQuantity: qty,
          quantity: qty,
          unitPrice: price,
          lineTotal: qty * price,
          karigorAssignedQty: 0,
          karigorSentQty: 0,
          karigorReceivedQty: 0,
          karigorRejectedQty: 0,
          karigorDamagedQty: 0,
          tailorAssignedQty: 0,
          tailorSentQty: 0,
          tailorReceivedQty: 0,
          tailorRejectedQty: 0,
          tailorDamagedQty: 0,
          qcApprovedQty: 0,
          qcFailedQty: 0,
          qcReworkQty: 0,
          invoicedQty: 0,
          notes: it.notes || undefined,
        };
      });

      const cdpOrder = {
        id: uid('cdp-ord'),
        orderCode,
        orderDate: todayStr(),
        customerId: String(customer.id),
        customerName: String(ext.customerName).trim(),
        customerPhone: normalizedPhone,
        normalizedPhone,
        orderSource: ext.orderSource || 'Facebook Page',
        deliveryAddressId: addrId,
        deliveryAddress: String(ext.deliveryAddress).trim(),
        deliveryCity: ext.deliveryZone === 'dhaka' ? 'Dhaka' : ext.area || '',
        deliveryArea: ext.area || '',
        deliveryZone: billing.deliveryZone,
        addressConfirmed: true,
        items: cdpItems,
        totalQuantity: cdpItems.reduce((s: number, i: any) => s + i.orderedQuantity, 0),
        subtotal: billing.subtotal,
        discountAmount: billing.discountAmount,
        deliveryCharge: billing.deliveryCharge,
        taxAmount: billing.taxAmount,
        grandTotal: billing.grandTotal,
        advanceAmount: billing.advancePaid,
        dueAmount: billing.dueAmount,
        status: 'Pending Production',
        notes: `AI Order Session ${session.id}${ext.deliveryNote ? ` · ${ext.deliveryNote}` : ''}`,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
      };
      if (!Array.isArray(db.customDressOrders)) db.customDressOrders = [];
      db.customDressOrders.unshift(cdpOrder);

      // 3. Create standard ALVINA ERP Order inside `db.orders`
      const mainOrderId = Date.now() + Math.floor(Math.random() * 900);
      const mainOrder = {
        id: mainOrderId,
        orderNumber: orderCode,
        channelType: 'Manual',
        date: todayStr(),
        customer: cdpOrder.customerName,
        customerId: String(customer.id),
        phone: normalizedPhone,
        address: cdpOrder.deliveryAddress,
        district: cdpOrder.deliveryCity,
        deliveryZone: billing.deliveryZone,
        deliveryMethod: 'Courier',
        paymentMethod: billing.dueAmount === 0 ? 'Paid' : 'Cash on Delivery',
        source: ext.orderSource === 'Facebook Page' ? 'Facebook' : ext.orderSource,
        area: billing.deliveryZone,
        items: cdpItems.map((it: any) => ({
          productId: null,
          name: `${it.designName} (${it.designCode})`,
          sku: it.designCode,
          size: it.dressSize,
          price: it.unitPrice,
          qty: it.orderedQuantity,
          image: it.referenceImageUrl,
        })),
        subtotal: billing.subtotal,
        discount: billing.discountAmount,
        charge: billing.deliveryCharge,
        advance: billing.advancePaid,
        total: billing.grandTotal,
        due: billing.dueAmount,
        status: 'Pending',
        invoiceNo: orderCode,
        enteredBy: user.name || 'Admin Desk',
        orderType: 'manual',
        note: cdpOrder.notes,
        createdAt: now,
        updatedAt: now,
      };
      if (!Array.isArray(db.orders)) db.orders = [];
      db.orders.unshift(mainOrder);

      customer.totalOrders = num(customer.totalOrders) + 1;

      // 4. Automatically append matching Dress Code row(s) in Sheet Management Workspace
      let createdSheetRowId: string | undefined;
      let createdSheetTab: string | undefined;
      if (body.syncToSheetTab !== false && db.aiOrderSettings?.syncToSheetWorkspaceOnConfirm !== false) {
        const masterTabs = (db.sheetWorksheets || []).filter(
          (w: any) => w.spreadsheetId === 'sm-book-alvina-master'
        );
        cdpItems.forEach((it: any) => {
          const dc = String(it.designCode || '').trim().toUpperCase();
          const ws =
            masterTabs.find(
              (w: any) =>
                String(w.dressCode || '').toUpperCase() === dc ||
                String(w.title || '').toUpperCase() === dc ||
                (dc && String(w.title || '').toUpperCase().includes(dc))
            ) || masterTabs[0];
          if (ws) {
            const newRowId = uid('sm-row');
            ws.rows.push({
              id: newRowId,
              rowNumber: ws.rows.length + 1,
              cells: {
                col_A: it.referenceImageUrl || '',
                col_B: todayStr(),
                col_C: cdpOrder.customerName,
                col_D: cdpOrder.customerPhone,
                col_E: cdpOrder.deliveryArea || cdpOrder.deliveryZone,
                col_F: it.orderedQuantity,
                col_G: it.dressSize,
                col_H: cdpOrder.orderSource,
                col_I: user.name || 'Admin Desk',
                col_J: [ext.deliveryNote, it.notes, orderCode].filter(Boolean).join(' · '),
              },
              linkedOrderId: cdpOrder.id,
              linkedOrderCode: orderCode,
              source: 'AI Order',
              syncStatus: 'Local Only',
              updatedBy: user.name || 'Admin Desk',
              updatedAt: now,
            });
            createdSheetRowId = newRowId;
            createdSheetTab = ws.title;
          }
        });
      }

      session.extraction = ext;
      session.billing = billing;
      session.status = 'Order Confirmed';
      session.createdOrderId = mainOrderId;
      session.createdOrderNumber = orderCode;
      session.createdCustomDressOrderId = cdpOrder.id;
      session.createdCustomDressOrderCode = orderCode;
      session.createdSheetRowId = createdSheetRowId;
      session.createdSheetTab = createdSheetTab;
      session.updatedAt = now;

      appendAiAudit(
        db,
        session.id,
        'CONFIRM_ORDER',
        user.name || 'Admin Desk',
        `Confirmed Order ${orderCode} (৳${billing.grandTotal}) and synced Sheet Tab "${createdSheetTab || 'None'}"`
      );
      pushServerNotification(db, {
        type: 'order',
        title: `AI Order Confirmed: ${orderCode}`,
        message: `${cdpOrder.customerName} (${normalizedPhone}) — ৳${billing.grandTotal}`,
        linkPage: 'all_orders',
      });

      return { status: 200, session, order: mainOrder, state: buildAiOrderStateBundle(db) };
    });

    res.status(result.status).json(
      result.error ? { error: result.error } : { ok: true, session: result.session, order: result.order, state: result.state }
    );
  });

  // Idempotent Invoice & Automatic Billing Endpoint
  app.post('/api/ai-order/sessions/:sessionId/invoice', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureAiOrderDbShape(db);
      if (!checkPermission(db, user, 'ai_order.billing') && !checkPermission(db, user, 'cdp.billing.generate')) {
        return { status: 403, error: 'Missing permission: ai_order.billing' };
      }

      const session = db.aiOrderSessions.find((s: any) => s.id === req.params.sessionId);
      if (!session) return { status: 404, error: 'AI Order session not found.' };

      if (session.createdInvoiceId) {
        const existingInv = (db.customDressInvoices || []).find((inv: any) => inv.id === session.createdInvoiceId);
        const existingOrd = (db.orders || []).find((o: any) => o.id === session.createdOrderId);
        appendAiAudit(db, session.id, 'DUPLICATE_BLOCKED', user.name || 'Admin Desk', `Prevented duplicate invoice for ${session.createdInvoiceNumber}`);
        return { status: 200, session, invoice: existingInv, order: existingOrd, state: buildAiOrderStateBundle(db) };
      }

      if (!session.createdCustomDressOrderId) {
        return { status: 400, error: 'Confirm the order first before generating the Final Invoice.' };
      }

      const cdpOrder = (db.customDressOrders || []).find((o: any) => o.id === session.createdCustomDressOrderId);
      if (!cdpOrder) return { status: 404, error: 'Linked custom dress order missing.' };

      const billing = body.billing || session.billing || calculateAiBillingBreakdown(db, session.extraction);
      const settings = db.customDressSettings || { invoicePrefix: 'INV-CDP-', nextInvoiceNumber: 5001 };
      const nextInv = num(settings.nextInvoiceNumber, 5001);
      const invoiceNumber = `${settings.invoicePrefix || 'INV-CDP-'}${nextInv}`;
      settings.nextInvoiceNumber = nextInv + 1;
      const now = nowIso();

      const invItems = (cdpOrder.items || []).map((it: any) => {
        it.invoicedQty = it.orderedQuantity;
        return {
          orderItemId: it.id,
          designCode: it.designCode,
          designName: it.designName,
          dressSize: it.dressSize,
          pantSize: it.pantSize,
          billedQuantity: it.orderedQuantity,
          unitPrice: it.unitPrice,
          lineTotal: it.orderedQuantity * it.unitPrice,
        };
      });

      const invoice = {
        id: uid('cdp-inv'),
        invoiceNumber,
        customDressOrderId: cdpOrder.id,
        orderCode: cdpOrder.orderCode,
        linkedMainOrderId: session.createdOrderId,
        linkedMainOrderNumber: cdpOrder.orderCode,
        customerId: cdpOrder.customerId,
        customerName: cdpOrder.customerName,
        customerPhone: cdpOrder.customerPhone,
        deliveryAddress: cdpOrder.deliveryAddress,
        deliveryCity: cdpOrder.deliveryCity,
        deliveryArea: cdpOrder.deliveryArea,
        deliveryZone: billing.deliveryZone,
        items: invItems,
        subtotal: billing.subtotal,
        discountAmount: billing.discountAmount,
        deliveryCharge: billing.deliveryCharge,
        taxAmount: billing.taxAmount,
        grandTotal: billing.grandTotal,
        advancePaid: billing.advancePaid,
        dueAmount: billing.dueAmount,
        status: billing.dueAmount === 0 ? 'Paid' : 'Issued',
        notes: body.notes ? String(body.notes) : 'Generated via AI Order Automatic Billing',
        idempotencyKey: body.idempotencyKey || session.idempotencyKey,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
      };
      if (!Array.isArray(db.customDressInvoices)) db.customDressInvoices = [];
      db.customDressInvoices.unshift(invoice);

      const mainOrder = (db.orders || []).find((o: any) => o.id === session.createdOrderId);
      if (mainOrder) {
        mainOrder.invoiceNo = invoiceNumber;
        mainOrder.subtotal = billing.subtotal;
        mainOrder.discount = billing.discountAmount;
        mainOrder.charge = billing.deliveryCharge;
        mainOrder.advance = billing.advancePaid;
        mainOrder.total = billing.grandTotal;
        mainOrder.due = billing.dueAmount;
        mainOrder.status = 'RTS';
        mainOrder.updatedAt = now;
      }

      session.billing = billing;
      session.status = 'Billed';
      session.createdInvoiceId = invoice.id;
      session.createdInvoiceNumber = invoiceNumber;
      session.updatedAt = now;

      appendAiAudit(
        db,
        session.id,
        'GENERATE_INVOICE',
        user.name || 'Admin Desk',
        `Issued Invoice ${invoiceNumber} (Total ৳${billing.grandTotal}, Due ৳${billing.dueAmount})`
      );

      return { status: 200, session, invoice, order: mainOrder, state: buildAiOrderStateBundle(db) };
    });

    res.status(result.status).json(
      result.error
        ? { error: result.error }
        : { ok: true, session: result.session, invoice: result.invoice, order: result.order, state: result.state }
    );
  });

  app.post('/api/ai-order/settings', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureAiOrderDbShape(db);
      if (!checkPermission(db, user, 'ai_order.billing') && !checkPermission(db, user, 'cdp.settings.manage')) {
        return { status: 403, error: 'Missing permission: ai_order.billing' };
      }
      db.aiOrderSettings = {
        ...DEFAULT_AI_ORDER_SETTINGS,
        ...(db.aiOrderSettings || {}),
        ...body,
        updatedBy: user.name || 'Admin Desk',
        updatedAt: nowIso(),
      };
      appendAiAudit(db, 'settings', 'SETTINGS_UPDATED', user.name || 'Admin Desk', 'Updated AI Order & Automatic Billing policy.');
      return { status: 200, state: buildAiOrderStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });
}
