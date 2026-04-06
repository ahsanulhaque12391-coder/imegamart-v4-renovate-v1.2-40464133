/**
 * Server-side tracking bridge with retry queue.
 * Sends events to backend PHP endpoints which forward to Facebook CAPI & TikTok Events API.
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
    client_ip_address?: string;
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
  };
  page_url?: string;
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function buildUserData(userData?: { name?: string; phone?: string; email?: string }): ServerEventPayload['user_data'] {
  return {
    email: userData?.email?.trim().toLowerCase(),
    phone: userData?.phone ? '+88' + userData.phone.replace(/[^0-9]/g, '') : undefined,
    client_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    fbc: getCookie('_fbc'),
    fbp: getCookie('_fbp'),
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
  try {
    const config = getTrackingConfig();
    const body: Record<string, any> = { ...payload };

    if (platform === 'facebook') {
      body.pixel_id = config.fbPixelId;
      body.access_token = config.fbAccessToken;
      if (config.fbTestEventCode) {
        body.test_event_code = config.fbTestEventCode;
      }
    } else {
      body.pixel_id = config.tiktokPixelId;
      body.access_token = config.tiktokAccessToken;
    }

    const res = await fetch(`${API_BASE}/api/track/${platform}.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    });

    if (!res.ok) {
      // Queue for retry
      retryQueue.push({ platform, body, retries: 0 });
      if (!retryTimer) retryTimer = setTimeout(processRetryQueue, RETRY_DELAY);
    }
  } catch {
    // Queue for retry on network failure
    const config = getTrackingConfig();
    const body: Record<string, any> = { ...payload };
    if (platform === 'facebook') {
      body.pixel_id = config.fbPixelId;
      body.access_token = config.fbAccessToken;
    } else {
      body.pixel_id = config.tiktokPixelId;
      body.access_token = config.tiktokAccessToken;
    }
    retryQueue.push({ platform, body, retries: 0 });
    if (!retryTimer) retryTimer = setTimeout(processRetryQueue, RETRY_DELAY);
  }
}

export function sendFacebookCAPI(eventName: string, eventId: string, userData?: { name?: string; phone?: string; email?: string }, customData?: ServerEventPayload['custom_data']) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId || !config.fbAccessToken) return;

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
  if (!config.tiktokPixelEnabled || !config.tiktokPixelId || !config.tiktokAccessToken) return;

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
