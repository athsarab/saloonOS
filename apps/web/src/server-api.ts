import 'server-only';
import { cookies } from 'next/headers';
export const apiBase = () => {
  const apiUrl = process.env.API_URL ?? (process.env.NODE_ENV === 'production' ? undefined : 'http://127.0.0.1:3000');
  if (!apiUrl) throw new Error('API_URL must be configured with an HTTPS endpoint in production.');

  let parsed: URL;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error('API_URL must be an absolute HTTPS URL in production.');
  }

  const localDevelopmentHttp = process.env.NODE_ENV !== 'production'
    && parsed.protocol === 'http:'
    && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !localDevelopmentHttp) {
    throw new Error('API_URL must use HTTPS, except for loopback development endpoints.');
  }

  return apiUrl.replace(/\/$/, '') + '/v1';
};

export async function serverGet(path: string) {
  const token = (await cookies()).get('salonos_access')?.value;
  if (!token) return null;
  const response = await fetch(apiBase() + path, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!response.ok) return null;
  return response.json();
}
