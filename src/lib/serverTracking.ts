/**
 * Server-side tracking bridge with retry queue.
 * Sends event data ONLY to backend PHP endpoints.
 * Tokens are read server-side — NEVER sent from browser.
 * Includes SHA256 hashing, first-party cookies, deduplication, and advanced matching.
 */
import { getTrackingConfig } from '@/lib/trackingConfig';
import {
  isDuplicateEvent,
  isValidEventId,
  getFirstPartyCookie,
  getFbc,
  getFbp,
  getTtclid,
  sha256,
} from '@/lib/trackingUtils';

const API_BASE = import.meta.env.VITE_API_URL || '';
const MAX_RETRIES = 2;
const RETRY_DELAY = 3000;

interface ServerEventPayload {
  event_name: string;
  event_id: string;
  event_time: number;
  user_data: {
    em?: string; // SHA256 hashed email
    ph?: string; // SHA256 hashed phone
    fn?: string; // SHA256 hashed first name
    ln?: string; // SHA256 hashed last name
    ct?: string; // SHA256 hashed city
    country?: string;
    client_user_agent?: string;
    fbc?: string;
    fbp?: string;
    external_id?: string;
    fpc_id?: string; // first-party cookie
    ttclid?: string;
  };
  custom_data?: {
    value?: number;
    currency?: string;
    content_ids?: string[];
    contents?: { id: string; quantity: number; item_price?: number }[];
    order_id?: string;
    num_items?: number;
    search_string?: string;
  };
  page_url?: string;
}

/** Normalize phone: strip leading +88 or 88, then prepend 88 (no plus for hashing) */
function normalizePhone(raw?: string): string | undefined {
  if (!raw) return undefined;
  let digits = raw.replace(/[^0-9]/g, '');
  digits = digits.replace(/^88/, '');
  return '88' + digits;
}

/** Get logged-in customer ID for cross-device matching */
function getExternalId(): string | undefined {
  try {
    const token = localStorage.getItem('customer_token');
    if (!token) return undefined;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id ? String(payload.id) : undefined;
  } catch {
    return undefined;
  }
}

async function buildUserData(userData?: { name?: string; phone?: string; email?: string; district?: string }): Promise<ServerEventPayload['user_data']> {
  const result: ServerEventPayload['user_data'] = {
    client_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    fbc: getFbc(),
    fbp: getFbp(),
    external_id: getExternalId(),
    fpc_id: getFirstPartyCookie(),
    ttclid: getTtclid(),
  };

  // SHA256 hash PII client-side (PHP will also hash, but pre-hashing improves match quality)
  if (userData?.email) {
    result.em = await sha256(userData.email.trim().toLowerCase());
  }
  if (userData?.phone) {
    const normalized = normalizePhone(userData.phone);
    if (normalized) result.ph = await sha256(normalized);
  }
  if (userData?.name) {
    const parts = userData.name.trim().split(/\s+/);
    if (parts[0]) result.fn = await sha256(parts[0].toLowerCase());
    if (parts.length > 1) result.ln = await sha256(parts.slice(1).join(' ').toLowerCase());
  }
  if (userData?.district) {
    result.ct = await sha256(userData.district.trim().toLowerCase());
  }
  result.country = 'BD';

  return result;
}

// ── Retry queue ──
const retryQueue: { platform: 'facebook' | 'tiktok'; body: Record<string, any>; retries: number }[] = [];
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function processRetryQueue() {
  retryTimer = null;
  const batch = retryQueue.splice(0, 5);
  batch.forEach(async (item) => {
    try {
      const res = await fetch(`${API_BASE}/api/track/${item.platform}.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.body),
        keepalive: true,
      });
      if (!res.ok && item.retries < MAX_RETRIES) {
        retryQueue.push({ ...item, retries: item.retries + 1 });
      }
    } catch {
      if (item.retries < MAX_RETRIES) {
        retryQueue.push({ ...item, retries: item.retries + 1 });
      }
    }
  });
  if (retryQueue.length > 0 && !retryTimer) {
    retryTimer = setTimeout(processRetryQueue, RETRY_DELAY);
  }
}

async function sendServerEvent(platform: 'facebook' | 'tiktok', payload: ServerEventPayload) {
  const body: Record<string, any> = { ...payload };

  if (import.meta.env.DEV) {
    console.log(`%c[CAPI → ${platform}] ${payload.event_name}`, 'color:#ec4899;font-weight:bold', {
      event_id: payload.event_id,
      user_data: '(hashed)',
      custom_data: payload.custom_data,
    });
  }

  try {
    const res = await fetch(`${API_BASE}/api/track/${platform}.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    });

    if (!res.ok) {
      retryQueue.push({ platform, body, retries: 0 });
      if (!retryTimer) retryTimer = setTimeout(processRetryQueue, RETRY_DELAY);
    }
  } catch {
    retryQueue.push({ platform, body, retries: 0 });
    if (!retryTimer) retryTimer = setTimeout(processRetryQueue, RETRY_DELAY);
  }
}

export async function sendFacebookCAPI(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string; district?: string }, customData?: ServerEventPayload['custom_data']) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;

  // Deduplication: skip if same event+id already sent
  if (isDuplicateEvent(`fb:${eventName}`, eventId)) return;
  if (!isValidEventId(eventId)) return;

  const payload: ServerEventPayload = {
    event_name: eventName,
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    user_data: await buildUserData(userData),
    custom_data: customData ? { ...customData, currency: customData.currency || 'BDT' } : undefined,
    page_url: typeof window !== 'undefined' ? window.location.href : undefined,
  };

  sendServerEvent('facebook', payload);
}

export async function sendTikTokCAPI(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string; district?: string }, customData?: ServerEventPayload['custom_data']) {
  const config = getTrackingConfig();
  if (!config.tiktokPixelEnabled || !config.tiktokPixelId) return;

  if (isDuplicateEvent(`tt:${eventName}`, eventId)) return;
  if (!isValidEventId(eventId)) return;

  const payload: ServerEventPayload = {
    event_name: eventName,
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    user_data: await buildUserData(userData),
    custom_data: customData ? { ...customData, currency: customData.currency || 'BDT' } : undefined,
    page_url: typeof window !== 'undefined' ? window.location.href : undefined,
  };

  sendServerEvent('tiktok', payload);
}

/** Fire both CAPI endpoints for a given event */
export function sendServerSideEvent(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string; district?: string }, customData?: ServerEventPayload['custom_data']) {
  sendFacebookCAPI(eventName, eventId, userData, customData);
  sendTikTokCAPI(eventName, eventId, userData, customData);
}
