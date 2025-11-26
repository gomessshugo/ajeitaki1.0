'use client';

import { useState, useCallback, useMemo } from 'react';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { MapPin, Navigation, ExternalLink } from 'lucide-react';

interface MapViewProps {
  location?: {
    address?: string;
    city?: string;
    state?: string;
    cep?: string;
    // Suporta diferentes formatos de coordenadas
    latitude?: number;
    longitude?: number;
    lat?: number;
    lng?: number;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  professionalLocation?: {
    latitude?: number;
    longitude?: number;
    lat?: number;
    lng?: number;
    name?: string;
  };
  height?: string;
  showRouteButtons?: boolean;
  className?: string;
}

const mapContainerStyle = {
  width: '100%',
  height: '400px',
};

const defaultCenter = {
  lat: -23.5505,
  lng: -46.6333, // São Paulo
};

export default function MapView({
  location,
  professionalLocation,
  height = '400px',
  showRouteButtons = true,
  className = '',
}: MapViewProps) {
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Extrair coordenadas da localização (suporta múltiplos formatos)
  const getLocationCoords = useCallback((loc: any) => {
    if (!loc) return null;
    
    // Formato 1: latitude/longitude
    if (loc.latitude && loc.longitude) {
      return { lat: loc.latitude, lng: loc.longitude };
    }
    
    // Formato 2: lat/lng
    if (loc.lat && loc.lng) {
      return { lat: loc.lat, lng: loc.lng };
    }
    
    // Formato 3: coordinates.lat/lng
    if (loc.coordinates?.lat && loc.coordinates?.lng) {
      return { lat: loc.coordinates.lat, lng: loc.coordinates.lng };
    }
    
    return null;
  }, []);

  // Calcular centro do mapa
  const center = useMemo(() => {
    const serviceCoords = getLocationCoords(location);
    if (serviceCoords) {
      return serviceCoords;
    }
    
    const profCoords = getLocationCoords(professionalLocation);
    if (profCoords) {
      return profCoords;
    }
    
    return defaultCenter;
  }, [location, professionalLocation, getLocationCoords]);

  // Calcular zoom baseado em se há duas localizações
  const zoom = useMemo(() => {
    const serviceCoords = getLocationCoords(location);
    const profCoords = getLocationCoords(professionalLocation);
    
    if (serviceCoords && profCoords) {
      return 13; // Zoom médio para mostrar ambas
    }
    return 15; // Zoom mais próximo para uma localização
  }, [location, professionalLocation, getLocationCoords]);

  const onLoad = useCallback((map: google.maps.Map) => {
    setMapLoaded(true);
  }, []);

  const onUnmount = useCallback(() => {
    setMapLoaded(false);
  }, []);

  // Função para abrir rota no Google Maps
  const openGoogleMapsRoute = useCallback(() => {
    const serviceCoords = getLocationCoords(location);
    if (!serviceCoords) return;
    
    const destination = `${serviceCoords.lat},${serviceCoords.lng}`;
    const profCoords = getLocationCoords(professionalLocation);
    const origin = profCoords ? `${profCoords.lat},${profCoords.lng}` : '';
    
    const url = origin
      ? `https://www.google.com/maps/dir/${origin}/${destination}`
      : `https://www.google.com/maps/search/?api=1&query=${destination}`;
    
    window.open(url, '_blank');
  }, [location, professionalLocation, getLocationCoords]);

  // Função para abrir rota no Waze
  const openWazeRoute = useCallback(() => {
    const serviceCoords = getLocationCoords(location);
    if (!serviceCoords) return;
    
    const url = `https://waze.com/ul?ll=${serviceCoords.lat},${serviceCoords.lng}&navigate=yes`;
    window.open(url, '_blank');
  }, [location, getLocationCoords]);

  // Verificar se há localização válida
  const hasValidLocation = !!getLocationCoords(location);

  // Se não houver localização, mostrar mensagem
  if (!hasValidLocation && !professionalLocation) {
    return (
      <div className={`bg-gray-800/50 border border-gray-700 rounded-xl p-8 text-center ${className}`}>
        <MapPin className="h-12 w-12 text-gray-500 mx-auto mb-4" />
        <p className="text-gray-400">Localização não disponível</p>
      </div>
    );
  }

  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  // Se não houver API key, mostrar versão simplificada com links
  if (!googleMapsApiKey) {
    return (
      <div className={`bg-gray-800/50 border border-gray-700 rounded-xl p-6 ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[var(--primary-orange)]" />
            Localização
          </h3>
        </div>
        
        {location?.address && (
          <p className="text-gray-300 mb-4">{location.address}</p>
        )}
        
        {showRouteButtons && hasValidLocation && (
          <div className="flex gap-3">
            <button
              onClick={openGoogleMapsRoute}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Navigation className="h-4 w-4" />
              Abrir no Google Maps
            </button>
            <button
              onClick={openWazeRoute}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Abrir no Waze
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden ${className}`}>
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[var(--primary-orange)]" />
          Mapa
        </h3>
        {showRouteButtons && hasValidLocation && (
          <div className="flex gap-2">
            <button
              onClick={openGoogleMapsRoute}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
              title="Abrir no Google Maps"
            >
              <Navigation className="h-3 w-3" />
              Maps
            </button>
            <button
              onClick={openWazeRoute}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
              title="Abrir no Waze"
            >
              <ExternalLink className="h-3 w-3" />
              Waze
            </button>
          </div>
        )}
      </div>
      
      <div style={{ ...mapContainerStyle, height }}>
        <LoadScript googleMapsApiKey={googleMapsApiKey}>
          <GoogleMap
            mapContainerStyle={{ ...mapContainerStyle, height }}
            center={center}
            zoom={zoom}
            onLoad={onLoad}
            onUnmount={onUnmount}
            options={{
              styles: [
                {
                  featureType: 'poi',
                  elementType: 'labels',
                  stylers: [{ visibility: 'off' }],
                },
              ],
              disableDefaultUI: false,
              zoomControl: true,
              streetViewControl: false,
              mapTypeControl: false,
              fullscreenControl: true,
            }}
          >
            {/* Marcador da localização do serviço */}
            {(() => {
              const serviceCoords = getLocationCoords(location);
              if (!serviceCoords || !mapLoaded || typeof window === 'undefined' || !(window as any).google) return null;
              
              const google = (window as any).google;
              
              return (
                <Marker
                  position={serviceCoords}
                icon={{
                  url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="16" cy="16" r="12" fill="#FF6B35" stroke="white" stroke-width="2"/>
                      <circle cx="16" cy="16" r="6" fill="white"/>
                    </svg>
                  `),
                  scaledSize: new google.maps.Size(32, 32),
                  anchor: new google.maps.Point(16, 32),
                }}
                onClick={() => setSelectedMarker('service')}
              >
                {selectedMarker === 'service' && (
                  <InfoWindow onCloseClick={() => setSelectedMarker(null)}>
                    <div className="text-gray-900">
                      <p className="font-semibold">Local do Serviço</p>
                      {location.address && <p className="text-sm">{location.address}</p>}
                      {location.city && location.state && (
                        <p className="text-sm text-gray-600">{location.city}, {location.state}</p>
                      )}
                    </div>
                  </InfoWindow>
                )}
                </Marker>
              );
            })()}

            {/* Marcador da localização do profissional */}
            {(() => {
              const profCoords = getLocationCoords(professionalLocation);
              if (!profCoords || !mapLoaded || typeof window === 'undefined' || !(window as any).google) return null;
              
              const google = (window as any).google;
              
              return (
                <Marker
                  position={profCoords}
                icon={{
                  url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="16" cy="16" r="12" fill="#3B82F6" stroke="white" stroke-width="2"/>
                      <circle cx="16" cy="16" r="6" fill="white"/>
                    </svg>
                  `),
                  scaledSize: new google.maps.Size(32, 32),
                  anchor: new google.maps.Point(16, 32),
                }}
                onClick={() => setSelectedMarker('professional')}
              >
                {selectedMarker === 'professional' && (
                  <InfoWindow onCloseClick={() => setSelectedMarker(null)}>
                    <div className="text-gray-900">
                      <p className="font-semibold">{professionalLocation.name || 'Profissional'}</p>
                      <p className="text-sm text-gray-600">Localização atual</p>
                    </div>
                  </InfoWindow>
                )}
                </Marker>
              );
            })()}
          </GoogleMap>
        </LoadScript>
      </div>
      
      {location?.address && (
        <div className="p-4 border-t border-gray-700">
          <p className="text-gray-300 text-sm">
            <MapPin className="h-4 w-4 inline mr-1" />
            {location.address}
            {location.city && location.state && `, ${location.city} - ${location.state}`}
          </p>
        </div>
      )}
    </div>
  );
}

