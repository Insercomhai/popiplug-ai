import { appConfig } from './config';

export async function apiGet(path) {
  const response = await fetch(`${appConfig.apiUrl}${path}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

export async function apiPost(path, body) {
  const response = await fetch(`${appConfig.apiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}
