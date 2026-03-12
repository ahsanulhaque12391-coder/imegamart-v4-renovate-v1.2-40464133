/**
 * Local data store for categories, products, and orders
 * Persists to localStorage for admin CRUD operations
 */

import { categories as defaultCategories } from '@/data/mockData';
import { getStoredOrders, type StoredOrder } from './sheetsSync';
import type { Category } from '@/types';

const CATEGORIES_KEY = 'imegamart_categories';

// ─── Categories ───

export function getCategories(): Category[] {
  try {
    const saved = localStorage.getItem(CATEGORIES_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [...defaultCategories];
}

export function saveCategories(cats: Category[]) {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
}

export function addCategory(cat: Omit<Category, 'id'>): Category {
  const cats = getCategories();
  const newCat: Category = { ...cat, id: `cat_${Date.now()}` };
  cats.push(newCat);
  saveCategories(cats);
  return newCat;
}

export function updateCategory(id: string, updates: Partial<Category>) {
  const cats = getCategories();
  const idx = cats.findIndex(c => c.id === id);
  if (idx >= 0) {
    cats[idx] = { ...cats[idx], ...updates };
    saveCategories(cats);
  }
}

export function deleteCategory(id: string) {
  const cats = getCategories().filter(c => c.id !== id);
  saveCategories(cats);
}

// ─── Orders (read from sheetsSync localStorage) ───

export function getAllOrders(): StoredOrder[] {
  return getStoredOrders();
}

export function updateOrderStatusInStore(orderId: string, status: string) {
  const orders = getStoredOrders();
  const idx = orders.findIndex(o => o.orderId === orderId);
  if (idx >= 0) {
    orders[idx].status = status;
    localStorage.setItem('imegamart_orders', JSON.stringify(orders));
  }
}
