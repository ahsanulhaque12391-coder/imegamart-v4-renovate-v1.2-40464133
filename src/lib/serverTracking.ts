/**
 * Server-side tracking bridge with retry queue.
 * Sends event data ONLY to backend PHP endpoints.
 * Tokens are read server-side — NEVER sent from browser.
 */
import { getTrackingConfig } from '@/lib/trackingConfig';

const API_BASE = import.meta.env.VITE_API_URL || '';
const MAX_RETRIES = 2;
const RETRY_DELAY = 3000;

interface ServerEventPayload {
  event_name: string;
  event_id: string;
  event_time: number;
  user_data: {
    email?: string;
    phone?: string;
    client_user_agent?: string;
    fbc?: string;
    fbp?: string;
    external_id?: string;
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

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : undefined;
}

/** Normalize phone: strip leading +88 or 88, then prepend +88 */
function normalizePhone(raw?: string): string | undefined {
  if (!raw) return undefined;
  let digits = raw.replace(/[^0-9]/g, '');
  digits = digits.replace(/^88/, '');
  return '+88' + digits;
}

/** Get logged-in customer ID for cross-device matching */
function getExternalId(): string | undefined {
  try {
    const token = localStorage.getItem('customer_token');
    if (!token) return undefined;
    // Decode JWT payload to get customer ID
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id ? String(payload.id) : undefined;
  } catch {
    return undefined;
  }
}

function buildUserData(userData?: { name?: string; phone?: string; email?: string }): ServerEventPayload['user_data'] {
  return {
    email: userData?.email?.trim().toLowerCase() || undefined,
    phone: normalizePhone(userData?.phone),
    client_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    fbc: getCookie('_fbc'),
    fbp: getCookie('_fbp'),
    external_id: getExternalId(),
  };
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

  // NO tokens sent — PHP reads them from DB
  if (import.meta.env.DEV) {
    console.log(`%c[CAPI → ${platform}] ${payload.event_name}`, 'color:#ec4899;font-weight:bold', payload);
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

export function sendFacebookCAPI(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string }, customData?: ServerEventPayload['custom_data']) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;

  const payload: ServerEventPayload = {
    event_name: eventName,
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    user_data: buildUserData(userData),
    custom_data: customData ? { ...customData, currency: customData.currency || 'BDT' } : undefined,
    page_url: typeof window !== 'undefined' ? window.location.href : undefined,
  };

  sendServerEvent('facebook', payload);
}

export function sendTikTokCAPI(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string }, customData?: ServerEventPayload['custom_data']) {
  const config = getTrackingConfig();
  if (!config.tiktokPixelEnabled || !config.tiktokPixelId) return;

  const payload: ServerEventPayload = {
    event_name: eventName,
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    user_data: buildUserData(userData),
    custom_data: customData ? { ...customData, currency: customData.currency || 'BDT' } : undefined,
    page_url: typeof window !== 'undefined' ? window.location.href : undefined,
  };

  sendServerEvent('tiktok', payload);
}

/** Fire both CAPI endpoints for a given event */
export function sendServerSideEvent(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string }, customData?: ServerEventPayload['custom_data']) {
  sendFacebookCAPI(eventName, eventId, userData, customData);
  sendTikTokCAPI(eventName, eventId, userData, customData);
}
