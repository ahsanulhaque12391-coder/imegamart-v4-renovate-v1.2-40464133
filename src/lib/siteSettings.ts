const SETTINGS_KEY = 'imegamart_site_settings';

export interface PaymentSettings {
  paymentNumber: string;
  bkashChargePercent: number;
  nagadChargeFlat: number;
}

export interface SiteSettings {
  logoUrl: string;
  faviconUrl: string;
  categoryImages: Record<string, string>;
  payment: PaymentSettings;
}

const defaults: SiteSettings = {
  logoUrl: '',
  faviconUrl: '',
  categoryImages: {},
  payment: {
    paymentNumber: '01318736644',
    bkashChargePercent: 1.49,
    nagadChargeFlat: 11.49,
  },
};

export function getSiteSettings(): SiteSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? { ...defaults, ...JSON.parse(data), payment: { ...defaults.payment, ...(JSON.parse(data).payment || {}) } } : defaults;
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
