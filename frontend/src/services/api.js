import {resolveApiBase} from './api-config';
const baseUrl = resolveApiBase(import.meta.env.VITE_API_URL, {production: import.meta.env.PROD});

export async function api(path, options = {}) {
  const token = localStorage.getItem('prince-token');
  const url = baseUrl + path;
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (cause) {
    if (cause.name === 'AbortError') throw cause;
    const message = cause.name === 'TimeoutError' ? 'The API request timed out' : cause.message;
    throw Object.assign(new Error(`${message} (${url})`, { cause }), { unavailable: true });
  }

  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : null;
  if (!response.ok || data === null) {
    const message = data?.message || (response.ok ? 'Expected JSON from the API' : 'API request failed');
    throw Object.assign(new Error(message), {
      status: response.status,
      unavailable: [502, 503, 504].includes(response.status),
    });
  }
  return data;
}

