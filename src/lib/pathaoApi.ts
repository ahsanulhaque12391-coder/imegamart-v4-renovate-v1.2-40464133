import { getCourierConfig } from './courierConfig';

const TOKEN_KEY = 'imegamart_pathao_token';

interface PathaoToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

function getStoredToken(): PathaoToken | null {
  try {
    const data = localStorage.getItem(TOKEN_KEY);
    if (!data) return null;
    return JSON.parse(data);
  } catch { return null; }
}

function storeToken(token: PathaoToken) {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
}

export async function getPathaoToken(): Promise<string> {
  const stored = getStoredToken();
  if (stored && Date.now() < stored.expiresAt) {
    return stored.accessToken;
  }

  const config = getCourierConfig().pathao;
  if (!config.clientId || !config.clientSecret) {
    throw new Error('Pathao credentials not configured');
  }

  const res = await fetch(`${config.baseUrl}/issue-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      username: config.username,
      password: config.password,
      grant_type: 'password',
    }),
  });

  if (!res.ok) throw new Error(`Pathao auth failed: ${res.status}`);
  const data = await res.json();

  const token: PathaoToken = {
    accessToken: data.token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  };
  storeToken(token);
  return token.accessToken;
}

async function pathaoFetch(endpoint: string, options: RequestInit = {}) {
  const config = getCourierConfig().pathao;
  const token = await getPathaoToken();
  const res = await fetch(`${config.baseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Pathao API error ${res.status}: ${err}`);
  }
  return res.json();
}

// ─── API Methods ───

export async function pathaoGetStores() {
  return pathaoFetch('/stores');
}

export async function pathaoGetCities() {
  return pathaoFetch('/countries/1/city-list');
}

export async function pathaoGetZones(cityId: number) {
  return pathaoFetch(`/cities/${cityId}/zone-list`);
}

export async function pathaoGetAreas(zoneId: number) {
  return pathaoFetch(`/zones/${zoneId}/area-list`);
}

export async function pathaoPriceCalc(params: {
  store_id: number;
  item_type: number; // 2 = parcel
  delivery_type: number; // 48 = normal
  item_weight: number;
  recipient_city: number;
  recipient_zone: number;
}) {
  return pathaoFetch('/merchant/price-plan', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function pathaoCreateOrder(params: {
  store_id: number;
  merchant_order_id: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_city: number;
  recipient_zone: number;
  recipient_area?: number;
  delivery_type: number;
  item_type: number;
  item_quantity: number;
  item_weight: number;
  amount_to_collect: number;
  special_instruction?: string;
}) {
  return pathaoFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function pathaoTrackOrder(consignmentId: string) {
  return pathaoFetch(`/orders/${consignmentId}`);
}

export async function pathaoCancelOrder(consignmentId: string) {
  // Pathao doesn't have a direct cancel endpoint in public API
  // This is a placeholder
  return pathaoFetch(`/orders/${consignmentId}/cancel`, { method: 'POST' });
}
