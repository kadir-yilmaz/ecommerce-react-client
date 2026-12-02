const isProd = import.meta.env.PROD;
const prodApiOrigin = 'https://ecommerceapi.kadiryilmaz.online';

export const environment = {
  production: isProd,
  baseUrl: import.meta.env.VITE_API_URL || (isProd ? `${prodApiOrigin}/api` : 'http://localhost:5025/api'),
  baseSignalRUrl: import.meta.env.VITE_SIGNALR_URL || (isProd ? `${prodApiOrigin}/` : 'http://localhost:5025/'),
};
