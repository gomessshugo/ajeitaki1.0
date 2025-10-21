'use client';

import { GeolocationData } from '@/types/firebase';

interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

class GeolocationService {
  private watchId: number | null = null;

  // Obter localização atual uma vez
  async getCurrentPosition(options?: GeolocationOptions): Promise<GeolocationData> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocalização não é suportada neste navegador'));
        return;
      }

      const defaultOptions: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutos
        ...options
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          resolve({
            lat: latitude,
            lng: longitude,
            accuracy: accuracy,
            timestamp: new Date()
          });
        },
        (error) => {
          let message = 'Erro ao obter localização';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Permissão de localização negada pelo usuário';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Informação de localização não disponível';
              break;
            case error.TIMEOUT:
              message = 'Tempo limite para obter localização excedido';
              break;
          }
          reject(new Error(message));
        },
        defaultOptions
      );
    });
  }

  // Observar mudanças de localização
  watchPosition(
    callback: (position: GeolocationData) => void,
    errorCallback: (error: string) => void,
    options?: GeolocationOptions
  ): number | null {
    if (!navigator.geolocation) {
      errorCallback('Geolocalização não é suportada neste navegador');
      return null;
    }

    const defaultOptions: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000, // 1 minuto
      ...options
    };

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        callback({
          lat: latitude,
          lng: longitude,
          accuracy: accuracy,
          timestamp: new Date()
        });
      },
      (error) => {
        let message = 'Erro ao monitorar localização';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Permissão de localização negada';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Localização não disponível';
            break;
          case error.TIMEOUT:
            message = 'Timeout ao obter localização';
            break;
        }
        errorCallback(message);
      },
      defaultOptions
    );

    return this.watchId;
  }

  // Parar de observar localização
  clearWatch(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  // Calcular distância entre dois pontos (fórmula de Haversine)
  calculateDistance(pos1: GeolocationData, pos2: GeolocationData): number {
    const R = 6371; // Raio da Terra em km
    const dLat = this.toRad(pos2.lat - pos1.lat);
    const dLon = this.toRad(pos2.lng - pos1.lng);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(pos1.lat)) * Math.cos(this.toRad(pos2.lat)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return Math.round(distance * 100) / 100; // Arredondar para 2 casas decimais
  }

  private toRad(value: number): number {
    return value * Math.PI / 180;
  }

  // Geocoding reverso - obter endereço a partir de coordenadas
  async reverseGeocode(lat: number, lng: number): Promise<string> {
    try {
      // Usando API gratuita do OpenStreetMap Nominatim
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'AjeitaKi-App/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Erro na requisição de geocoding reverso');
      }

      const data = await response.json();
      
      if (data.display_name) {
        return data.display_name;
      } else {
        return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      }
    } catch (error) {
      console.error('Erro no geocoding reverso:', error);
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  }

  // Geocoding - obter coordenadas a partir de endereço
  async geocodeAddress(address: string): Promise<GeolocationData | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
        {
          headers: {
            'User-Agent': 'AjeitaKi-App/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Erro na requisição de geocoding');
      }

      const data = await response.json();
      
      if (data.length > 0) {
        const result = data[0];
        return {
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon),
          timestamp: new Date()
        };
      }

      return null;
    } catch (error) {
      console.error('Erro no geocoding:', error);
      return null;
    }
  }

  // Verificar se geolocalização está disponível
  isSupported(): boolean {
    return 'geolocation' in navigator;
  }

  // Solicitar permissão de localização
  async requestPermission(): Promise<boolean> {
    if (!this.isSupported()) {
      return false;
    }

    try {
      const position = await this.getCurrentPosition({ timeout: 5000 });
      return position !== null;
    } catch (error) {
      return false;
    }
  }

  // Formatar distância para exibição
  formatDistance(distance: number): string {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    } else if (distance < 10) {
      return `${distance.toFixed(1)}km`;
    } else {
      return `${Math.round(distance)}km`;
    }
  }

  // Obter localização aproximada por IP (fallback)
  async getLocationByIP(): Promise<GeolocationData | null> {
    try {
      const response = await fetch('https://ipapi.co/json/');
      if (!response.ok) {
        throw new Error('Erro na requisição de IP location');
      }

      const data = await response.json();
      
      if (data.latitude && data.longitude) {
        return {
          lat: data.latitude,
          lng: data.longitude,
          accuracy: 10000, // Precisão baixa para IP
          timestamp: new Date()
        };
      }

      return null;
    } catch (error) {
      console.error('Erro ao obter localização por IP:', error);
      return null;
    }
  }
}

export const geolocationService = new GeolocationService();
