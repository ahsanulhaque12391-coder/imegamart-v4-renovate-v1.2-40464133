/**
 * Google Sheets Sync via Apps Script Web App
 * 
 * How it works:
 * 1. User creates a Google Apps Script web app with doPost handler
 * 2. User pastes the deployed URL in Admin → Settings → Integration
 * 3. This module sends orders, subscribers, and profit data to that URL
 * 4. Auto-sync every 5 hours + manual sync button
 * 
 * Apps Script expects POST with JSON body:
 * { action: 'sync_orders' | 'sync_subscribers' | 'sync_profit', data: [...] }
 */

import { getSiteSettings, saveSiteSettings } from './siteSettings';

const ORDERS_KEY = 'imegamart_orders';
const SUBSCRIBERS_KEY = 'imegamart_subscribers';
const SYNC_TIMER_KEY = 'imegamart_sync_timer';

// ─── Data Storage ───

export interface StoredOrder {
  orderId: string;
  customerName: string;
  customerPhone: string;
  district: string;
  address: string;
  productName: string;
  quantity: number;
  subtotal: number;
  delivery: number;
  total: number;
  payment: string;
  paymentPhone?: string;
  paymentTxnId?: string;
  variant?: string;
  status: string;
  createdAt: string;
  synced: boolean;
}

export interface StoredSubscriber {
  email: string;
  subscribedAt: string;
  synced: boolean;
}

export function getStoredOrders(): StoredOrder[] {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
  } catch { return []; }
}

export function saveOrder(order: StoredOrder) {
  const orders = getStoredOrders();
  orders.unshift(order);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function updateOrderStatus(orderId: string, status: string) {
  const orders = getStoredOrders();
  const idx = orders.findIndex(o => o.orderId === orderId);
  if (idx >= 0) {
    orders[idx].status = status;
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }
}

export function getStoredSubscribers(): StoredSubscriber[] {
  try {
    return JSON.parse(localStorage.getItem(SUBSCRIBERS_KEY) || '[]');
  } catch { return []; }
}

export function saveSubscriber(email: string) {
  const subs = getStoredSubscribers();
  if (subs.find(s => s.email === email)) return; // duplicate
  subs.unshift({ email, subscribedAt: new Date().toISOString(), synced: false });
  localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(subs));
}

// ─── Profit Calculation ───

export interface ProfitEntry {
  date: string;
  totalOrders: number;
  totalRevenue: number;
  totalDelivery: number;
  netRevenue: number;
}

export function calculateProfit(): ProfitEntry[] {
  const orders = getStoredOrders();
  const byDate: Record<string, { orders: number; revenue: number; delivery: number }> = {};

  orders.forEach(o => {
    const date = o.createdAt.split('T')[0];
    if (!byDate[date]) byDate[date] = { orders: 0, revenue: 0, delivery: 0 };
    byDate[date].orders++;
    byDate[date].revenue += o.total;
    byDate[date].delivery += o.delivery;
  });

  return Object.entries(byDate).map(([date, d]) => ({
    date,
    totalOrders: d.orders,
    totalRevenue: d.revenue,
    totalDelivery: d.delivery,
    netRevenue: d.revenue - d.delivery,
  })).sort((a, b) => b.date.localeCompare(a.date));
}

// ─── Sync to Google Sheets ───

async function postToSheets(appScriptUrl: string, action: string, data: any[]): Promise<boolean> {
  try {
    const res = await fetch(appScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' }, // Apps Script needs text/plain to avoid CORS preflight
      body: JSON.stringify({ action, data }),
    });
    return res.ok;
  } catch (err) {
    console.error(`Sheets sync error (${action}):`, err);
    return false;
  }
}

export async function syncToSheets(manual = false): Promise<{ success: boolean; message: string }> {
  const settings = getSiteSettings();
  const { appScriptUrl, enabled } = settings.sheetsSync;

  if (!enabled || !appScriptUrl?.trim()) {
    return { success: false, message: 'Google Sheets sync বন্ধ আছে বা URL দেওয়া হয়নি' };
  }

  try {
    // 1. Sync unsynced orders
    const orders = getStoredOrders();
    const unsyncedOrders = orders.filter(o => !o.synced);
    if (unsyncedOrders.length > 0) {
      const ok = await postToSheets(appScriptUrl, 'sync_orders', unsyncedOrders);
      if (ok) {
        // Mark as synced
        const updated = orders.map(o => ({ ...o, synced: true }));
        localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
      }
    }

    // 2. Sync unsynced subscribers
    const subs = getStoredSubscribers();
    const unsyncedSubs = subs.filter(s => !s.synced);
    if (unsyncedSubs.length > 0) {
      const ok = await postToSheets(appScriptUrl, 'sync_subscribers', unsyncedSubs);
      if (ok) {
        const updated = subs.map(s => ({ ...s, synced: true }));
        localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(updated));
      }
    }

    // 3. Sync profit/loss data
    const profit = calculateProfit();
    if (profit.length > 0) {
      await postToSheets(appScriptUrl, 'sync_profit', profit);
    }

    // Update last sync time
    settings.sheetsSync.lastSyncAt = new Date().toISOString();
    saveSiteSettings(settings);

    const totalSynced = unsyncedOrders.length + unsyncedSubs.length;
    return {
      success: true,
      message: manual
        ? `✅ সিঙ্ক সফল! ${unsyncedOrders.length}টি অর্ডার, ${unsyncedSubs.length}টি সাবস্ক্রাইবার সিঙ্ক হয়েছে।`
        : `অটো সিঙ্ক: ${totalSynced}টি আইটেম সিঙ্ক হয়েছে`,
    };
  } catch (err: any) {
    return { success: false, message: `সিঙ্ক ব্যর্থ: ${err.message}` };
  }
}

// ─── Auto Sync Timer ───

let autoSyncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync() {
  stopAutoSync();
  const settings = getSiteSettings();
  if (!settings.sheetsSync.enabled || !settings.sheetsSync.appScriptUrl) return;

  const hours = settings.sheetsSync.autoSyncIntervalHours || 5;
  const ms = hours * 60 * 60 * 1000;

  // Check if enough time has passed since last sync
  const lastSync = settings.sheetsSync.lastSyncAt ? new Date(settings.sheetsSync.lastSyncAt).getTime() : 0;
  const timeSinceLastSync = Date.now() - lastSync;

  if (timeSinceLastSync >= ms) {
    // Sync immediately if overdue
    syncToSheets(false).then(r => console.log('Auto-sync:', r.message));
  }

  autoSyncInterval = setInterval(() => {
    syncToSheets(false).then(r => console.log('Auto-sync:', r.message));
  }, ms);
}

export function stopAutoSync() {
  if (autoSyncInterval) {
    clearInterval(autoSyncInterval);
    autoSyncInterval = null;
  }
}
