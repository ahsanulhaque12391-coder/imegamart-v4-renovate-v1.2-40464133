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
 * Safe JSON parser — handles empty/non-JSON responses
 */
async function safeJsonParse(res: Response): Promise<any> {
  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();

  if (!rawText || rawText.trim() === '') {
    throw new Error('সার্ভার থেকে কোনো রেসপন্স আসেনি। bKash কনফিগারেশন চেক করুন।');
  }

  // Check if response is PHP source code (server misconfiguration)
  if (rawText.trim().startsWith('<?php') || rawText.trim().startsWith('<?')) {
    throw new Error('সার্ভার PHP এক্সিকিউট করতে পারছে না। হোস্টিং কনফিগারেশন চেক করুন।');
  }

  if (!contentType.includes('application/json')) {
    console.error('Non-JSON bKash API response:', rawText.substring(0, 500));
    throw new Error('সার্ভার থেকে অপ্রত্যাশিত রেসপন্স এসেছে। API কনফিগারেশন চেক করুন।');
  }

  try {
    return JSON.parse(rawText);
  } catch {
    console.error('Invalid JSON from bKash API:', rawText.substring(0, 500));
    throw new Error('সার্ভার থেকে ভুল ডাটা এসেছে। অ্যাডমিন প্যানেলে bKash সেটিংস চেক করুন।');
  }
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

  const data = await safeJsonParse(res);
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'bKash পেমেন্ট তৈরি করতে ব্যর্থ। অ্যাডমিন প্যানেলে bKash credentials চেক করুন।');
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

  const data = await safeJsonParse(res);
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
