import { getTrackingConfig } from '@/lib/trackingConfig';
import {
  dlViewItem, dlAddToCart, dlBeginCheckout, dlPurchase,
  dlAddPaymentInfo, dlRemoveFromCart, dlViewCart,
  dlViewItemList, dlSelectItem, dlAddShippingInfo,
  toGA4Item,
  type GA4Item,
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

// ── Re-export for convenience ──

export { toGA4Item, dlViewItemList, dlSelectItem, dlViewCart, dlAddShippingInfo };
export type { GA4Item };

// --- Tracking functions ---

/** 1. view_item_list — fires GTM dataLayer (call dlViewItemList directly from components) */

/** 2. select_item — fires GTM dataLayer (call dlSelectItem directly from components) */

/** 3. view_item — Product detail page */
export function trackViewContent(product: { id: string; name: string; price: number; category?: string; originalPrice?: number }) {
  const config = getTrackingConfig();
  const item = toGA4Item(product);

  // GTM dataLayer
  dlViewItem(item);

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

/** 4. add_to_cart */
export function trackAddToCart(
  product: { id: string; name: string; price: number; category?: string; originalPrice?: number },
  quantity: number,
  variant?: string,
) {
  const config = getTrackingConfig();
  const item = toGA4Item(product, quantity, variant ? { item_variant: variant } : {});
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

/** 5. remove_from_cart */
export function trackRemoveFromCart(
  product: { id: string; name: string; price: number; category?: string },
  quantity: number,
) {
  const item = toGA4Item(product, quantity);
  dlRemoveFromCart([item], product.price * quantity);
}

/** 6. view_cart */
export function trackViewCart(items: GA4Item[], value: number) {
  const config = getTrackingConfig();

  dlViewCart(items, value);

  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'view_cart', { currency: 'BDT', value, items });
  }
}

/** 7. begin_checkout — Enhanced Conversions */
export function trackInitiateCheckout(
  totalValue: number,
  numItems: number,
  items: GA4Item[],
  coupon?: string,
  userData?: { name?: string; phone?: string; email?: string; district?: string },
) {
  const config = getTrackingConfig();

  // GTM dataLayer with user_data
  dlBeginCheckout(items, totalValue, coupon, userData);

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
      items,
    });
  }
}

/** 8. add_shipping_info */
export function trackAddShippingInfo(items: GA4Item[], value: number, shippingTier: string) {
  const config = getTrackingConfig();

  dlAddShippingInfo(items, value, shippingTier);

  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'add_shipping_info', {
      currency: 'BDT',
      value,
      shipping_tier: shippingTier,
      items,
    });
  }
}

/** 9. add_payment_info */
export function trackAddPaymentInfo(totalValue: number, paymentType: string, items: GA4Item[]) {
  const config = getTrackingConfig();

  // GTM dataLayer
  dlAddPaymentInfo(items, totalValue, paymentType);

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
      items,
    });
  }
}

/** 10. purchase — Enhanced Conversions */
export function trackPurchase(
  orderId: string,
  totalValue: number,
  items: { id: string; quantity: number; name?: string; price?: number; category?: string }[],
  shipping = 0,
  coupon?: string,
  userData?: { name?: string; phone?: string; email?: string; district?: string },
) {
  const config = getTrackingConfig();

  const ga4Items: GA4Item[] = items.map(i => ({
    item_id: i.id,
    item_name: i.name || i.id,
    item_category: i.category || '',
    price: i.price || 0,
    quantity: i.quantity,
  }));

  // GTM dataLayer with user_data
  dlPurchase(orderId, ga4Items, totalValue, shipping, 0, coupon, userData);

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
      items: ga4Items,
    });
  }
}
