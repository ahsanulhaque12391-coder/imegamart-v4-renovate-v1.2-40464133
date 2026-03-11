const SETTINGS_KEY = 'imegamart_site_settings';

export interface SiteSettings {
  logoUrl: string;
  faviconUrl: string;
  categoryImages: Record<string, string>; // categoryId -> imageUrl
}

const defaults: SiteSettings = {
  logoUrl: '',
  faviconUrl: '',
  categoryImages: {},
};

export function getSiteSettings(): SiteSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? { ...defaults, ...JSON.parse(data) } : defaults;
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
