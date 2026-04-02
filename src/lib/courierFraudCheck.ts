import { getCourierConfig } from './courierConfig';

export interface CourierFraudResult {
  source: 'steadfast' | 'pathao';
  available: boolean;
  error?: string;
  totalDelivered: number;
  totalReturned: number;
  totalPartial: number;
  totalCancelled: number;
  totalParcels: number;
  deliveryRate: number; // percentage
  returnRate: number;
  flagged: boolean;
  raw?: any;
}

/**
 * Steadfast Fraud Check — uses /fraud_check endpoint
 */
export async function checkSteadfastFraud(phone: string): Promise<CourierFraudResult> {
  const config = getCourierConfig().steadfast;
  const base: CourierFraudResult = {
    source: 'steadfast',
    available: false,
    totalDelivered: 0,
    totalReturned: 0,
    totalPartial: 0,
    totalCancelled: 0,
    totalParcels: 0,
    deliveryRate: 0,
    returnRate: 0,
    flagged: false,
  };

  if (!config.apiKey?.trim() || !config.secretKey?.trim()) {
    return { ...base, error: 'Steadfast API Key/Secret সেট করা হয়নি' };
  }

  try {
    const baseUrl = config.baseUrl?.trim() || 'https://portal.packzy.com/api/v1';
    const res = await fetch(`${baseUrl}/fraud_check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Key': config.apiKey.trim(),
        'Secret-Key': config.secretKey.trim(),
      },
      body: JSON.stringify({ phone: phone.trim() }),
    });

    if (!res.ok) {
      return { ...base, error: `Steadfast API Error (${res.status})` };
    }

    const data = await res.json();
    
    // Steadfast fraud_check returns delivery stats
    const d = data.data || data;
    const delivered = Number(d.delivery_count || d.total_delivered || d.delivered || 0);
    const returned = Number(d.return_count || d.total_return || d.returned || 0);
    const partial = Number(d.partial_delivered_count || d.partial || 0);
    const cancelled = Number(d.cancelled_count || d.cancelled || 0);
    const total = Number(d.total_parcel || d.total_count || 0) || (delivered + returned + partial + cancelled);
    const flagged = Boolean(d.fraud_status === 1 || d.is_fraud || d.flagged);

    return {
      ...base,
      available: true,
      totalDelivered: delivered,
      totalReturned: returned,
      totalPartial: partial,
      totalCancelled: cancelled,
      totalParcels: total,
      deliveryRate: total > 0 ? Math.round((delivered / total) * 100) : 0,
      returnRate: total > 0 ? Math.round((returned / total) * 100) : 0,
      flagged,
      raw: d,
    };
  } catch (err: any) {
    return { ...base, error: err.message || 'Steadfast API তে সংযোগ করা যায়নি' };
  }
}

/**
 * Pathao doesn't have a public fraud check endpoint,
 * but we can check order history via the orders endpoint.
 * This is a placeholder that returns unavailable status.
 */
export async function checkPathaoFraud(phone: string): Promise<CourierFraudResult> {
  const config = getCourierConfig().pathao;
  const base: CourierFraudResult = {
    source: 'pathao',
    available: false,
    totalDelivered: 0,
    totalReturned: 0,
    totalPartial: 0,
    totalCancelled: 0,
    totalParcels: 0,
    deliveryRate: 0,
    returnRate: 0,
    flagged: false,
  };

  if (!config.clientId?.trim() || !config.clientSecret?.trim()) {
    return { ...base, error: 'Pathao credentials সেট করা হয়নি' };
  }

  // Pathao doesn't have a direct fraud check API
  // Return as unavailable with note
  return { ...base, error: 'Pathao তে Fraud Check API নেই — শুধু Steadfast সাপোর্ট করে' };
}

/**
 * Check fraud across all configured couriers
 */
export async function checkAllCourierFraud(phone: string): Promise<CourierFraudResult[]> {
  const results: Promise<CourierFraudResult>[] = [];
  const config = getCourierConfig();

  if (config.steadfast.apiKey?.trim()) {
    results.push(checkSteadfastFraud(phone));
  }
  if (config.pathao.clientId?.trim()) {
    results.push(checkPathaoFraud(phone));
  }

  if (results.length === 0) {
    return [];
  }

  return Promise.all(results);
}
