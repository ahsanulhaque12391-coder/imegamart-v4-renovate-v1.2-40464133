import { create } from 'zustand';
import { getSettings, saveSetting } from '@/services/api';
import type { PaginationStyle } from '@/components/product/ProductGrid';

const SETTINGS_KEY = 'imegamart_site_settings';

export interface PaymentSettings {
  paymentNumber: string;
  bkashChargePercent: number;
  nagadChargeFlat: number;
}

export interface HeroOverlaySettings {
  enabled: boolean;
  blurLevel: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  bgOpacity: number; // 0-50
}

export type SectionFilterType = 'featured' | 'trending' | 'bestSeller' | 'newArrival' | 'flashSale' | 'all';

export interface HomeSectionConfig {
  id: string;
  title: string;
  icon: string; // lucide icon name
  filter: SectionFilterType;
  visible: boolean;
  scrollable: boolean;
  sortOrder: number;
  /** How many products to show (default 12 for grid, 20 for scrollable) */
  productCount?: number;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  faviconUrl: string;
  categoryImages: Record<string, string>;
  payment: PaymentSettings;
  whatsappUrl: string;
  heroOverlay: HeroOverlaySettings;
  googleSheetWebhookUrl: string;
  homeSections: HomeSectionConfig[];
  livePurchaseNotification: boolean;
  paginationStyle: PaginationStyle;
}

const defaultHeroOverlay: HeroOverlaySettings = {
  enabled: true,
  blurLevel: 'sm',
  bgOpacity: 20,
};

export const defaultHomeSections: HomeSectionConfig[] = [
  { id: 'featured', title: '⭐ ফিচার্ড প্রোডাক্ট', icon: 'Star', filter: 'featured', visible: true, scrollable: true, sortOrder: 1 },
  { id: 'trending', title: '🔥 ট্রেন্ডিং', icon: 'TrendingUp', filter: 'trending', visible: true, scrollable: true, sortOrder: 2 },
  { id: 'bestSeller', title: '🏆 বেস্ট সেলার', icon: 'Award', filter: 'bestSeller', visible: true, scrollable: true, sortOrder: 3 },
  { id: 'newArrival', title: '🆕 নতুন পণ্য', icon: 'Sparkles', filter: 'newArrival', visible: true, scrollable: true, sortOrder: 4 },
];

const defaults: SiteSettings = {
  siteName: 'I Mega Mart',
  siteTagline: 'I Mega Mart Administration',
  logoUrl: '',
  faviconUrl: '',
  categoryImages: {},
  payment: {
    paymentNumber: '01318736644',
    bkashChargePercent: 1.49,
    nagadChargeFlat: 11.49,
  },
  whatsappUrl: 'https://wa.me/8801700000000',
  heroOverlay: defaultHeroOverlay,
  googleSheetWebhookUrl: '',
  homeSections: defaultHomeSections,
  livePurchaseNotification: true,
  paginationStyle: 'numbered',
};

function readFromStorage(): SiteSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return defaults;
    const parsed = JSON.parse(data);
    return {
      ...defaults,
      ...parsed,
      payment: { ...defaults.payment, ...(parsed.payment || {}) },
      heroOverlay: { ...defaultHeroOverlay, ...(parsed.heroOverlay || {}) },
      homeSections: parsed.homeSections?.length ? parsed.homeSections : defaultHomeSections,
    };
  } catch {
    return defaults;
  }
}

// ── Zustand store for reactive settings ──
interface SiteSettingsStore {
  settings: SiteSettings;
  loaded: boolean;
  setSettings: (s: SiteSettings) => void;
}

export const useSiteSettingsStore = create<SiteSettingsStore>((set) => ({
  settings: readFromStorage(),
  loaded: false,
  setSettings: (s) => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    set({ settings: s, loaded: true });
  },
}));

/** Hook to get reactive site settings */
export function useSiteSettings(): SiteSettings {
  return useSiteSettingsStore((s) => s.settings);
}

/** Legacy non-reactive getter (for non-component code) */
export function getSiteSettings(): SiteSettings {
  return useSiteSettingsStore.getState().settings;
}

export function saveSiteSettings(settings: SiteSettings) {
  useSiteSettingsStore.getState().setSettings(settings);
}

/** Load settings from backend API and update store + localStorage */
export async function loadSiteSettingsFromApi(): Promise<SiteSettings> {
  try {
    const remote = await getSettings();
    const branding = remote.site_branding;
    if (branding) {
      const parsed = typeof branding === 'string' ? JSON.parse(branding) : branding;
      const merged: SiteSettings = {
        ...defaults,
        ...parsed,
        payment: { ...defaults.payment, ...(parsed.payment || {}) },
        heroOverlay: { ...defaultHeroOverlay, ...(parsed.heroOverlay || {}) },
        homeSections: parsed.homeSections?.length ? parsed.homeSections : defaultHomeSections,
      };
      useSiteSettingsStore.getState().setSettings(merged);
      return merged;
    }
  } catch {
    // API unavailable — use local cache
  }
  return getSiteSettings();
}

/** Persist settings to both store and backend API */
export async function persistSiteSettings(settings: SiteSettings): Promise<void> {
  useSiteSettingsStore.getState().setSettings(settings);
  await saveSetting('site_branding', settings);
}

export function applyFavicon(url?: string) {
  const faviconUrl = url || getSiteSettings().faviconUrl;
  if (!faviconUrl) return;
  // Remove all existing favicon links to avoid conflicts
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]').forEach(el => el.remove());
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = faviconUrl;
  if (faviconUrl.endsWith('.png')) link.type = 'image/png';
  else if (faviconUrl.endsWith('.svg')) link.type = 'image/svg+xml';
  else link.type = 'image/x-icon';
  document.head.appendChild(link);
}
