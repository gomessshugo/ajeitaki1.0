import React from 'react';
import { MapPin, Loader, AlertCircle, Check } from 'lucide-react';
import { useLocation } from '@/hooks/useLocation';

interface LocationRequestProps {
  onLocationObtained?: (location: any) => void;
  showAddress?: boolean;
  compact?: boolean;
}

export const LocationRequest: React.FC<LocationRequestProps> = ({
  onLocationObtained,
  showAddress = true,
  compact = false
}) => {
  const { location, loading, error, requestLocation, clearLocation } = useLocation();

  React.useEffect(() => {
    if (location && onLocationObtained) {
      onLocationObtained(location);
    }
  }, [location, onLocationObtained]);

  if (compact && location) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <MapPin className="w-4 h-4 text-blue-500" />
        <span className="truncate max-w-32">
          {location.city || 'Localização obtida'}
        </span>
        <button
          onClick={clearLocation}
          className="text-gray-400 hover:text-gray-600"
          title="Limpar localização"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center gap-3 mb-3">
        <MapPin className="w-5 h-5 text-blue-500" />
        <h3 className="font-medium text-gray-900">Sua Localização</h3>
      </div>

      {!location && !loading && (
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            Para encontrar profissionais próximos a você, precisamos acessar sua localização.
          </p>
          <button
            onClick={requestLocation}
            className="w-full bg-blue-500 text-white rounded-lg px-4 py-2 hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
          >
            <MapPin className="w-4 h-4" />
            Permitir Localização
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-4">
          <Loader className="w-5 h-5 animate-spin text-blue-500" />
          <span className="text-sm text-gray-600">Obtendo localização...</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm font-medium text-red-700">Erro de Localização</span>
          </div>
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button
            onClick={requestLocation}
            className="text-sm bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 transition-colors"
          >
            Tentar Novamente
          </button>
        </div>
      )}

      {location && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <Check className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-green-700">Localização Obtida</span>
          </div>
          
          {showAddress && (
            <div className="space-y-1">
              <p className="text-sm text-gray-700">
                <span className="font-medium">Endereço:</span> {location.address}
              </p>
              {location.city && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Cidade:</span> {location.city}
                  {location.state && `, ${location.state}`}
                </p>
              )}
              <p className="text-xs text-gray-500">
                Coordenadas: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </p>
            </div>
          )}
          
          <div className="flex gap-2 mt-3">
            <button
              onClick={requestLocation}
              className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200 transition-colors"
            >
              Atualizar
            </button>
            <button
              onClick={clearLocation}
              className="text-sm bg-gray-100 text-gray-700 px-3 py-1 rounded hover:bg-gray-200 transition-colors"
            >
              Limpar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
