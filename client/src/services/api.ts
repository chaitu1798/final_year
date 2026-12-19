export const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

type ColdStartListener = (wakingUp: boolean) => void;
const listeners = new Set<ColdStartListener>();
let slowRequestsCount = 0;

export function subscribeColdStart(listener: ColdStartListener): () => void {
  listeners.add(listener);
  listener(slowRequestsCount > 0);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners() {
  const active = slowRequestsCount > 0;
  listeners.forEach((fn) => fn(active));
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  retries = 1
): Promise<T> {
  const token = localStorage.getItem('yojana_token');

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let markedSlow = false;
  const timer = setTimeout(() => {
    markedSlow = true;
    slowRequestsCount++;
    notifyListeners();
  }, 3000);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const err: any = new Error(data.message || `Request failed with status ${response.status}`);
      err.status = response.status;
      throw err;
    }

    return data;
  } catch (err: any) {
    // Auto-retry once on transient network errors (not HTTP 4xx/5xx or aborted navigation)
    if (retries > 0 && !err?.status && err?.name !== 'AbortError') {
      return apiRequest<T>(endpoint, options, retries - 1);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (markedSlow) {
      slowRequestsCount = Math.max(0, slowRequestsCount - 1);
      notifyListeners();
    }
  }
}
