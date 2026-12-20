import { appConfig } from './config';

function getTokens() {
  if (typeof window === 'undefined') return {};
  return {
    accessToken: window.localStorage.getItem('popiplug_token'),
    refreshToken: window.localStorage.getItem('popiplug_refresh_token')
  };
}

function authHeaders() {
  const { accessToken } = getTokens();
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

async function refreshAccessToken() {
  const { refreshToken } = getTokens();
  if (!refreshToken) return false;
  const response = await fetch(`${appConfig.apiUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.accessToken) return false;
  window.localStorage.setItem('popiplug_token', data.accessToken);
  if (data.refreshToken) window.localStorage.setItem('popiplug_refresh_token', data.refreshToken);
  return true;
}

async function apiFetch(path, options = {}, retry = true) {
  const response = await fetch(`${appConfig.apiUrl}${path}`, {
    ...options,
    headers: { ...(options.headers || {}), ...authHeaders() }
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && retry && typeof window !== 'undefined' && await refreshAccessToken()) {
    return apiFetch(path, options, false);
  }
  if (!response.ok) throw new Error(data.message || `API error ${response.status}`);
  return data;
}

export async function apiGet(path) {
  return apiFetch(path, { cache: 'no-store' });
}

export async function apiPost(path, body) {
  return apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}
export async function apiPut(path, body) {
  return apiFetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

export async function apiDelete(path) {
  return apiFetch(path, { method: 'DELETE' });
}
