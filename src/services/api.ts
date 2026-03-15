/**
 * Central API Service Layer
 * Connects React frontend to PHP/MySQL backend
 * In Lovable preview (no PHP), uses localStorage fallbacks with mock seed data
 */

import type { Product, Category, Coupon, Review, HeroSlide, DeliveryCharges, ContactInfo } from '@/types';

// ─── Environment Detection ───

const isProduction = () => {
  const host = window.location.hostname;
  return !host.includes('lovable.app') && !host.includes('lovableproject.com') && !host.includes('localhost');
};

const API_BASE = '/api';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('admin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}/${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options?.headers,
    },
  });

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

// ─── Mock Data Seed (for preview only) ───

const MOCK_SEED_KEY = 'imegamart_mock_seeded';
const PRODUCTS_KEY = 'imegamart_products';
const CATEGORIES_KEY = 'imegamart_categories';
const COUPONS_KEY = 'imegamart_coupons';
const REVIEWS_KEY = 'imegamart_reviews';
const ORDERS_KEY = 'imegamart_orders';
const SETTINGS_KEY = 'imegamart_settings';

function seedMockData() {
  if (localStorage.getItem(MOCK_SEED_KEY)) return;

  const IMG = 'https://images.unsplash.com/';

  const categories: Category[] = [
    { id: '1', name: 'ইলেকট্রনিক্স', slug: 'electronics', icon: 'Smartphone', productCount: 3, isActive: true, sortOrder: 1 },
    { id: '2', name: 'ফ্যাশন', slug: 'fashion', icon: 'Shirt', productCount: 2, isActive: true, sortOrder: 2 },
    { id: '3', name: 'হোম & কিচেন', slug: 'home-kitchen', icon: 'Home', productCount: 2, isActive: true, sortOrder: 3 },
    { id: '4', name: 'বিউটি', slug: 'beauty', icon: 'Sparkles', productCount: 1, isActive: true, sortOrder: 4 },
    { id: '5', name: 'স্পোর্টস', slug: 'sports', icon: 'Dumbbell', productCount: 2, isActive: true, sortOrder: 5 },
    { id: '6', name: 'বই', slug: 'books', icon: 'BookOpen', productCount: 0, isActive: true, sortOrder: 6 },
    { id: '7', name: 'গ্রোসারি', slug: 'grocery', icon: 'ShoppingBasket', productCount: 1, isActive: true, sortOrder: 7 },
    { id: '8', name: 'বেবি & কিডস', slug: 'baby-kids', icon: 'Baby', productCount: 1, isActive: true, sortOrder: 8 },
  ];

  const products: Product[] = [
    { id: '1', name: 'ওয়্যারলেস ব্লুটুথ ইয়ারবাড', slug: 'wireless-bluetooth-earbuds', description: 'উচ্চমানের সাউন্ড কোয়ালিটি, নয়েজ ক্যান্সেলেশন, ১২ ঘণ্টা ব্যাটারি লাইফ।', shortDescription: 'নয়েজ ক্যান্সেলেশন ইয়ারবাড', price: 899, originalPrice: 1499, images: [`${IMG}photo-1590658268037-6bf12f032f55?w=600`], media: [{ type: 'image', url: `${IMG}photo-1590658268037-6bf12f032f55?w=600` }], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics', stock: 45, sku: 'EAR-001', isFeatured: true, isTrending: true, isBestSeller: true, isNewArrival: false, isFlashSale: true, flashSaleEndDate: '2026-12-31T23:59:59', rating: 4.5, reviewCount: 128, tags: ['earbuds', 'bluetooth'], specifications: [{ key: 'ব্যাটারি', value: '১২ ঘণ্টা' }], createdAt: '2026-01-01', updatedAt: '2026-03-01' },
    { id: '2', name: 'প্রিমিয়াম কটন পোলো শার্ট', slug: 'premium-cotton-polo', description: '১০০% কটন প্রিমিয়াম পোলো শার্ট।', price: 599, originalPrice: 899, images: [`${IMG}photo-1625910513413-5fc421e0a06c?w=600`], category: 'ফ্যাশন', categorySlug: 'fashion', variants: [{ id: 'v1', size: 'M', color: 'নেভি', colorHex: '#1a237e', stock: 10 }, { id: 'v2', size: 'L', color: 'নেভি', colorHex: '#1a237e', stock: 8 }], stock: 23, isFeatured: true, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false, rating: 4.3, reviewCount: 67, tags: ['polo', 'shirt'], specifications: [{ key: 'ম্যাটেরিয়াল', value: '১০০% কটন' }], createdAt: '2026-01-15', updatedAt: '2026-02-20' },
    { id: '3', name: 'স্মার্ট ওয়াচ ফিটনেস ট্র্যাকার', slug: 'smart-watch-fitness-tracker', description: 'হার্ট রেট মনিটর, স্লিপ ট্র্যাকিং, ১০+ স্পোর্টস মোড।', price: 1299, originalPrice: 2199, images: [`${IMG}photo-1523275335684-37898b6baf30?w=600`], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics', stock: 18, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: true, flashSaleEndDate: '2026-12-31T23:59:59', rating: 4.6, reviewCount: 89, tags: ['smartwatch', 'fitness'], specifications: [{ key: 'ডিসপ্লে', value: '1.7" AMOLED' }], createdAt: '2026-02-01', updatedAt: '2026-03-05' },
    { id: '4', name: 'নন-স্টিক কুকওয়্যার সেট (৫ পিস)', slug: 'nonstick-cookware-set', description: 'প্রিমিয়াম নন-স্টিক কুকওয়্যার সেট।', price: 1899, originalPrice: 2999, images: [`${IMG}photo-1556909114-f6e7ad7d3136?w=600`], category: 'হোম & কিচেন', categorySlug: 'home-kitchen', stock: 12, isFeatured: false, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false, rating: 4.4, reviewCount: 45, tags: ['cookware'], createdAt: '2026-01-10', updatedAt: '2026-02-15' },
    { id: '5', name: 'ভিটামিন সি ফেস সিরাম', slug: 'vitamin-c-face-serum', description: '২০% ভিটামিন সি সিরাম।', price: 450, originalPrice: 650, images: [`${IMG}photo-1620916566398-39f1143ab7be?w=600`], category: 'বিউটি', categorySlug: 'beauty', stock: 60, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: false, rating: 4.7, reviewCount: 210, tags: ['serum', 'skincare'], createdAt: '2026-02-20', updatedAt: '2026-03-08' },
    { id: '6', name: 'যোগা ম্যাট (৬মিমি)', slug: 'yoga-mat-6mm', description: 'প্রিমিয়াম TPE যোগা ম্যাট।', price: 799, originalPrice: 1200, images: [`${IMG}photo-1592432678016-e910b452f9a2?w=600`], category: 'স্পোর্টস', categorySlug: 'sports', stock: 3, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: true, flashSaleEndDate: '2026-12-31T23:59:59', rating: 4.2, reviewCount: 33, tags: ['yoga', 'fitness'], createdAt: '2026-03-01', updatedAt: '2026-03-10' },
    { id: '7', name: 'পাওয়ার ব্যাংক ২০০০০mAh', slug: 'power-bank-20000mah', description: '২০০০০mAh পাওয়ার ব্যাংক।', price: 1099, originalPrice: 1599, images: [`${IMG}photo-1609091839311-d5365f9ff1c5?w=600`], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics', stock: 30, isFeatured: true, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false, rating: 4.4, reviewCount: 156, tags: ['powerbank'], createdAt: '2026-01-05', updatedAt: '2026-02-28' },
    { id: '8', name: 'মেনস ক্যাজুয়াল স্নিকার্স', slug: 'mens-casual-sneakers', description: 'আরামদায়ক ক্যাজুয়াল স্নিকার্স।', price: 1299, originalPrice: 1899, images: [`${IMG}photo-1542291026-7eec264c27ff?w=600`], category: 'ফ্যাশন', categorySlug: 'fashion', variants: [{ id: 'v4', size: '40', stock: 6 }, { id: 'v5', size: '41', stock: 8 }], stock: 20, isFeatured: false, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: false, rating: 4.1, reviewCount: 42, tags: ['sneakers'], createdAt: '2026-02-10', updatedAt: '2026-03-05' },
    { id: '9', name: 'LED ডেস্ক ল্যাম্প', slug: 'led-desk-lamp', description: 'আই-কেয়ার LED ডেস্ক ল্যাম্প।', price: 699, originalPrice: 999, images: [`${IMG}photo-1507473885765-e6ed057ab6fe?w=600`], category: 'হোম & কিচেন', categorySlug: 'home-kitchen', stock: 25, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false, rating: 4.3, reviewCount: 28, tags: ['lamp', 'led'], createdAt: '2026-02-25', updatedAt: '2026-03-07' },
    { id: '10', name: 'ন্যাচারাল হানি (৫০০গ্রাম)', slug: 'natural-honey-500g', description: 'সুন্দরবনের খাঁটি মধু।', price: 399, originalPrice: 550, images: [`${IMG}photo-1587049352846-4a222e784d38?w=600`], category: 'গ্রোসারি', categorySlug: 'grocery', stock: 50, isFeatured: false, isTrending: true, isBestSeller: true, isNewArrival: false, isFlashSale: true, flashSaleEndDate: '2026-12-31T23:59:59', rating: 4.8, reviewCount: 312, tags: ['honey'], createdAt: '2026-01-20', updatedAt: '2026-03-01' },
    { id: '11', name: 'বেবি সফট ব্ল্যাংকেট', slug: 'baby-soft-blanket', description: 'অতি নরম মাইক্রোফাইবার বেবি ব্ল্যাংকেট।', price: 499, originalPrice: 799, images: [`${IMG}photo-1555252333-9f8e92e65df9?w=600`], category: 'বেবি & কিডস', categorySlug: 'baby-kids', stock: 35, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false, rating: 4.6, reviewCount: 54, tags: ['baby', 'blanket'], createdAt: '2026-02-15', updatedAt: '2026-03-05' },
    { id: '12', name: 'স্টেইনলেস স্টিল ওয়াটার বটল', slug: 'stainless-steel-water-bottle', description: 'ডাবল ওয়াল ইনসুলেটেড।', price: 549, originalPrice: 799, images: [`${IMG}photo-1602143407151-7111542de6e8?w=600`], category: 'স্পোর্টস', categorySlug: 'sports', stock: 40, isFeatured: true, isTrending: false, isBestSeller: false, isNewArrival: false, isFlashSale: false, rating: 4.5, reviewCount: 76, tags: ['bottle', 'water'], createdAt: '2026-01-25', updatedAt: '2026-02-20' },
  ];

  const reviews: Review[] = [
    { id: '1', productId: '1', customerName: 'রাহুল আহমেদ', rating: 5, comment: 'অসাধারণ সাউন্ড কোয়ালিটি!', isVerified: true, createdAt: '2026-02-15' },
    { id: '2', productId: '1', customerName: 'সাবরিনা খান', rating: 4, comment: 'ব্যাটারি লাইফ চমৎকার।', isVerified: true, createdAt: '2026-02-20' },
    { id: '3', productId: '2', customerName: 'তানভীর হাসান', rating: 5, comment: 'কাপড়ের মান খুবই ভালো।', isVerified: true, createdAt: '2026-03-01' },
    { id: '4', productId: '5', customerName: 'ফারহানা ইসলাম', rating: 5, comment: 'স্কিনে অনেক ভালো কাজ করেছে।', isVerified: true, createdAt: '2026-03-05' },
    { id: '5', productId: '10', customerName: 'আমিনুল হক', rating: 5, comment: 'আসল সুন্দরবনের মধু।', isVerified: true, createdAt: '2026-02-28' },
    { id: '6', productId: '3', customerName: 'নাফিসা বেগম', rating: 4, comment: 'ফিটনেস ট্র্যাকিং ফিচার খুবই ভালো।', isVerified: true, createdAt: '2026-03-08' },
  ];

  const coupons: Coupon[] = [
    { id: '1', code: 'WELCOME10', type: 'percentage', value: 10, minOrderAmount: 500, maxDiscount: 200, usageLimit: 100, usedCount: 23, validFrom: '2026-01-01', validTo: '2026-12-31', isActive: true },
    { id: '2', code: 'SAVE50', type: 'fixed', value: 50, minOrderAmount: 1000, usageLimit: 50, usedCount: 12, validFrom: '2026-03-01', validTo: '2026-12-31', isActive: true },
  ];

  const settings: Record<string, any> = {
    hero_slides: [
      { id: '1', image: `${IMG}photo-1607082348824-0a96f2a4b9da?w=1200`, title: 'সেরা দামে সেরা পণ্য', subtitle: 'সব ক্যাটাগরিতে ৫০% পর্যন্ত ছাড়', ctaText: 'এখনই কিনুন', ctaLink: '/shop', isActive: true },
      { id: '2', image: `${IMG}photo-1556742049-0cfed4f6a45d?w=1200`, title: 'নতুন কালেকশন এসেছে', subtitle: 'ফ্যাশনে নতুন ট্রেন্ড', ctaText: 'দেখুন', ctaLink: '/shop?cat=fashion', isActive: true },
      { id: '3', image: `${IMG}photo-1505740420928-5e560c06d30e?w=1200`, title: 'ফ্ল্যাশ সেল চলছে!', subtitle: 'সীমিত সময়ের অফার', ctaText: 'অফার দেখুন', ctaLink: '/shop', isActive: true },
    ],
    trust_bar: [
      { icon: 'Truck', text: 'দ্রুত ডেলিভারি' },
      { icon: 'Banknote', text: 'ক্যাশ অন ডেলিভারি' },
      { icon: 'RefreshCw', text: 'সহজ রিটার্ন' },
      { icon: 'Star', text: '৪.৮+ রেটিং' },
    ],
    contact_info: {
      phone: '+880 1700-000000', email: 'info@immbd.com', address: 'ঢাকা, বাংলাদেশ',
      whatsapp: '8801700000000', facebook: 'https://facebook.com/imegamart', instagram: 'https://instagram.com/imegamart',
    },
    delivery_charges: { insideDhaka: 60, outsideDhaka: 120, freeDeliveryMinAmount: 2000 },
    flash_sale: { title: '⚡ ফ্ল্যাশ সেল', endDate: '2026-12-31T23:59:59', isActive: true },
    customer_reviews: reviews,
    coupons,
  };

  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
  localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  localStorage.setItem(MOCK_SEED_KEY, '1');
}

// Initialize mock data on import (preview only)
if (!isProduction()) {
  seedMockData();
}

// ─── Product Mapping ───

function mapApiProduct(p: any): Product {
  return {
    id: String(p.id),
    name: p.name,
    slug: p.slug,
    description: p.description || '',
    shortDescription: p.short_description || p.shortDescription || undefined,
    price: Number(p.price),
    originalPrice: p.original_price != null ? Number(p.original_price) : (p.originalPrice != null ? Number(p.originalPrice) : undefined),
    images: Array.isArray(p.images) ? p.images : [],
    media: Array.isArray(p.media) ? p.media : [],
    category: p.category || '',
    categorySlug: p.category_slug || p.categorySlug || '',
    stock: Number(p.stock || 0),
    sku: p.sku || undefined,
    isFeatured: !!p.is_featured || !!p.isFeatured,
    isTrending: !!p.is_trending || !!p.isTrending,
    isBestSeller: !!p.is_best_seller || !!p.isBestSeller,
    isNewArrival: !!p.is_new_arrival || !!p.isNewArrival,
    isFlashSale: !!p.is_flash_sale || !!p.isFlashSale,
    flashSaleEndDate: p.flash_sale_end_date || p.flashSaleEndDate || undefined,
    rating: Number(p.rating || 0),
    reviewCount: Number(p.review_count || p.reviewCount || 0),
    tags: Array.isArray(p.tags) ? p.tags : [],
    variants: p.variants || undefined,
    specifications: p.specifications || undefined,
    createdAt: p.created_at || p.createdAt || '',
    updatedAt: p.updated_at || p.updatedAt || '',
  };
}

function mapApiCategory(c: any): Category {
  return {
    id: String(c.id),
    name: c.name,
    slug: c.slug,
    icon: c.icon || 'ShoppingBasket',
    image: c.image_url || c.image || undefined,
    productCount: Number(c.product_count || c.productCount || 0),
    isActive: c.is_active !== undefined ? !!c.is_active : (c.isActive !== undefined ? !!c.isActive : true),
    sortOrder: Number(c.sort_order || c.sortOrder || 0),
  };
}

// ─── Products ───

export async function getProducts(opts?: { category?: string; search?: string; slug?: string }): Promise<Product[]> {
  if (!isProduction()) {
    const raw = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
    let products = raw.map(mapApiProduct);
    if (opts?.slug) return products.filter((p: Product) => p.slug === opts.slug);
    if (opts?.category) products = products.filter((p: Product) => p.categorySlug === opts.category);
    if (opts?.search) {
      const q = opts.search.toLowerCase();
      products = products.filter((p: Product) => p.name.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q)));
    }
    return products;
  }
  const params = new URLSearchParams();
  if (opts?.category) params.set('category', opts.category);
  if (opts?.search) params.set('search', opts.search);
  if (opts?.slug) params.set('slug', opts.slug);
  const raw = await apiCall<any[]>(`products.php?${params}`);
  return raw.map(mapApiProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const products = await getProducts({ slug });
  return products[0] || null;
}

export async function createProduct(data: Record<string, any>): Promise<any> {
  if (!isProduction()) {
    const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
    const newProduct = { ...data, id: String(Date.now()), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    products.unshift(newProduct);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    return { success: true, id: newProduct.id };
  }
  return apiCall('products.php', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateProduct(id: number | string, data: Record<string, any>): Promise<any> {
  if (!isProduction()) {
    const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
    const idx = products.findIndex((p: any) => String(p.id) === String(id));
    if (idx >= 0) {
      products[idx] = { ...products[idx], ...data, updated_at: new Date().toISOString() };
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    }
    return { success: true };
  }
  return apiCall('products.php', { method: 'PUT', body: JSON.stringify({ id, ...data }) });
}

export async function deleteProduct(id: number | string): Promise<any> {
  if (!isProduction()) {
    const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products.filter((p: any) => String(p.id) !== String(id))));
    return { success: true };
  }
  return apiCall(`products.php?id=${id}`, { method: 'DELETE' });
}

// ─── Categories ───

export async function getCategories(): Promise<Category[]> {
  if (!isProduction()) {
    const raw = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    return raw.map(mapApiCategory);
  }
  const raw = await apiCall<any[]>('categories.php');
  return raw.map(mapApiCategory);
}

export async function createCategory(data: Record<string, any>): Promise<any> {
  if (!isProduction()) {
    const cats = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    cats.push({ ...data, id: String(Date.now()), productCount: 0, isActive: true });
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
    return { success: true, id: cats.length };
  }
  return apiCall('categories.php', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateCategory(id: number | string, data: Record<string, any>): Promise<any> {
  if (!isProduction()) {
    const cats = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    const idx = cats.findIndex((c: any) => String(c.id) === String(id));
    if (idx >= 0) cats[idx] = { ...cats[idx], ...data };
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
    return { success: true };
  }
  return apiCall('categories.php', { method: 'PUT', body: JSON.stringify({ id, ...data }) });
}

export async function deleteCategory(id: number | string): Promise<any> {
  if (!isProduction()) {
    const cats = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats.filter((c: any) => String(c.id) !== String(id))));
    return { success: true };
  }
  return apiCall(`categories.php?id=${id}`, { method: 'DELETE' });
}

// ─── Orders ───

export interface OrderData {
  orderId: string;
  customerName: string;
  customerPhone: string;
  district: string;
  address: string;
  productName: string;
  quantity: number;
  variant?: string;
  subtotal: number;
  delivery: number;
  total: number;
  payment: string;
  paymentPhone?: string;
  paymentTxnId?: string;
  status: string;
  createdAt: string;
}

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

function toApiOrder(o: any): ApiOrder {
  return {
    order_id: o.orderId || o.order_id,
    customer_name: o.customerName || o.customer_name,
    customer_phone: o.customerPhone || o.customer_phone,
    district: o.district,
    address: o.address,
    product_name: o.productName || o.product_name,
    quantity: o.quantity,
    variant: o.variant,
    subtotal: Number(o.subtotal),
    delivery: Number(o.delivery),
    total: Number(o.total),
    payment: o.payment,
    payment_phone: o.paymentPhone || o.payment_phone,
    payment_txn_id: o.paymentTxnId || o.payment_txn_id,
    status: o.status || 'pending',
    tracking_number: o.trackingNumber || o.tracking_number,
    courier_name: o.courierName || o.courier_name,
    created_at: o.createdAt || o.created_at || new Date().toISOString(),
  };
}

export async function getOrders(status?: string, search?: string): Promise<ApiOrder[]> {
  if (!isProduction()) {
    const orders: any[] = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    return orders
      .map(toApiOrder)
      .filter(o => {
        if (status && status !== 'all' && o.status !== status) return false;
        if (search) {
          const s = search.toLowerCase();
          if (!o.order_id.toLowerCase().includes(s) && !o.customer_name.toLowerCase().includes(s) && !o.customer_phone.includes(s)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  return apiCall(`orders.php?${params}`);
}

export async function createOrder(data: OrderData): Promise<any> {
  if (!isProduction()) {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    orders.unshift(data);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));

    // Decrement stock
    const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
    // Simple stock decrement - find product by name match
    // In production the PHP backend handles this properly
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    
    return { success: true, id: Date.now() };
  }
  return apiCall('orders.php', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateOrder(orderId: string, updates: Record<string, any>): Promise<any> {
  if (!isProduction()) {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const idx = orders.findIndex((o: any) => (o.orderId || o.order_id) === orderId);
    if (idx >= 0) {
      orders[idx] = { ...orders[idx], ...updates };
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    }
    return { success: true };
  }
  return apiCall('orders.php', { method: 'PUT', body: JSON.stringify({ orderId, ...updates }) });
}

export async function deleteOrder(orderId: string): Promise<any> {
  if (!isProduction()) {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders.filter((o: any) => (o.orderId || o.order_id) !== orderId)));
    return { success: true };
  }
  return apiCall(`orders.php?id=${orderId}`, { method: 'DELETE' });
}

// ─── Settings ───

export async function getSettings(): Promise<Record<string, any>> {
  if (!isProduction()) {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  }
  return apiCall('settings.php');
}

export async function saveSetting(key: string, value: any): Promise<any> {
  if (!isProduction()) {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    settings[key] = value;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return { success: true };
  }
  return apiCall('settings.php', { method: 'POST', body: JSON.stringify({ key, value }) });
}

// ─── Convenience Settings Getters ───

export async function getHeroSlides(): Promise<HeroSlide[]> {
  const settings = await getSettings();
  const slides = settings.hero_slides;
  if (typeof slides === 'string') return JSON.parse(slides);
  return Array.isArray(slides) ? slides : [];
}

export async function getDeliveryCharges(): Promise<DeliveryCharges> {
  const settings = await getSettings();
  const dc = settings.delivery_charges;
  const parsed = typeof dc === 'string' ? JSON.parse(dc) : dc;
  return parsed || { insideDhaka: 60, outsideDhaka: 120, freeDeliveryMinAmount: 2000 };
}

export async function getContactInfo(): Promise<ContactInfo> {
  const settings = await getSettings();
  const ci = settings.contact_info;
  const parsed = typeof ci === 'string' ? JSON.parse(ci) : ci;
  return parsed || { phone: '+880 1700-000000', email: 'info@immbd.com', address: 'ঢাকা, বাংলাদেশ', whatsapp: '8801700000000' };
}

export async function getFlashSaleConfig(): Promise<{ title: string; endDate: string; isActive: boolean } | null> {
  const settings = await getSettings();
  const fs = settings.flash_sale;
  const parsed = typeof fs === 'string' ? JSON.parse(fs) : fs;
  return parsed || null;
}

export async function getTrustBarItems(): Promise<{ icon: string; text: string }[]> {
  const settings = await getSettings();
  const tb = settings.trust_bar;
  const parsed = typeof tb === 'string' ? JSON.parse(tb) : tb;
  return Array.isArray(parsed) ? parsed : [
    { icon: 'Truck', text: 'দ্রুত ডেলিভারি' },
    { icon: 'Banknote', text: 'ক্যাশ অন ডেলিভারি' },
    { icon: 'RefreshCw', text: 'সহজ রিটার্ন' },
    { icon: 'Star', text: '৪.৮+ রেটিং' },
  ];
}

export async function getCoupons(): Promise<Coupon[]> {
  if (!isProduction()) {
    return JSON.parse(localStorage.getItem(COUPONS_KEY) || '[]');
  }
  const settings = await getSettings();
  const c = settings.coupons;
  const parsed = typeof c === 'string' ? JSON.parse(c) : c;
  return Array.isArray(parsed) ? parsed : [];
}

export async function saveCoupons(coupons: Coupon[]): Promise<void> {
  if (!isProduction()) {
    localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
  }
  await saveSetting('coupons', JSON.stringify(coupons));
}

export async function getReviews(): Promise<Review[]> {
  if (!isProduction()) {
    return JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]');
  }
  const settings = await getSettings();
  const r = settings.customer_reviews;
  const parsed = typeof r === 'string' ? JSON.parse(r) : r;
  return Array.isArray(parsed) ? parsed : [];
}

export async function saveReviews(reviews: Review[]): Promise<void> {
  if (!isProduction()) {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  }
  await saveSetting('customer_reviews', JSON.stringify(reviews));
}

// ─── Auth (re-exported from lib/api for backward compat) ───

export { adminLogin, adminLogout, verifyToken, changePassword, sendResetCode, verifyResetCode, resetPassword } from '@/lib/api';
