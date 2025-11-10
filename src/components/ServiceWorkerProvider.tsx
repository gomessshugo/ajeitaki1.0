'use client';

import { useEffect } from 'react';
import { ServiceWorkerManager } from '@/services/performance';
import { logger } from '@/services/logger';

export function ServiceWorkerProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const isCapacitor = (window as any).Capacitor?.isNativePlatform?.() ?? false;

    if (isCapacitor) {
      logger.info('Capacitor detectado - pulando registro do Service Worker');
      return;
    }

    ServiceWorkerManager.register()
      .then(() => {
        logger.info('Service Worker registrado com sucesso');
      })
      .catch((error) => {
        logger.warn('Erro ao registrar Service Worker', { error: error.message });
      });
  }, []);

  return <>{children}</>;
}
