import { getSettings, saveSetting } from '@/services/api';

const TRACKING_KEY = 'imegamart_tracking';

export interface TrackingConfig {
  fbPixelId: string;
  fbPixelEnabled: boolean;
  fbAccessToken: string;
  fbDomainVerification: string;
  fbTestEventCode: string;
  gtmId: string;
  gtmEnabled: boolean;
  ga4Id: string;
  ga4Enabled: boolean;
  tiktokPixelId: string;
  tiktokPixelEnabled: boolean;
  tiktokAccessToken: string;
}

const defaults: TrackingConfig = {
  fbPixelId: '',
  fbPixelEnabled: false,
  fbAccessToken: '',
  fbDomainVerification: '',
  fbTestEventCode: '',
  gtmId: '',
  gtmEnabled: false,
  ga4Id: '',
  ga4Enabled: false,
  tiktokPixelId: '',
  tiktokPixelEnabled: false,
  tiktokAccessToken: '',
};

export function getTrackingConfig(): TrackingConfig {
  try {
    const data = localStorage.getItem(TRACKING_KEY);
    return data ? { ...defaults, ...JSON.parse(data) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveTrackingConfig(config: TrackingConfig): void {
  localStorage.setItem(TRACKING_KEY, JSON.stringify(config));
}

/** Load tracking config from backend API */
export async function loadTrackingConfigFromApi(): Promise<TrackingConfig> {
  try {
    const remote = await getSettings();
    const tracking = remote.tracking_config;
    if (tracking) {
      const parsed = typeof tracking === 'string' ? JSON.parse(tracking) : tracking;
      const merged = { ...defaults, ...parsed };
      localStorage.setItem(TRACKING_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch {
    // API unavailable
  }
  return getTrackingConfig();
}

/** Persist tracking config to both localStorage and backend API */
export async function persistTrackingConfig(config: TrackingConfig): Promise<void> {
  localStorage.setItem(TRACKING_KEY, JSON.stringify(config));
  await saveSetting('tracking_config', config);
}
