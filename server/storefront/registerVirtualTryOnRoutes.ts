import fs from 'fs';
import path from 'path';
import type express from 'express';
import { GoogleGenAI } from '@google/genai';

const TRYON_MODEL = 'gemini-3.1-flash-lite-image';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const TEMP_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours auto-expiry
const MAX_SAVED_PHOTOS_PER_CUSTOMER = 12;
const EST_COST_PER_TRYON_USD = 0.02;

export interface TryOnServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(mutator: (db: any) => T | Promise<T>) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (value: any, allowRichHtml?: boolean) => any;
  extractClientIp: (req: express.Request) => string;
  resolveAuthenticatedCustomer: (req: express.Request, db: any) => any | null;
}

const ipRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkTryOnRateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = ipRateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    ipRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

export function ensureVirtualTryOnDbShape(db: any): boolean {
  let mutated = false;
  if (!Array.isArray(db.customerSavedPhotos)) {
    db.customerSavedPhotos = [];
    mutated = true;
  }
  if (!Array.isArray(db.aiTryOnLogs)) {
    db.aiTryOnLogs = [];
    mutated = true;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (!db.aiTryOnMetrics || typeof db.aiTryOnMetrics !== 'object') {
    db.aiTryOnMetrics = {
      totalCalls: 0,
      successCount: 0,
      errorCount: 0,
      estimatedCostUsd: 0,
      dailyQuotaLimit: 100,
      callsToday: 0,
      quotaDate: today,
    };
    mutated = true;
  } else if (db.aiTryOnMetrics.quotaDate !== today) {
    db.aiTryOnMetrics.quotaDate = today;
    db.aiTryOnMetrics.callsToday = 0;
    mutated = true;
  }
  return mutated;
}

export function purgeExpiredTryOnPhotos(db: any): number {
  ensureVirtualTryOnDbShape(db);
  const now = Date.now();
  const before = db.customerSavedPhotos.length;
  db.customerSavedPhotos = db.customerSavedPhotos.filter((item: any) => {
    if (item?.savedToAccount === true && item?.consentConfirmed === true) {
      return true;
    }
    const expMs = item?.expiresAt ? Date.parse(item.expiresAt) : 0;
    return expMs > now;
  });
  return before - db.customerSavedPhotos.length;
}

function parseDataUrlImage(dataUrl: string): { mimeType: string; base64: string; bytes: number } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec((dataUrl || '').trim());
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64 = match[2].replace(/\s+/g, '');
  const bytes = Buffer.byteLength(base64, 'base64');
  return { mimeType, base64, bytes };
}

function isDressProduct(product: any): boolean {
  if (!product) return false;
  const division = String(product.productDivision || '').trim().toLowerCase();
  const dept = String(product.mainDepartment || '').trim().toLowerCase();
  const cat = String(product.category || '').trim().toLowerCase();
  if (
    division === 'skincare' ||
    division === 'beauty' ||
    division === 'beauty parlour' ||
    dept === 'skincare' ||
    dept.includes('beauty') ||
    cat.includes('skincare') ||
    cat.includes('serum') ||
    cat.includes('cleanser') ||
    cat.includes('moisturizer') ||
    cat.includes('sunscreen')
  ) {
    return false;
  }
  return true;
}

async function resolveDressReferencePart(imageUrl?: string): Promise<{ inlineData: { mimeType: string; data: string } } | null> {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  if (imageUrl.startsWith('data:image/')) {
    const parsed = parseDataUrlImage(imageUrl);
    if (parsed && parsed.bytes <= MAX_UPLOAD_BYTES) {
      return { inlineData: { mimeType: parsed.mimeType, data: parsed.base64 } };
    }
    return null;
  }
  if (imageUrl.startsWith('/src/assets/') || imageUrl.startsWith('./src/assets/')) {
    const rel = imageUrl.replace(/^\.?\//, '');
    const abs = path.resolve(process.cwd(), rel);
    if (abs.startsWith(path.resolve(process.cwd(), 'src', 'assets')) && fs.existsSync(abs)) {
      try {
        const buf = fs.readFileSync(abs);
        if (buf.byteLength <= MAX_UPLOAD_BYTES) {
          const ext = path.extname(abs).toLowerCase();
          const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          return { inlineData: { mimeType, data: buf.toString('base64') } };
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function registerVirtualTryOnRoutes(app: express.Express, deps: TryOnServerDeps): void {
  const {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    resolveAuthenticatedCustomer,
  } = deps;

  app.post(['/api/storefront/tryon/generate', '/api/v1/storefront/tryon/generate'], async (req, res) => {
    const ip = extractClientIp(req);
    if (!checkTryOnRateLimit(`tryon:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many virtual try-on requests. Please wait a minute and try again.' });
      return;
    }

    const body = sanitizeDeep(req.body || {}, false);
    const productIdNum = Number(body.productId);
    const consentProcessing = body.consentProcessing === true;
    const saveToAccount = body.saveToAccount === true;
    const saveConsentConfirmed = body.saveConsentConfirmed === true;
    const rawImage = String(body.imageBase64 || '').trim();

    if (!consentProcessing) {
      res.status(400).json({ error: 'Please confirm AI photo processing consent before continuing.' });
      return;
    }

    if (!Number.isFinite(productIdNum) || productIdNum <= 0) {
      res.status(400).json({ error: 'A valid dress product is required.' });
      return;
    }

    const parsedImage = parseDataUrlImage(rawImage);
    if (!parsedImage) {
      res.status(400).json({ error: 'Please upload a valid JPG, PNG, or WebP photo.' });
      return;
    }
    if (parsedImage.bytes === 0 || parsedImage.bytes > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Photo size must be under 5 MB.' });
      return;
    }

    const dbSnapshot = await readDb();
    ensureVirtualTryOnDbShape(dbSnapshot);

    const product = (dbSnapshot.products || []).find(
      (p: any) => Number(p.id) === productIdNum && !p.deletedAt,
    );
    if (!product) {
      res.status(404).json({ error: 'Selected dress was not found in the catalog.' });
      return;
    }
    if (!isDressProduct(product)) {
      res.status(400).json({ error: 'Virtual Try-On is exclusively available for Dress products.' });
      return;
    }

    const metrics = dbSnapshot.aiTryOnMetrics || {};
    const quotaLimit = Math.max(1, Number(metrics.dailyQuotaLimit || 100));
    if (Number(metrics.callsToday || 0) >= quotaLimit) {
      res.status(429).json({
        error: 'Daily Virtual Try-On capacity reached. Please try again tomorrow.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Virtual Try-On service is not configured yet on this server. Please check Settings > Secrets.',
      });
      return;
    }

    const authenticatedCustomer = resolveAuthenticatedCustomer(req, dbSnapshot);
    if (saveToAccount && (!authenticatedCustomer || !saveConsentConfirmed)) {
      res.status(401).json({
        error: 'Please sign in and confirm account storage consent to save try-on photos.',
      });
      return;
    }

    const startedAt = Date.now();
    const abortCtrl = new AbortController();
    const timeoutId = setTimeout(() => abortCtrl.abort(), 45_000);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const userPart = {
        inlineData: {
          mimeType: parsedImage.mimeType,
          data: parsedImage.base64,
        },
      };
      const dressPart = await resolveDressReferencePart(product.image);

      const promptText = [
        `Perform a photorealistic virtual dress try-on edit.`,
        `Keep the person's face, skin tone, hair, pose, body proportions, and background completely faithful to the uploaded portrait photo.`,
        `Dress them naturally in the ALVINA women's outfit "${product.name}" (category: ${product.category || 'Women Dress'}, color: ${product.color || 'matching garment'}, fabric: ${product.fabric || 'cotton/organza/silk'}).`,
        `Preserve realistic garment drape, folds, lighting consistency, and modest boutique tailoring.`,
        `Output ONLY the final dressed portrait image without text overlays or watermarks.`,
      ].join(' ');

      const parts: any[] = dressPart
        ? [userPart, dressPart, { text: promptText }]
        : [userPart, { text: promptText }];

      const response = await ai.models.generateContent({
        model: TRYON_MODEL,
        contents: { parts },
        config: {
          abortSignal: abortCtrl.signal,
        },
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - startedAt;

      const candidateParts = response?.candidates?.[0]?.content?.parts ?? [];
      const imgPart = candidateParts.find((pt: any) => !pt?.thought && pt?.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        await withTransaction((txDb) => {
          ensureVirtualTryOnDbShape(txDb);
          txDb.aiTryOnMetrics.totalCalls += 1;
          txDb.aiTryOnMetrics.callsToday += 1;
          txDb.aiTryOnMetrics.errorCount += 1;
          txDb.aiTryOnMetrics.lastCallAt = new Date().toISOString();
          txDb.aiTryOnMetrics.lastError = 'No image part returned from Gemini.';
          txDb.aiTryOnLogs.unshift({
            id: `tryon-${Date.now()}`,
            productId: productIdNum,
            productName: product.name,
            customerId: authenticatedCustomer?.id,
            status: 'Failed',
            latencyMs,
            model: TRYON_MODEL,
            errorMessage: 'No image returned by model.',
            createdAt: new Date().toISOString(),
          });
          txDb.aiTryOnLogs = txDb.aiTryOnLogs.slice(0, 200);
        });
        res.status(502).json({ error: 'Unable to generate a try-on preview from this photo. Please try a clearer portrait.' });
        return;
      }

      const outMime = imgPart.inlineData.mimeType || 'image/png';
      const resultImageDataUrl = `data:${outMime};base64,${imgPart.inlineData.data}`;
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + TEMP_TTL_MS).toISOString();

      let savedPhotoId: string | undefined;

      await withTransaction((txDb) => {
        ensureVirtualTryOnDbShape(txDb);
        purgeExpiredTryOnPhotos(txDb);

        txDb.aiTryOnMetrics.totalCalls += 1;
        txDb.aiTryOnMetrics.callsToday += 1;
        txDb.aiTryOnMetrics.successCount += 1;
        txDb.aiTryOnMetrics.estimatedCostUsd = Number(
          (Number(txDb.aiTryOnMetrics.estimatedCostUsd || 0) + EST_COST_PER_TRYON_USD).toFixed(4),
        );
        txDb.aiTryOnMetrics.lastCallAt = nowIso;

        txDb.aiTryOnLogs.unshift({
          id: `tryon-${Date.now()}`,
          productId: productIdNum,
          productName: product.name,
          customerId: authenticatedCustomer?.id,
          status: 'Success',
          latencyMs,
          model: TRYON_MODEL,
          createdAt: nowIso,
        });
        txDb.aiTryOnLogs = txDb.aiTryOnLogs.slice(0, 200);

        if (authenticatedCustomer && saveToAccount && saveConsentConfirmed) {
          savedPhotoId = `vto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const newSaved = {
            id: savedPhotoId,
            customerId: String(authenticatedCustomer.id),
            productId: productIdNum,
            productName: product.name,
            resultImageDataUrl,
            savedToAccount: true,
            consentConfirmed: true,
            createdAt: nowIso,
          };
          txDb.customerSavedPhotos.unshift(newSaved);
          // Cap saved items per customer to prevent unbounded JSON growth
          let perCustCount = 0;
          txDb.customerSavedPhotos = txDb.customerSavedPhotos.filter((entry: any) => {
            if (String(entry.customerId) !== String(authenticatedCustomer.id)) return true;
            perCustCount += 1;
            return perCustCount <= MAX_SAVED_PHOTOS_PER_CUSTOMER;
          });
        }
      });

      res.json({
        ok: true,
        resultImageDataUrl,
        savedPhotoId,
        expiresAt,
        disclaimer:
          'AI preview is for visual style reference only. Actual drape, embroidery scale, and fit depend on your chosen size (36–56) and measurements.',
      });
    } catch (err: any) {
      clearTimeout(timeoutId);
      const latencyMs = Date.now() - startedAt;
      const rawMessage = String(err?.message || 'Virtual Try-On request failed');
      const isTimeout = err?.name === 'AbortError' || rawMessage.toLowerCase().includes('abort');
      const statusCode =
        isTimeout
          ? 504
          : rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
            ? 429
            : rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')
              ? 503
              : 500;

      const userFacingError = isTimeout
        ? 'Virtual Try-On timed out. Please try again with a smaller portrait.'
        : statusCode === 429
          ? 'AI image quota temporarily exceeded. Please verify billing/quota in Settings > Secrets or retry shortly.'
          : statusCode === 503
            ? 'Gemini API key permission required for image generation. Please check Settings > Secrets.'
            : 'Virtual Try-On could not complete right now. Please try another photo.';

      await withTransaction((txDb) => {
        ensureVirtualTryOnDbShape(txDb);
        txDb.aiTryOnMetrics.totalCalls += 1;
        txDb.aiTryOnMetrics.callsToday += 1;
        txDb.aiTryOnMetrics.errorCount += 1;
        txDb.aiTryOnMetrics.lastCallAt = new Date().toISOString();
        txDb.aiTryOnMetrics.lastError = rawMessage.slice(0, 250);
        txDb.aiTryOnLogs.unshift({
          id: `tryon-${Date.now()}`,
          productId: productIdNum,
          productName: product.name,
          customerId: authenticatedCustomer?.id,
          status: 'Failed',
          latencyMs,
          model: TRYON_MODEL,
          errorMessage: rawMessage.slice(0, 200),
          createdAt: new Date().toISOString(),
        });
        txDb.aiTryOnLogs = txDb.aiTryOnLogs.slice(0, 200);
      });

      res.status(statusCode).json({ error: userFacingError });
    }
  });

  app.get(['/api/storefront/tryon/my-photos', '/api/v1/storefront/tryon/my-photos'], async (req, res) => {
    const db = await readDb();
    ensureVirtualTryOnDbShape(db);
    const customer = resolveAuthenticatedCustomer(req, db);
    if (!customer) {
      res.status(401).json({ error: 'Customer authentication required to view saved try-on photos.' });
      return;
    }
    const items = (db.customerSavedPhotos || []).filter(
      (p: any) =>
        String(p.customerId) === String(customer.id) &&
        p.savedToAccount === true &&
        p.consentConfirmed === true,
    );
    res.json({ ok: true, photos: items });
  });

  app.get(['/api/storefront/tryon/photo/:id', '/api/v1/storefront/tryon/photo/:id'], async (req, res) => {
    const db = await readDb();
    ensureVirtualTryOnDbShape(db);
    const customer = resolveAuthenticatedCustomer(req, db);
    if (!customer) {
      res.status(401).json({ error: 'Customer authentication required.' });
      return;
    }
    const photo = (db.customerSavedPhotos || []).find((p: any) => String(p.id) === String(req.params.id));
    if (!photo) {
      res.status(404).json({ error: 'Saved try-on photo not found.' });
      return;
    }
    if (String(photo.customerId) !== String(customer.id)) {
      res.status(403).json({ error: 'Access denied: This saved photo belongs to another account.' });
      return;
    }
    res.json({ ok: true, photo });
  });

  app.delete(['/api/storefront/tryon/photo/:id', '/api/v1/storefront/tryon/photo/:id'], async (req, res) => {
    const dbSnapshot = await readDb();
    ensureVirtualTryOnDbShape(dbSnapshot);
    const customer = resolveAuthenticatedCustomer(req, dbSnapshot);
    if (!customer) {
      res.status(401).json({ error: 'Customer authentication required.' });
      return;
    }
    const outcome = await withTransaction((txDb) => {
      ensureVirtualTryOnDbShape(txDb);
      const idx = (txDb.customerSavedPhotos || []).findIndex((p: any) => String(p.id) === String(req.params.id));
      if (idx < 0) return { status: 404, error: 'Saved photo not found.' };
      if (String(txDb.customerSavedPhotos[idx].customerId) !== String(customer.id)) {
        return { status: 403, error: 'Cannot delete another customer photo.' };
      }
      txDb.customerSavedPhotos.splice(idx, 1);
      return { status: 200 };
    });
    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/integrations/ai-tryon-status', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    ensureVirtualTryOnDbShape(db);
    res.json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
      model: TRYON_MODEL,
      metrics: db.aiTryOnMetrics,
      recentLogs: (db.aiTryOnLogs || []).slice(0, 25),
      savedPhotoCount: (db.customerSavedPhotos || []).length,
    });
  });

  app.post('/api/integrations/ai-tryon-settings', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { dailyQuotaLimit } = req.body || {};
    const parsedLimit = Math.max(1, Math.min(10000, Number(dailyQuotaLimit || 100)));
    const updated = await withTransaction((db) => {
      ensureVirtualTryOnDbShape(db);
      db.aiTryOnMetrics.dailyQuotaLimit = parsedLimit;
      db.auditLogs.unshift({
        id: `srv-vto-cfg-${Date.now()}`,
        entityType: 'integration',
        entityId: 'ai_virtual_tryon',
        action: 'UPDATE',
        userName: authUser.name,
        role: authUser.role,
        details: `Updated AI Virtual Try-On daily quota limit to ${parsedLimit}`,
        timestamp: new Date().toISOString(),
      });
      return db.aiTryOnMetrics;
    });
    res.json({ ok: true, metrics: updated });
  });
}
