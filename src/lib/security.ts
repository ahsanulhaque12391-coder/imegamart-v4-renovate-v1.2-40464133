/**
 * Comprehensive security utilities for the application.
 *
 * 1. XSS / Input sanitization
 * 2. CSRF token helpers
 * 3. Rate limiting (client-side throttle)
 * 4. Content Security Policy meta injection
 * 5. Security headers helper for .htaccess
 */

// ── 1. XSS & Input Sanitization ──

const DANGEROUS_TAGS = /<\/?(?:script|iframe|object|embed|form|input|link|style|meta|base|svg|math|template|slot|applet)[^>]*>/gi;
const EVENT_ATTRS = /\s*on\w+\s*=\s*["'][^"']*["']/gi;
const JAVASCRIPT_URI = /javascript\s*:/gi;
const DATA_URI = /data\s*:\s*text\/html/gi;

/** Strip dangerous HTML from a string */
export function sanitizeHTML(input: string): string {
  if (!input) return '';
  return input
    .replace(DANGEROUS_TAGS, '')
    .replace(EVENT_ATTRS, '')
    .replace(JAVASCRIPT_URI, '')
    .replace(DATA_URI, '');
}

/** Escape HTML entities to prevent injection in text content */
export function escapeHTML(str: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return str.replace(/[&<>"']/g, c => map[c] || c);
}

/** Validate and sanitize a URL — only allow http(s) */
export function sanitizeURL(url: string): string {
  try {
    const u = new URL(url, window.location.origin);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    return u.href;
  } catch {
    return '';
  }
}

/** Sanitize phone number — only digits, optional leading + */
export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '').slice(0, 15);
}

/** Sanitize email */
export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 255);
}

// ── 2. CSRF Token ──

let _csrfToken: string | null = null;

export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  _csrfToken = Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem('csrf_token', _csrfToken);
  return _csrfToken;
}

export function getCSRFToken(): string {
  if (_csrfToken) return _csrfToken;
  const stored = sessionStorage.getItem('csrf_token');
  if (stored) { _csrfToken = stored; return stored; }
  return generateCSRFToken();
}

export function validateCSRFToken(token: string): boolean {
  return token === getCSRFToken();
}

// ── 3. Client-side Rate Limiting ──

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

/**
 * Check if an action is rate-limited.
 * @returns true if BLOCKED (rate limit exceeded)
 */
export function isRateLimited(
  key: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  entry.count++;
  if (entry.count > maxAttempts) return true;
  return false;
}

// ── 4. Content Security Policy ──

export function injectCSPMeta(): void {
  if (typeof document === 'undefined') return;
  if (document.querySelector('meta[http-equiv="Content-Security-Policy"]')) return;

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://static.cloudflareinsights.com https://cdn.jsdelivr.net",
    "script-src-elem 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://static.cloudflareinsights.com https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: https: blob:",
    "font-src 'self' https://fonts.gstatic.com data:",
    "connect-src 'self' https: wss:",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://tokenized-sandbox.bka.sh https://tokenized.pay.bka.sh",
    "media-src 'self' https: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://tokenized.pay.bka.sh",
  ].join('; ');

  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = csp;
  document.head.prepend(meta);
}

// ── 5. Security Headers (.htaccess) ──

export const SECURITY_HEADERS_HTACCESS = `
# ── Security Headers ──
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set X-XSS-Protection "1; mode=block"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
</IfModule>
`;

// ── 6. Session Fingerprinting (detect session hijacking) ──

export function getSessionFingerprint(): string {
  const data = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join('|');

  // Simple hash
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

// ── 7. Input length validation ──

export function validateInputLength(
  value: string,
  min: number,
  max: number,
): { valid: boolean; error?: string } {
  if (value.length < min) return { valid: false, error: `সর্বনিম্ন ${min} অক্ষর প্রয়োজন` };
  if (value.length > max) return { valid: false, error: `সর্বোচ্চ ${max} অক্ষর অনুমতি` };
  return { valid: true };
}

// ── 8. Honeypot field check (anti-bot) ──

export function isHoneypotFilled(value: string): boolean {
  return value.trim().length > 0;
}