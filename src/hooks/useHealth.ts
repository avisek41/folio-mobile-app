import { useCallback, useEffect, useState } from 'react';

import { getHealth } from '@/api/health';
import type { HealthStatus } from '@/api/types';

export function useHealth(autoLoad = true) {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(autoLoad);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setHealth(await getHealth());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoLoad) return;
    let cancelled = false;

    void getHealth().then((result) => {
      if (!cancelled) {
        setHealth(result);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [autoLoad]);

  return { health, loading, refresh };
}
