/**
 * Unified GTM dataLayer push utility.
 * All ecommerce events are pushed to window.dataLayer in GA4 Enhanced Ecommerce format.
 * GTM can pick these up automatically; FB Pixel & GA4 are also fired from pixelEvents.ts.
 */

declare global {
  interface Window {
    dataLayer: Record<string, any>[];
  }
}

function ensureDataLayer() {
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
  }
}

export function pushToDataLayer(event: string, data: Record<string, any> = {}) {
  ensureDataLayer();
  if (typeof window === 'undefined') return;
  window.dataLayer.push({ event, ...data });
}

/** Clear previous ecommerce object before pushing a new one (GTM best practice) */
function clearEcommerce() {
  ensureDataLayer();
  if (typeof window === 'undefined') return;
  window.dataLayer.push({ ecommerce: null });
}

// ── GA4 Enhanced Ecommerce item shape ──
export interface EcommerceItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  price: number;
  quantity: number;
  item_variant?: string;
  discount?: number;
  coupon?: string;
  index?: number;
}

// ── Product list / impressions ──

export function dlViewItemList(listName: string, items: EcommerceItem[]) {
  clearEcommerce();
  pushToDataLayer('view_item_list', {
    ecommerce: {
      item_list_id: listName,
      item_list_name: listName,
      items,
    },
  });
}

export function dlSelectItem(listName: string, item: EcommerceItem) {
  clearEcommerce();
  pushToDataLayer('select_item', {
    ecommerce: {
      item_list_id: listName,
      item_list_name: listName,
      items: [item],
    },
  });
}

// ── Product detail ──

export function dlViewItem(item: EcommerceItem, value: number, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('view_item', {
    ecommerce: {
      currency,
      value,
      items: [item],
    },
  });
}

// ── Cart ──

export function dlAddToCart(items: EcommerceItem[], value: number, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('add_to_cart', {
    ecommerce: {
      currency,
      value,
      items,
    },
  });
}

export function dlRemoveFromCart(items: EcommerceItem[], value: number, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('remove_from_cart', {
    ecommerce: {
      currency,
      value,
      items,
    },
  });
}

// ── Checkout ──

export function dlBeginCheckout(items: EcommerceItem[], value: number, coupon?: string, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('begin_checkout', {
    ecommerce: {
      currency,
      value,
      coupon: coupon || undefined,
      items,
    },
  });
}

export function dlAddShippingInfo(items: EcommerceItem[], value: number, shippingTier: string, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('add_shipping_info', {
    ecommerce: {
      currency,
      value,
      shipping_tier: shippingTier,
      items,
    },
  });
}

export function dlAddPaymentInfo(items: EcommerceItem[], value: number, paymentType: string, currency = 'BDT') {
  clearEcommerce();
  pushToDataLayer('add_payment_info', {
    ecommerce: {
      currency,
      value,
      payment_type: paymentType,
      items,
    },
  });
}

// ── Purchase ──

export function dlPurchase(
  transactionId: string,
  items: EcommerceItem[],
  value: number,
  shipping: number,
  coupon?: string,
  currency = 'BDT',
) {
  clearEcommerce();
  pushToDataLayer('purchase', {
    ecommerce: {
      transaction_id: transactionId,
      value,
      currency,
      shipping,
      coupon: coupon || undefined,
      items,
    },
  });
}

// ── Search ──

export function dlSearch(searchTerm: string) {
  pushToDataLayer('search', { search_term: searchTerm });
}
