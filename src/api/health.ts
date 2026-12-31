import { apiHealthRequest } from './client';
import type { HealthStatus } from './types';

function asHealth(body: unknown): HealthStatus | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  if (record.status === 'ok' && record.database === 'up') {
    return { status: 'ok', database: 'up' };
  }
  if (record.status === 'error' && record.database === 'down') {
    return { status: 'error', database: 'down' };
  }
  const nested = record.message;
  if (nested && typeof nested === 'object') {
    return asHealth(nested);
  }
  return null;
}

export async function getHealth(): Promise<HealthStatus> {
  try {
    const result = await apiHealthRequest();
    const parsed = asHealth(result.body);
    if (parsed) return parsed;
    if (result.ok) return { status: 'ok', database: 'up' };
    return { status: 'error', database: 'down' };
  } catch {
    return { status: 'error', database: 'down' };
  }
}
