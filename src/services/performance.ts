// Sistema de cache para otimização de performance
export interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

export interface CacheConfig {
  ttl: number; // Time to live em milliseconds
  maxSize: number; // Máximo de items no cache
}

class CacheService {
  private cache = new Map<string, CacheItem<any>>();
  private defaultTTL = 5 * 60 * 1000; // 5 minutos
  private maxSize = 1000;

  constructor(config?: Partial<CacheConfig>) {
    if (config?.ttl) this.defaultTTL = config.ttl;
    if (config?.maxSize) this.maxSize = config.maxSize;
    
    // Limpeza automática do cache
    setInterval(() => this.cleanup(), 60 * 1000); // A cada minuto
  }

  set<T>(key: string, data: T, ttl?: number): void {
    const now = Date.now();
    const expiresAt = now + (ttl || this.defaultTTL);

    // Se o cache está cheio, remove o item mais antigo
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.getOldestKey();
      if (oldestKey) this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt,
    });
  }

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) return null;
    
    // Verifica se o item expirou
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.data as T;
  }

  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;
    
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  private getOldestKey(): string | null {
    let oldestKey: string | null = null;
    let oldestTimestamp = Infinity;

    for (const [key, item] of this.cache) {
      if (item.timestamp < oldestTimestamp) {
        oldestTimestamp = item.timestamp;
        oldestKey = key;
      }
    }

    return oldestKey;
  }

  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, item] of this.cache) {
      if (now > item.expiresAt) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
  }

  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      usage: (this.cache.size / this.maxSize) * 100,
    };
  }
}

// Cache específicos para diferentes tipos de dados
export const serviceCache = new CacheService({ ttl: 10 * 60 * 1000 }); // 10 minutos
export const userCache = new CacheService({ ttl: 30 * 60 * 1000 }); // 30 minutos
export const locationCache = new CacheService({ ttl: 60 * 60 * 1000 }); // 1 hora

// Hook para cache com React Query
import { useQuery, UseQueryOptions } from '@tanstack/react-query';

export function useCachedQuery<T>(
  key: string[],
  queryFn: () => Promise<T>,
  options?: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: key,
    queryFn,
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 30 * 60 * 1000, // 30 minutos (novo nome para cacheTime)
    refetchOnWindowFocus: false,
    ...options,
  });
}

// Otimizações de performance
export class PerformanceOptimizer {
  // Debounce para busca
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  // Throttle para scroll e resize
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  }

  // Lazy loading de imagens
  static observeImages() {
    if (typeof window === 'undefined') return;

    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          const src = img.dataset.src;
          if (src) {
            img.src = src;
            img.classList.remove('lazy');
            observer.unobserve(img);
          }
        }
      });
    });

    document.querySelectorAll('img[data-src]').forEach(img => {
      imageObserver.observe(img);
    });
  }

  // Pré-carregamento de recursos críticos
  static preloadCriticalResources() {
    if (typeof window === 'undefined') return;

    const criticalImages = [
      '/images/logo.svg',
      '/images/hero-bg.jpg',
      '/images/default-avatar.svg',
    ];

    criticalImages.forEach(src => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = src;
      document.head.appendChild(link);
    });
  }

  // Otimização de bundle splitting
  static async loadChunk(chunkName: string) {
    try {
      switch (chunkName) {
        case 'search':
          return await import('@/app/search/page');
        case 'notifications':
          return await import('@/components/ui/Toast');
        case 'professional-dashboard':
          return await import('@/app/professional/dashboard/page');
        default:
          console.warn(`Chunk ${chunkName} não encontrado`);
          return null;
      }
    } catch (error) {
      console.error(`Erro ao carregar chunk ${chunkName}:`, error);
      return null;
    }
  }
}

// Service Worker para cache offline
export class ServiceWorkerManager {
  static async register() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registrado:', registration);
      
      // Verificar atualizações
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // Nova versão disponível
                this.showUpdateNotification();
              }
            }
          });
        }
      });
    } catch (error) {
      console.error('Erro ao registrar Service Worker:', error);
    }
  }

  private static showUpdateNotification() {
    // Mostrar notificação de atualização disponível
    if (window.confirm('Nova versão disponível! Deseja atualizar?')) {
      window.location.reload();
    }
  }

  static async unregister() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(reg => reg.unregister()));
  }
}

export default CacheService;
