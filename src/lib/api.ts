/**
 * API Service — connects React frontend to PHP/MySQL backend
 * In development (Lovable preview), falls back to localStorage
 * In production (cPanel), calls PHP API endpoints
 */

// Detect if we're on the real server (has PHP) or Lovable preview
const isProduction = () => {
  const host = window.location.hostname;
  return !host.includes('lovable.app') && !host.includes('lovableproject.com') && !host.includes('localhost');
};

const API_BASE = '/api';

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}/${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  
  // Verify response is JSON (not raw PHP source in preview)
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Server returned non-JSON response');
  }
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `API error ${res.status}`);
  }
  return res.json();
}

// ─── Orders API ───

export interface ApiOrder {
  id?: number;
  order_id: string;
  customer_name: string;
  customer_phone: string;
  district: string;
  address: string;
  product_name: string;
  quantity: number;
  variant?: string;
  subtotal: number;
  delivery: number;
  total: number;
  payment: string;
  payment_phone?: string;
  payment_txn_id?: string;
  status: string;
  tracking_number?: string;
  courier_name?: string;
  created_at: string;
  updated_at?: string;
}

export async function fetchOrders(status?: string, search?: string): Promise<ApiOrder[]> {
  if (!isProduction()) return getLocalOrders(status, search);
  
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  return apiCall(`orders.php?${params}`);
}

export async function createOrder(order: Record<string, any>): Promise<any> {
  if (!isProduction()) return saveLocalOrder(order);
  return apiCall('orders.php', { method: 'POST', body: JSON.stringify(order) });
}

export async function updateOrder(orderId: string, updates: Record<string, any>): Promise<any> {
  if (!isProduction()) return updateLocalOrder(orderId, updates);
  return apiCall('orders.php', { method: 'PUT', body: JSON.stringify({ orderId, ...updates }) });
}

// ─── Categories API ───

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  icon: string;
  image_url?: string;
  product_count: number;
  is_active: number;
  sort_order: number;
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  if (!isProduction()) return getLocalCategories();
  return apiCall('categories.php');
}

export async function createCategory(cat: Record<string, any>): Promise<any> {
  if (!isProduction()) return addLocalCategory(cat);
  return apiCall('categories.php', { method: 'POST', body: JSON.stringify(cat) });
}

export async function updateCategoryApi(id: number, updates: Record<string, any>): Promise<any> {
  if (!isProduction()) return updateLocalCategory(id, updates);
  return apiCall('categories.php', { method: 'PUT', body: JSON.stringify({ id, ...updates }) });
}

export async function deleteCategoryApi(id: number): Promise<any> {
  if (!isProduction()) return deleteLocalCategory(id);
  return apiCall(`categories.php?id=${id}`, { method: 'DELETE' });
}

// ─── Products API ───

export async function fetchProducts(category?: string, search?: string): Promise<any[]> {
  if (!isProduction()) return [];
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  return apiCall(`products.php?${params}`);
}

export async function createProduct(product: Record<string, any>): Promise<any> {
  if (!isProduction()) return { success: true };
  return apiCall('products.php', { method: 'POST', body: JSON.stringify(product) });
}

export async function updateProduct(id: number, updates: Record<string, any>): Promise<any> {
  if (!isProduction()) return { success: true };
  return apiCall('products.php', { method: 'PUT', body: JSON.stringify({ id, ...updates }) });
}

export async function deleteProduct(id: number): Promise<any> {
  if (!isProduction()) return { success: true };
  return apiCall(`products.php?id=${id}`, { method: 'DELETE' });
}

// ─── Settings API ───

export async function fetchSettings(): Promise<Record<string, any>> {
  if (!isProduction()) return {};
  return apiCall('settings.php');
}

export async function saveSetting(key: string, value: any): Promise<any> {
  if (!isProduction()) return { success: true };
  return apiCall('settings.php', { method: 'POST', body: JSON.stringify({ key, value }) });
}

// ─── Auth API ───

export async function adminLogin(email: string, password: string): Promise<{ success: boolean; token: string; user: any }> {
  if (!isProduction()) {
    // Fallback for preview: check env vars or hardcoded demo
    const validEmail = import.meta.env.VITE_ADMIN_USER || 'admin@immbd.com';
    const validPass = import.meta.env.VITE_ADMIN_PASS || 'admin123';
    if (email === validEmail && password === validPass) {
      const token = 'preview_token_' + Date.now();
      localStorage.setItem('admin_token', token);
      return { success: true, token, user: { email, name: 'Admin' } };
    }
    throw new Error('Invalid credentials');
  }
  const result = await apiCall<any>('auth.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email, password }),
  });
  if (result.token) localStorage.setItem('admin_token', result.token);
  return result;
}

export async function verifyToken(): Promise<boolean> {
  const token = localStorage.getItem('admin_token');
  if (!token) return false;
  if (!isProduction()) return token.startsWith('preview_token_');
  try {
    const result = await apiCall<any>('auth.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'verify', token }),
    });
    return result.valid === true;
  } catch { return false; }
}

export async function adminLogout(): Promise<void> {
  const token = localStorage.getItem('admin_token');
  if (isProduction() && token) {
    try { await apiCall('auth.php', { method: 'POST', body: JSON.stringify({ action: 'logout', token }) }); } catch {}
  }
  localStorage.removeItem('admin_token');
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<any> {
  const token = localStorage.getItem('admin_token');
  if (!isProduction()) return { success: true };
  return apiCall('auth.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'change_password', token, currentPassword, newPassword }),
  });
}

// ─── Forgot Password API ───

export async function sendResetCode(email: string): Promise<any> {
  if (!isProduction()) {
    // Preview: store a demo code
    localStorage.setItem('preview_reset_code', JSON.stringify({ email, code: '123456', expiry: Date.now() + 15 * 60 * 1000 }));
    return { success: true, message: 'Preview mode: use code 123456' };
  }
  return apiCall('forgot-password.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'send_code', email }),
  });
}

export async function verifyResetCode(email: string, code: string): Promise<any> {
  if (!isProduction()) {
    const stored = JSON.parse(localStorage.getItem('preview_reset_code') || '{}');
    if (stored.code === code && stored.email === email && Date.now() < stored.expiry) {
      const resetToken = 'preview_reset_' + Date.now();
      localStorage.setItem('preview_reset_token', resetToken);
      return { success: true, resetToken };
    }
    throw new Error('Invalid or expired code');
  }
  return apiCall('forgot-password.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'verify_code', email, code }),
  });
}

export async function resetPassword(resetToken: string, newPassword: string): Promise<any> {
  if (!isProduction()) {
    // Preview: just accept it
    localStorage.removeItem('preview_reset_token');
    localStorage.removeItem('preview_reset_code');
    return { success: true, message: 'Password reset successfully (preview)' };
  }
  return apiCall('forgot-password.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'reset_password', resetToken, newPassword }),
  });
}

// ─── Setup API ───

export async function runSetup(): Promise<any> {
  if (!isProduction()) return { message: 'Preview mode - no setup needed' };
  return apiCall('setup.php');
}

// ─── localStorage Fallbacks (for Lovable preview) ───

function getLocalOrders(status?: string, search?: string): ApiOrder[] {
  try {
    const orders: any[] = JSON.parse(localStorage.getItem('imegamart_orders') || '[]');
    return orders.filter(o => {
      if (status && status !== 'all' && o.status !== status) return false;
      if (search) {
        const s = search.toLowerCase();
        if (!o.orderId?.toLowerCase().includes(s) && !o.customerName?.toLowerCase().includes(s) && !o.customerPhone?.includes(s)) return false;
      }
      return true;
    }).map(o => ({
      order_id: o.orderId,
      customer_name: o.customerName,
      customer_phone: o.customerPhone,
      district: o.district,
      address: o.address,
      product_name: o.productName,
      quantity: o.quantity,
      variant: o.variant,
      subtotal: o.subtotal,
      delivery: o.delivery,
      total: o.total,
      payment: o.payment,
      payment_phone: o.paymentPhone,
      payment_txn_id: o.paymentTxnId,
      status: o.status,
      created_at: o.createdAt,
    }));
  } catch { return []; }
}

function saveLocalOrder(data: Record<string, any>) {
  const orders = JSON.parse(localStorage.getItem('imegamart_orders') || '[]');
  orders.unshift(data);
  localStorage.setItem('imegamart_orders', JSON.stringify(orders));
  return { success: true };
}

function updateLocalOrder(orderId: string, updates: Record<string, any>) {
  const orders = JSON.parse(localStorage.getItem('imegamart_orders') || '[]');
  const idx = orders.findIndex((o: any) => o.orderId === orderId);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], ...updates };
    localStorage.setItem('imegamart_orders', JSON.stringify(orders));
  }
  return { success: true };
}

function getLocalCategories(): ApiCategory[] {
  try {
    const cats = JSON.parse(localStorage.getItem('imegamart_categories') || 'null');
    if (!cats) return [];
    return cats.map((c: any, i: number) => ({
      id: parseInt(c.id) || i + 1,
      name: c.name,
      slug: c.slug,
      icon: c.icon || 'ShoppingBasket',
      image_url: null,
      product_count: c.productCount || 0,
      is_active: c.isActive ? 1 : 0,
      sort_order: c.sortOrder || i,
    }));
  } catch { return []; }
}

function addLocalCategory(cat: Record<string, any>) {
  const cats = JSON.parse(localStorage.getItem('imegamart_categories') || '[]');
  cats.push({ ...cat, id: `cat_${Date.now()}`, isActive: true, productCount: 0 });
  localStorage.setItem('imegamart_categories', JSON.stringify(cats));
  return { success: true, id: cats.length };
}

function updateLocalCategory(id: number, updates: Record<string, any>) {
  const cats = JSON.parse(localStorage.getItem('imegamart_categories') || '[]');
  const idx = cats.findIndex((c: any) => parseInt(c.id) === id || c.id === String(id));
  if (idx >= 0) cats[idx] = { ...cats[idx], ...updates };
  localStorage.setItem('imegamart_categories', JSON.stringify(cats));
  return { success: true };
}

function deleteLocalCategory(id: number) {
  const cats = JSON.parse(localStorage.getItem('imegamart_categories') || '[]');
  const filtered = cats.filter((c: any) => parseInt(c.id) !== id && c.id !== String(id));
  localStorage.setItem('imegamart_categories', JSON.stringify(filtered));
  return { success: true };
}
