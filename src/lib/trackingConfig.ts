const TRACKING_KEY = 'imegamart_tracking';

export interface TrackingConfig {
  fbPixelId: string;
  fbPixelEnabled: boolean;
  gtmId: string;
  gtmEnabled: boolean;
  ga4Id: string;
  ga4Enabled: boolean;
}

const defaults: TrackingConfig = {
  fbPixelId: '',
  fbPixelEnabled: false,
  gtmId: '',
  gtmEnabled: false,
  ga4Id: '',
  ga4Enabled: false,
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
