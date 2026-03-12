import { getTrackingConfig } from '@/lib/trackingConfig';
import {
  dlViewItem, dlAddToCart, dlBeginCheckout, dlPurchase,
  dlAddPaymentInfo, dlRemoveFromCart,
  type EcommerceItem,
} from '@/lib/dataLayer';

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

// ── Helper: build EcommerceItem ──

export function buildEcomItem(product: { id: string; name: string; price: number; category?: string }, quantity = 1, variant?: string): EcommerceItem {
  return {
    item_id: product.id,
    item_name: product.name,
    item_category: product.category || '',
    price: product.price,
    quantity,
    item_variant: variant,
  };
}

// --- Tracking functions ---

export function trackViewContent(product: { id: string; name: string; price: number; category?: string }) {
  const config = getTrackingConfig();
  const item = buildEcomItem(product);

  // GTM dataLayer (always push — GTM may be configured externally)
  dlViewItem(item, product.price);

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
      items: [item],
    });
  }
}

export function trackAddToCart(product: { id: string; name: string; price: number; category?: string }, quantity: number, variant?: string) {
  const config = getTrackingConfig();
  const item = buildEcomItem(product, quantity, variant);
  const value = product.price * quantity;

  // GTM dataLayer
  dlAddToCart([item], value);

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value,
      currency: 'BDT',
      contents: [{ id: product.id, quantity }],
    });
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [item],
    });
  }
}

export function trackRemoveFromCart(product: { id: string; name: string; price: number; category?: string }, quantity: number) {
  const item = buildEcomItem(product, quantity);
  dlRemoveFromCart([item], product.price * quantity);
}

export function trackInitiateCheckout(totalValue: number, numItems: number, items?: EcommerceItem[], coupon?: string) {
  const config = getTrackingConfig();

  // GTM dataLayer
  dlBeginCheckout(items || [], totalValue, coupon);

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
      items: items || [],
    });
  }
}

export function trackAddPaymentInfo(totalValue: number, paymentType: string, items?: EcommerceItem[]) {
  const config = getTrackingConfig();

  // GTM dataLayer
  dlAddPaymentInfo(items || [], totalValue, paymentType);

  // FB Pixel — AddPaymentInfo
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'AddPaymentInfo', {
      value: totalValue,
      currency: 'BDT',
      content_category: paymentType,
    });
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'add_payment_info', {
      currency: 'BDT',
      value: totalValue,
      payment_type: paymentType,
      items: items || [],
    });
  }
}

export function trackPurchase(
  orderId: string,
  totalValue: number,
  items: { id: string; quantity: number; name?: string; price?: number; category?: string }[],
  shipping = 0,
  coupon?: string,
) {
  const config = getTrackingConfig();

  const ecomItems: EcommerceItem[] = items.map(i => ({
    item_id: i.id,
    item_name: i.name || i.id,
    item_category: i.category || '',
    price: i.price || 0,
    quantity: i.quantity,
  }));

  // GTM dataLayer
  dlPurchase(orderId, ecomItems, totalValue, shipping, coupon);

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
      shipping,
      coupon: coupon || undefined,
      items: ecomItems,
    });
  }
}
