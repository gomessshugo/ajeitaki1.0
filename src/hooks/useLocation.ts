import { useState, useEffect } from 'react';

interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  state?: string;
  error?: string;
}

interface UseLocationReturn {
  location: LocationData | null;
  loading: boolean;
  error: string | null;
  requestLocation: () => void;
  clearLocation: () => void;
}

export const useLocation = (): UseLocationReturn => {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reverseGeocode = async (lat: number, lng: number): Promise<LocationData> => {
    try {
      // Usando API do Nominatim (OpenStreetMap) como alternativa gratuita ao Google Maps
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Erro ao buscar endereço');
      }

      const data = await response.json();
      
      return {
        latitude: lat,
        longitude: lng,
        address: data.display_name || 'Endereço não encontrado',
        city: data.address?.city || data.address?.town || data.address?.village || '',
        state: data.address?.state || ''
      };
    } catch (err) {
      console.error('Erro no reverse geocoding:', err);
      return {
        latitude: lat,
        longitude: lng,
        address: 'Endereço não disponível',
        error: 'Não foi possível obter o endereço'
      };
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocalização não é suportada pelo seu navegador');
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          const locationData = await reverseGeocode(latitude, longitude);
          setLocation(locationData);
          
          // Salvar no localStorage para uso posterior
          localStorage.setItem('userLocation', JSON.stringify(locationData));
        } catch (err) {
          setError('Erro ao obter informações de localização');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setLoading(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Permissão de localização negada pelo usuário');
            break;
          case err.POSITION_UNAVAILABLE:
            setError('Localização não disponível');
            break;
          case err.TIMEOUT:
            setError('Tempo limite excedido para obter localização');
            break;
          default:
            setError('Erro desconhecido ao obter localização');
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutos
      }
    );
  };

  const clearLocation = () => {
    setLocation(null);
    setError(null);
    localStorage.removeItem('userLocation');
  };

  // Carregar localização salva do localStorage ao inicializar
  useEffect(() => {
    const savedLocation = localStorage.getItem('userLocation');
    if (savedLocation) {
      try {
        const parsedLocation = JSON.parse(savedLocation);
        setLocation(parsedLocation);
      } catch (err) {
        console.error('Erro ao carregar localização salva:', err);
        localStorage.removeItem('userLocation');
      }
    }
  }, []);

  return {
    location,
    loading,
    error,
    requestLocation,
    clearLocation
  };
};

// Função utilitária para calcular distância entre dois pontos
export const calculateDistance = (
  lat1: number, 
  lng1: number, 
  lat2: number, 
  lng2: number
): number => {
  const R = 6371; // Raio da Terra em km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distância em km
};

// Função para buscar profissionais próximos
export const findNearbyProfessionals = async (
  userLat: number,
  userLng: number,
  radius: number = 15
): Promise<any[]> => {
  // Esta função seria implementada para buscar no Firebase
  // com base na localização do usuário
  try {
    // Implementação futura: query no Firestore usando geohash
    // Por enquanto, retornar dados mock
    return [
      {
        id: '1',
        name: 'João Silva',
        profession: 'Eletricista',
        rating: 4.8,
        distance: 2.5,
        latitude: userLat + 0.02,
        longitude: userLng + 0.02
      },
      {
        id: '2',
        name: 'Maria Santos',
        profession: 'Encanadora',
        rating: 4.9,
        distance: 5.1,
        latitude: userLat + 0.05,
        longitude: userLng + 0.03
      }
    ];
  } catch (error) {
    console.error('Erro ao buscar profissionais próximos:', error);
    return [];
  }
};
