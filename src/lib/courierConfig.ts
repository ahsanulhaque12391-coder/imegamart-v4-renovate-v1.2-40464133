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

export interface CourierConfig {
  pathao: PathaoCredentials;
  steadfast: SteadfastCredentials;
  defaultCourier: 'pathao' | 'steadfast' | 'none';
}

const defaults: CourierConfig = {
  pathao: {
    clientId: '',
    clientSecret: '',
    username: '',
    password: '',
    baseUrl: 'https://hermes-api.p-stageenv.xyz/aladdin/api/v1',
    enabled: false,
  },
  steadfast: {
    apiKey: '',
    secretKey: '',
    baseUrl: 'https://portal.steadfast.com.bd/api/v1',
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
      defaultCourier: parsed.defaultCourier || 'none',
    };
  } catch {
    return defaults;
  }
}

export function saveCourierConfig(config: CourierConfig) {
  localStorage.setItem(COURIER_CONFIG_KEY, JSON.stringify(config));
}
