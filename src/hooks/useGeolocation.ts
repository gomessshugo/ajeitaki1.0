'use client';

import { useState, useEffect, useCallback } from 'react';
import { GeolocationData } from '@/types/firebase';
import { geolocationService } from '@/services/geolocation';

interface UseGeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  watch?: boolean;
}

interface UseGeolocationReturn {
  position: GeolocationData | null;
  error: string | null;
  loading: boolean;
  supported: boolean;
  getCurrentPosition: () => Promise<void>;
  watchPosition: () => void;
  clearWatch: () => void;
  calculateDistance: (target: GeolocationData) => number | null;
  formatDistance: (distance: number) => string;
}

export function useGeolocation(options: UseGeolocationOptions = {}): UseGeolocationReturn {
  const [position, setPosition] = useState<GeolocationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  const supported = geolocationService.isSupported();

  const getCurrentPosition = useCallback(async () => {
    if (!supported) {
      setError('Geolocalização não é suportada neste navegador');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const pos = await geolocationService.getCurrentPosition(options);
      setPosition(pos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao obter localização');
    } finally {
      setLoading(false);
    }
  }, [supported, options]);

  const watchPosition = useCallback(() => {
    if (!supported) {
      setError('Geolocalização não é suportada neste navegador');
      return;
    }

    if (watchId !== null) {
      geolocationService.clearWatch();
    }

    setError(null);
    
    const newWatchId = geolocationService.watchPosition(
      (pos) => {
        setPosition(pos);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
      options
    );

    setWatchId(newWatchId);
    setLoading(true);
  }, [supported, options, watchId]);

  const clearWatch = useCallback(() => {
    if (watchId !== null) {
      geolocationService.clearWatch();
      setWatchId(null);
      setLoading(false);
    }
  }, [watchId]);

  const calculateDistance = useCallback((target: GeolocationData): number | null => {
    if (!position) return null;
    return geolocationService.calculateDistance(position, target);
  }, [position]);

  const formatDistance = useCallback((distance: number): string => {
    return geolocationService.formatDistance(distance);
  }, []);

  // Auto-inicializar se watch estiver habilitado
  useEffect(() => {
    if (options.watch) {
      watchPosition();
    }

    return () => {
      if (watchId !== null) {
        geolocationService.clearWatch();
      }
    };
  }, [options.watch]);

  // Cleanup na desmontagem
  useEffect(() => {
    return () => {
      clearWatch();
    };
  }, [clearWatch]);

  return {
    position,
    error,
    loading,
    supported,
    getCurrentPosition,
    watchPosition,
    clearWatch,
    calculateDistance,
    formatDistance
  };
}
