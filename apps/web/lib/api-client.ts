const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export type ApiResponse<T> = { success: boolean; data: T; message?: string; code?: string; details?: unknown };

export function getToken() {
  if (typeof window === 'undefined') return undefined;
  return localStorage.getItem('clinicops.accessToken') ?? undefined;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers
    },
    cache: 'no-store'
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) throw new Error(payload.message ?? 'Request failed');
  return payload.data as T;
}


export async function apiFormData<T>(path: string, formData: FormData, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    method: init.method ?? 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers
    },
    body: formData,
    cache: 'no-store'
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) throw new Error(payload.message ?? 'Request failed');
  return payload.data as T;
}
