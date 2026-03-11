import { getTrackingConfig } from '@/lib/trackingConfig';

function isFbqAvailable(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).fbq === 'function';
}

function fbq(...args: any[]) {
  if (isFbqAvailable()) {
    (window as any).fbq(...args);
  }
}

export function trackViewContent(product: { id: string; name: string; price: number; category?: string }) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;
  fbq('track', 'ViewContent', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    content_category: product.category || '',
    value: product.price,
    currency: 'BDT',
  });
}

export function trackAddToCart(product: { id: string; name: string; price: number; category?: string }, quantity: number) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;
  fbq('track', 'AddToCart', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value: product.price * quantity,
    currency: 'BDT',
    contents: [{ id: product.id, quantity }],
  });
}

export function trackPurchase(orderId: string, totalValue: number, items: { id: string; quantity: number }[]) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;
  fbq('track', 'Purchase', {
    content_ids: items.map(i => i.id),
    content_type: 'product',
    value: totalValue,
    currency: 'BDT',
    contents: items,
    order_id: orderId,
    num_items: items.reduce((s, i) => s + i.quantity, 0),
  });
}

export function trackInitiateCheckout(totalValue: number, numItems: number) {
  const config = getTrackingConfig();
  if (!config.fbPixelEnabled || !config.fbPixelId) return;
  fbq('track', 'InitiateCheckout', {
    value: totalValue,
    currency: 'BDT',
    num_items: numItems,
  });
}
