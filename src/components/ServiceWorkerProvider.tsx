'use client';

import { useEffect } from 'react';
import { ServiceWorkerManager } from '@/services/performance';
import { logger } from '@/services/logger';

export function ServiceWorkerProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Registrar Service Worker apenas no cliente
    if (typeof window !== 'undefined') {
      ServiceWorkerManager.register()
        .then(() => {
          logger.info('Service Worker registrado com sucesso');
        })
        .catch((error) => {
          logger.warn('Erro ao registrar Service Worker', { error: error.message });
        });
    }
  }, []);

  return <>{children}</>;
}
