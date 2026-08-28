import { environment } from '../config/environment';

export function getProductImageUrl(path?: string, baseUrl?: string): string {
  if (!path || path.trim() === '') {
    return '/assets/default-product.png';
  }

  const normalizedPath = path.replace(/\\/g, '/').trim();
  if (/^https?:\/\//i.test(normalizedPath)) {
    return normalizedPath;
  }

  // Determine base host
  const defaultHost = environment.baseUrl.replace(/\/api\/?$/, '');
  const rawBase = (baseUrl && baseUrl.trim().length > 0) ? baseUrl : defaultHost;
  const sanitizedBaseUrl = rawBase.replace(/\/+$/, '');

  // Simple baseUrl + path join (matching Angular's approach)
  if (normalizedPath.startsWith('/')) {
    return `${sanitizedBaseUrl}${normalizedPath}`;
  }

  return `${sanitizedBaseUrl}/${normalizedPath}`;
}
