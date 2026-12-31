export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const NETWORK_ERROR_PATTERNS = [
  'fetch failed',
  'failed to fetch',
  'network request failed',
  'networkerror',
  'connectexception',
  'econnrefused',
  'enotfound',
  'ehostunreach',
  'unable to resolve host',
  'connection refused',
  'socketexception',
  'timed out',
  'timeout',
];

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isBackendUnavailableError(error: unknown): boolean {
  if (isApiError(error)) {
    return error.status === 502 || error.status === 503 || error.status === 504;
  }
  if (error instanceof Error && error.message) {
    const normalized = error.message.toLowerCase();
    return NETWORK_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern));
  }
  return false;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function extractApiMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const message = (payload as { message?: unknown }).message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message)) {
    const parts = message.filter((item): item is string => typeof item === 'string');
    if (parts.length > 0) return parts.join('\n');
  }
  if (message && typeof message === 'object') {
    const nested = message as { status?: string; database?: string };
    if (nested.status || nested.database) {
      return `API ${nested.status ?? 'error'}, database ${nested.database ?? 'unknown'}`;
    }
  }
  return fallback;
}
