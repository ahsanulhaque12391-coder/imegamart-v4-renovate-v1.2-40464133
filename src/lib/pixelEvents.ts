import { getTrackingConfig } from '@/lib/trackingConfig';

// --- Facebook Pixel helpers ---

function isFbqAvailable(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).fbq === 'function';
}

function fbq(...args: any[]) {
  if (isFbqAvailable()) {
    (window as any).fbq(...args);
  }
}

// --- GA4 helpers ---

function isGtagAvailable(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).gtag === 'function';
}

function gtag(...args: any[]) {
  if (isGtagAvailable()) {
    (window as any).gtag(...args);
  }
}

// --- Tracking functions ---

export function trackViewContent(product: { id: string; name: string; price: number; category?: string }) {
  const config = getTrackingConfig();

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      content_category: product.category || '',
      value: product.price,
      currency: 'BDT',
    });
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [{
        item_id: product.id,
        item_name: product.name,
        item_category: product.category || '',
        price: product.price,
        quantity: 1,
      }],
    });
  }
}

export function trackAddToCart(product: { id: string; name: string; price: number; category?: string }, quantity: number) {
  const config = getTrackingConfig();

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value: product.price * quantity,
      currency: 'BDT',
      contents: [{ id: product.id, quantity }],
    });
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value: product.price * quantity,
      items: [{
        item_id: product.id,
        item_name: product.name,
        item_category: product.category || '',
        price: product.price,
        quantity,
      }],
    });
  }
}

export function trackPurchase(orderId: string, totalValue: number, items: { id: string; quantity: number; name?: string; price?: number }[]) {
  const config = getTrackingConfig();

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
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

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'purchase', {
      transaction_id: orderId,
      value: totalValue,
      currency: 'BDT',
      items: items.map(i => ({
        item_id: i.id,
        item_name: i.name || i.id,
        price: i.price || 0,
        quantity: i.quantity,
      })),
    });
  }
}

export function trackInitiateCheckout(totalValue: number, numItems: number) {
  const config = getTrackingConfig();

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'InitiateCheckout', {
      value: totalValue,
      currency: 'BDT',
      num_items: numItems,
    });
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'begin_checkout', {
      currency: 'BDT',
      value: totalValue,
    });
  }
}
