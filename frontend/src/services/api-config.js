export function resolveApiBase(value, {production = false} = {}) {
  const base = String(value || '').trim().replace(/\/+$/, '');
  if (!base && !production) return '/api';
  if (!base) throw new Error('Set VITE_API_URL to the deployed backend HTTPS URL ending in /api before building.');
  let url;
  try { url = new URL(base); } catch { throw new Error('VITE_API_URL must be an absolute API URL ending in /api.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/api') {
    throw new Error('VITE_API_URL must be an HTTP(S) URL ending in /api, without credentials, query or fragment.');
  }
  if (production && (url.protocol !== 'https:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname))) {
    throw new Error('Production VITE_API_URL must use HTTPS and a public backend hostname.');
  }
  return base;
}
