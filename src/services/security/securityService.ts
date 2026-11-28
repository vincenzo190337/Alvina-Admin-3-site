/**
 * ALVINA ERP & CMS - SECURITY & SANITIZATION SERVICE
 * Protects forms and page builders against XSS, unsafe CSS, malicious URLs, CSRF, and file upload abuse.
 */

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

let cachedCsrfToken: string | null = null;

/**
 * Strips arbitrary <script>, event handlers (onclick, onerror...), javascript: URIs,
 * and dangerous embeds unless explicitly permitted for a Super Admin custom-code block.
 */
export function sanitizeHtml(input: string, allowTrustedDeveloperTags = false): string {
  if (!input || typeof input !== 'string') return '';
  let out = input;

  // Always strip null bytes
  out = out.replace(/\0/g, '');

  // Strip script, iframe, object, embed, meta, link tags
  out = out.replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '');
  out = out.replace(/<\s*\/?\s*(script|iframe|object|embed|applet|base|meta|link|form)[^>]*>/gi, '');

  if (!allowTrustedDeveloperTags) {
    // Strip inline event handlers like onclick="..." onerror=...
    out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    // Strip javascript: / vbscript: / data:text/html protocols inside attributes
    out = out.replace(/(href|src|action|formaction)\s*=\s*(['"]?)\s*(javascript|vbscript|data:text\/html):[^'">\s]*\2/gi, '$1="#"');
  }

  return out;
}

/**
 * Sanitizes custom CSS snippets against expression(), @import, -moz-binding, behavior:, and javascript: URLs.
 */
export function sanitizeCss(css: string): string {
  if (!css || typeof css !== 'string') return '';
  return css
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/behavior\s*:[^;]*;?/gi, '')
    .replace(/-moz-binding\s*:[^;]*;?/gi, '')
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text\/html):[^)]*\)/gi, 'url(#)');
}

/**
 * Sanitizes anchor/button destination URLs to prevent XSS URI schemes.
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  const lower = trimmed.toLowerCase().replace(/[\s\u0000-\u001f]+/g, '');
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return '#';
  }
  return trimmed;
}

/**
 * Strict validation against file upload abuse (type, extension, and size checks).
 */
export function validateSafeImageUpload(file: File): { valid: boolean; error?: string } {
  if (!file) return { valid: false, error: 'No file selected.' };
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return {
      valid: false,
      error: `Unsafe file extension (.${ext}). Only JPG, JPEG, PNG, and WebP images are permitted.`,
    };
  }
  if (!ALLOWED_IMAGE_MIME.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Invalid MIME type (${file.type || 'unknown'}). Upload rejected for security.`,
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `File exceeds the 8MB maximum upload limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
    };
  }
  return { valid: true };
}

/**
 * Fetches or generates a CSRF protection token for mutating API requests.
 */
export async function getCsrfToken(): Promise<string> {
  if (cachedCsrfToken) return cachedCsrfToken;
  try {
    const res = await fetch('/api/security/csrf', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      if (data?.csrfToken) {
        cachedCsrfToken = data.csrfToken;
        return cachedCsrfToken!;
      }
    }
  } catch {
    // Fallback client token if offline
  }
  const fallback =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `csrf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  cachedCsrfToken = fallback;
  return fallback;
}

export function resetCsrfToken(): void {
  cachedCsrfToken = null;
}
