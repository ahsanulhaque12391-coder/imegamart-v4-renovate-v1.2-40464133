/**
 * bKash Tokenized Checkout — Frontend Service
 * Handles create → redirect → callback → execute flow
 */

const API_BASE = '/api/courier';

interface BkashCreateResponse {
  success: boolean;
  data: {
    bkashURL: string;
    paymentID: string;
    paymentCreateTime: string;
    transactionStatus: string;
    amount: string;
    intent: string;
    currency: string;
    merchantInvoiceNumber: string;
  };
  error?: string;
}

interface BkashExecuteResponse {
  success: boolean;
  data: {
    paymentID: string;
    trxID: string;
    transactionStatus: string;
    amount: string;
    currency: string;
    intent: string;
    paymentExecuteTime: string;
    merchantInvoiceNumber: string;
    payerReference: string;
    statusCode: string;
    statusMessage: string;
  };
  error?: string;
}

/**
 * Step 1: Create bKash payment and get redirect URL
 */
export async function createBkashPayment(
  amount: number,
  orderId: string,
): Promise<BkashCreateResponse> {
  const callbackURL = `${window.location.origin}/bkash/callback`;

  const res = await fetch(`${API_BASE}/payment.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'create_payment',
      amount,
      order_id: orderId,
      callback_url: callbackURL,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'bKash পেমেন্ট তৈরি করতে ব্যর্থ');
  }
  return data;
}

/**
 * Step 2: Execute bKash payment after customer approval
 */
export async function executeBkashPayment(paymentID: string): Promise<BkashExecuteResponse> {
  const res = await fetch(`${API_BASE}/payment.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'execute_payment',
      paymentID,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'bKash পেমেন্ট সম্পন্ন করতে ব্যর্থ');
  }
  return data;
}

/**
 * Store pending order data before bKash redirect
 */
export function storePendingOrder(orderData: Record<string, any>): void {
  sessionStorage.setItem('bkash_pending_order', JSON.stringify(orderData));
}

export function getPendingOrder(): Record<string, any> | null {
  const data = sessionStorage.getItem('bkash_pending_order');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function clearPendingOrder(): void {
  sessionStorage.removeItem('bkash_pending_order');
}
