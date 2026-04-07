import { getTrackingConfig } from '@/lib/trackingConfig';
import { generateEventId } from '@/lib/eventId';
import { sendServerSideEvent } from '@/lib/serverTracking';
import {
  dlViewItem, dlAddToCart, dlBeginCheckout, dlPurchase,
  dlAddPaymentInfo, dlRemoveFromCart, dlViewCart,
  dlViewItemList, dlSelectItem, dlAddShippingInfo,
  dlSearch,
  toGA4Item,
  type GA4Item,
} from '@/lib/dataLayer';

// --- Facebook Pixel helpers ---

function fbq(...args: any[]) {
  if (typeof window !== 'undefined' && typeof (window as any).fbq === 'function') {
    (window as any).fbq(...args);
  }
}

function getFbTrackOpts(eventId: string) {
  const config = getTrackingConfig();
  const opts: Record<string, string> = { eventID: eventId };
  if (config.fbTestEventCode) opts.test_event_code = config.fbTestEventCode;
  return opts;
}

// --- GA4 helpers ---

function gtag(...args: any[]) {
  if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
    (window as any).gtag(...args);
  }
}

// --- TikTok helpers ---

function ttq(event: string, params?: any, opts?: any) {
  if (typeof window !== 'undefined' && typeof (window as any).ttq !== 'undefined') {
    (window as any).ttq.track(event, params || {}, opts || {});
  }
}

// ── Dev logging ──

function logEvent(name: string, data?: any) {
  if (import.meta.env.DEV) {
    console.log(`%c[Tracking] ${name}`, 'color:#6366f1;font-weight:bold', data);
  }
}

// ── Re-export for convenience ──

export { toGA4Item, dlViewItemList, dlSelectItem, dlViewCart, dlAddShippingInfo };
export type { GA4Item };

// --- Tracking functions ---

/** 1. Search — when user searches for products */
export function trackSearch(query: string) {
  const config = getTrackingConfig();
  const eventId = generateEventId();
  logEvent('Search', { query });

  // GTM dataLayer
  dlSearch(query);

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'Search', {
      search_string: query,
      content_category: 'product',
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'search', { search_term: query });
  }

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('Search', { query }, { event_id: eventId });
  }

  // Server-side
  sendServerSideEvent('Search', eventId, undefined, {
    search_string: query,
  } as any);
}

/** 2. view_item_list — product listing pages */
export function trackViewItemList(listId: string, listName: string, products: { id: string; name: string; price: number; category?: string }[]) {
  const config = getTrackingConfig();
  const eventId = generateEventId();
  const ga4Items = products.slice(0, 20).map((p, idx) => toGA4Item(p, 1, { index: idx }));
  logEvent('ViewItemList', { listId, listName, count: products.length });

  // GTM dataLayer
  dlViewItemList(listId, listName, ga4Items);

  // FB Pixel — ViewContent for category
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'ViewContent', {
      content_type: 'product_group',
      content_category: listName,
      contents: ga4Items.slice(0, 10).map(i => ({ id: i.item_id, quantity: 1 })),
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'view_item_list', {
      item_list_id: listId,
      item_list_name: listName,
      items: ga4Items,
    });
  }

  // TikTok — browse
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('ViewContent', {
      content_type: 'product_group',
      content_id: listId,
    }, { event_id: eventId });
  }
}

/** 3. view_item — Product detail page */
export function trackViewContent(product: { id: string; name: string; price: number; category?: string; originalPrice?: number }) {
  const config = getTrackingConfig();
  const item = toGA4Item(product);
  const eventId = generateEventId();
  logEvent('ViewContent', product);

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
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [item],
    });
  }

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('ViewContent', {
      content_id: product.id,
      content_name: product.name,
      content_type: 'product',
      value: product.price,
      currency: 'BDT',
    }, { event_id: eventId });
  }

  // Server-side
  sendServerSideEvent('ViewContent', eventId, undefined, {
    value: product.price,
    currency: 'BDT',
    content_ids: [product.id],
  });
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
  const eventId = generateEventId();
  logEvent('AddToCart', { product: product.name, quantity, value });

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
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [item],
    });
  }

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('AddToCart', {
      content_id: product.id,
      content_name: product.name,
      content_type: 'product',
      value,
      currency: 'BDT',
      quantity,
    }, { event_id: eventId });
  }

  // Server-side
  sendServerSideEvent('AddToCart', eventId, undefined, {
    value,
    currency: 'BDT',
    content_ids: [product.id],
    contents: [{ id: product.id, quantity }],
  });
}

/** 5. remove_from_cart — now fires on all platforms */
export function trackRemoveFromCart(
  product: { id: string; name: string; price: number; category?: string },
  quantity: number,
) {
  const config = getTrackingConfig();
  const item = toGA4Item(product, quantity);
  const value = product.price * quantity;
  const eventId = generateEventId();
  logEvent('RemoveFromCart', { product: product.name, quantity });

  // GTM dataLayer
  dlRemoveFromCart([item], value);

  // FB Pixel — custom event
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('trackCustom', 'RemoveFromCart', {
      content_ids: [product.id],
      content_name: product.name,
      value,
      currency: 'BDT',
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'remove_from_cart', {
      currency: 'BDT',
      value,
      items: [item],
    });
  }

  // TikTok — custom event
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('RemoveFromCart', {
      content_id: product.id,
      value,
      currency: 'BDT',
    }, { event_id: eventId });
  }
}

/** 6. view_cart — now fires FB + TikTok too */
export function trackViewCart(items: GA4Item[], value: number) {
  const config = getTrackingConfig();
  const eventId = generateEventId();
  logEvent('ViewCart', { items: items.length, value });

  dlViewCart(items, value);

  // FB Pixel — custom event
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('trackCustom', 'ViewCart', {
      content_ids: items.map(i => i.item_id),
      value,
      currency: 'BDT',
      num_items: items.reduce((s, i) => s + i.quantity, 0),
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'view_cart', { currency: 'BDT', value, items });
  }

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('ViewContent', {
      content_type: 'product',
      value,
      currency: 'BDT',
    }, { event_id: eventId });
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
  const eventId = generateEventId();
  logEvent('InitiateCheckout', { totalValue, numItems });

  // GTM dataLayer with user_data
  dlBeginCheckout(items, totalValue, coupon, userData);

  // FB Pixel
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'InitiateCheckout', {
      content_ids: items.map(i => i.item_id),
      content_type: 'product',
      value: totalValue,
      currency: 'BDT',
      num_items: numItems,
      contents: items.map(i => ({ id: i.item_id, quantity: i.quantity })),
    }, getFbTrackOpts(eventId));
  }

  // GA4
  if (config.ga4Enabled && config.ga4Id) {
    gtag('event', 'begin_checkout', {
      currency: 'BDT',
      value: totalValue,
      items,
    });
  }

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('InitiateCheckout', {
      value: totalValue,
      currency: 'BDT',
      quantity: numItems,
    }, { event_id: eventId });
  }

  // Server-side
  sendServerSideEvent('InitiateCheckout', eventId, userData, {
    value: totalValue,
    currency: 'BDT',
    num_items: numItems,
  });
}

/** 8. add_shipping_info */
export function trackAddShippingInfo(items: GA4Item[], value: number, shippingTier: string) {
  const config = getTrackingConfig();
  logEvent('AddShippingInfo', { shippingTier, value });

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
export function trackAddPaymentInfo(totalValue: number, paymentType: string, items: GA4Item[], userData?: { name?: string; phone?: string; email?: string }) {
  const config = getTrackingConfig();
  const eventId = generateEventId();
  logEvent('AddPaymentInfo', { paymentType, totalValue });

  // GTM dataLayer
  dlAddPaymentInfo(items, totalValue, paymentType);

  // FB Pixel — AddPaymentInfo
  if (config.fbPixelEnabled && config.fbPixelId) {
    fbq('track', 'AddPaymentInfo', {
      value: totalValue,
      currency: 'BDT',
      content_category: paymentType,
    }, getFbTrackOpts(eventId));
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

  // TikTok
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('AddPaymentInfo', {
      value: totalValue,
      currency: 'BDT',
    }, { event_id: eventId });
  }

  // Server-side
  sendServerSideEvent('AddPaymentInfo', eventId, userData, {
    value: totalValue,
    currency: 'BDT',
  });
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
  const eventId = generateEventId();
  logEvent('Purchase', { orderId, totalValue, items: items.length });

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
    }, getFbTrackOpts(eventId));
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

  // TikTok — CompletePayment
  if (config.tiktokPixelEnabled && config.tiktokPixelId) {
    ttq('CompletePayment', {
      value: totalValue,
      currency: 'BDT',
      quantity: items.reduce((s, i) => s + i.quantity, 0),
      content_id: orderId,
      content_type: 'product',
    }, { event_id: eventId });
  }

  // Server-side (both FB CAPI + TikTok Events API)
  sendServerSideEvent('Purchase', eventId, userData, {
    value: totalValue,
    currency: 'BDT',
    content_ids: items.map(i => i.id),
    contents: items.map(i => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
    order_id: orderId,
    num_items: items.reduce((s, i) => s + i.quantity, 0),
  });
}
