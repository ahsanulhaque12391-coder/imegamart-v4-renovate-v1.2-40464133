const COURIER_CONFIG_KEY = 'imegamart_courier_config';

export interface PathaoCredentials {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  baseUrl: string;
  enabled: boolean;
}

export interface SteadfastCredentials {
  apiKey: string;
  secretKey: string;
  baseUrl: string;
  enabled: boolean;
}

export interface RedXCredentials {
  apiToken: string;
  storeId: string;
  baseUrl: string;
  enabled: boolean;
}

export interface CourierConfig {
  pathao: PathaoCredentials;
  steadfast: SteadfastCredentials;
  redx: RedXCredentials;
  defaultCourier: 'pathao' | 'steadfast' | 'redx' | 'none';
}

const defaults: CourierConfig = {
  pathao: {
    clientId: '',
    clientSecret: '',
    username: '',
    password: '',
    baseUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    enabled: false,
  },
  steadfast: {
    apiKey: '',
    secretKey: '',
    baseUrl: 'https://portal.packzy.com/api/v1',
    enabled: false,
  },
  redx: {
    apiToken: '',
    storeId: '',
    baseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    enabled: false,
  },
  defaultCourier: 'none',
};

export function getCourierConfig(): CourierConfig {
  try {
    const data = localStorage.getItem(COURIER_CONFIG_KEY);
    if (!data) return defaults;
    const parsed = JSON.parse(data);
    return {
      pathao: { ...defaults.pathao, ...parsed.pathao },
      steadfast: { ...defaults.steadfast, ...parsed.steadfast },
      redx: { ...defaults.redx, ...parsed.redx },
      defaultCourier: parsed.defaultCourier || 'none',
    };
  } catch {
    return defaults;
  }
}

export function saveCourierConfig(config: CourierConfig) {
  localStorage.setItem(COURIER_CONFIG_KEY, JSON.stringify(config));
}
