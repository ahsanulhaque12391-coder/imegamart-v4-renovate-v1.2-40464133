import { getCourierConfig } from './courierConfig';

async function steadfastFetch(endpoint: string, options: RequestInit = {}) {
  const config = getCourierConfig().steadfast;
  if (!config.apiKey || !config.secretKey) {
    throw new Error('Steadfast credentials not configured');
  }

  const res = await fetch(`${config.baseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Api-Key': config.apiKey,
      'Secret-Key': config.secretKey,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Steadfast API error ${res.status}: ${err}`);
  }
  return res.json();
}

// ─── API Methods ───

export async function steadfastCreateOrder(params: {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}) {
  return steadfastFetch('/create_order', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function steadfastBulkCreate(orders: Array<{
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}>) {
  return steadfastFetch('/create_order/bulk-order', {
    method: 'POST',
    body: JSON.stringify({ data: orders }),
  });
}

export async function steadfastTrackByConsignment(consignmentId: string) {
  return steadfastFetch(`/status_by_cid/${consignmentId}`);
}

export async function steadfastTrackByInvoice(invoice: string) {
  return steadfastFetch(`/status_by_invoice/${invoice}`);
}

export async function steadfastTrackByTrackingCode(trackingCode: string) {
  return steadfastFetch(`/status_by_trackingcode/${trackingCode}`);
}

export async function steadfastGetBalance() {
  return steadfastFetch('/get_balance');
}

export async function steadfastCancelOrder(consignmentId: string) {
  return steadfastFetch(`/cancel_order`, {
    method: 'POST',
    body: JSON.stringify({ consignment_id: consignmentId }),
  });
}
