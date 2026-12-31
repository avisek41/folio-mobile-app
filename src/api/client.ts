import { getApiBaseUrl } from './config';
import { ApiError, extractApiMessage } from './errors';
import { tokenStorage } from './tokenStorage';
import type { TokenPair } from './types';

type AuthMode = boolean | 'optional';

type RequestOptions = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  auth?: AuthMode;
  skipRefresh?: boolean;
  query?: Record<string, string | number | boolean | undefined>;
};

type SessionListener = () => void;

const AUTH_PATHS_WITHOUT_REFRESH = new Set([
  '/auth/login',
  '/auth/refresh',
  '/users',
]);

let refreshInFlight: Promise<TokenPair> | null = null;
const sessionExpiredListeners = new Set<SessionListener>();

export function onSessionExpired(listener: SessionListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired() {
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(path, `${getApiBaseUrl()}/`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function rawRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined && !options.formData) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.auth) {
    const accessToken = await tokenStorage.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    } else if (options.auth === true) {
      throw new ApiError(401, 'Please sign in to continue');
    }
  }

  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body: options.formData
      ? options.formData
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const payload = await parseBody(response);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractApiMessage(payload, `Request failed (${response.status})`),
      payload,
    );
  }

  return payload as T;
}

async function refreshTokens(): Promise<TokenPair> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) {
        throw new ApiError(401, 'Session expired. Please sign in again.');
      }

      const tokens = await rawRequest<TokenPair>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        skipRefresh: true,
      });
      await tokenStorage.setTokens(tokens);
      return tokens;
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (error) {
    const shouldRefresh =
      error instanceof ApiError &&
      error.status === 401 &&
      !options.skipRefresh &&
      options.auth !== false &&
      !AUTH_PATHS_WITHOUT_REFRESH.has(path);

    if (!shouldRefresh) {
      throw error;
    }

    try {
      await refreshTokens();
    } catch (refreshError) {
      await tokenStorage.clear();
      notifySessionExpired();
      throw refreshError;
    }

    return rawRequest<T>(path, { ...options, skipRefresh: true });
  }
}

export async function apiHealthRequest(): Promise<{
  ok: boolean;
  status: number;
  body: unknown;
}> {
  const response = await fetch(buildUrl('/health'), {
    headers: { Accept: 'application/json' },
  });
  const body = await parseBody(response);
  return { ok: response.ok, status: response.status, body };
}
