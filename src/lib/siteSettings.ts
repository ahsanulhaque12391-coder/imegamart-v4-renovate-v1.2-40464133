const SETTINGS_KEY = 'imegamart_site_settings';

export interface PaymentSettings {
  paymentNumber: string;
  bkashChargePercent: number;
  nagadChargeFlat: number;
}

export interface SheetsSyncConfig {
  appScriptUrl: string;
  enabled: boolean;
  lastSyncAt: string;
  autoSyncIntervalHours: number;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  faviconUrl: string;
  categoryImages: Record<string, string>;
  payment: PaymentSettings;
  whatsappUrl: string;
  sheetsSync: SheetsSyncConfig;
}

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
  sheetsSync: {
    appScriptUrl: '',
    enabled: false,
    lastSyncAt: '',
    autoSyncIntervalHours: 5,
  },
};

export function getSiteSettings(): SiteSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return defaults;
    const parsed = JSON.parse(data);
    return {
      ...defaults,
      ...parsed,
      payment: { ...defaults.payment, ...(parsed.payment || {}) },
      sheetsSync: { ...defaults.sheetsSync, ...(parsed.sheetsSync || {}) },
    };
  } catch {
    return defaults;
  }
}

export function saveSiteSettings(settings: SiteSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function applyFavicon(url?: string) {
  const faviconUrl = url || getSiteSettings().faviconUrl;
  if (!faviconUrl) return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = faviconUrl;
}
