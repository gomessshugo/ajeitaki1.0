// Serviço para cálculos de localização e distância

export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Calcula a distância entre dois pontos usando a fórmula de Haversine
 * @param point1 - Primeiro ponto (lat, lng)
 * @param point2 - Segundo ponto (lat, lng)
 * @returns Distância em quilômetros
 */
export function calculateDistance(
  point1: Coordinates,
  point2: Coordinates
): number {
  const R = 6371; // Raio da Terra em km
  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) *
      Math.cos(toRad(point2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

/**
 * Converte graus para radianos
 */
function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Formata a distância para exibição
 * @param distance - Distância em quilômetros
 * @returns String formatada (ex: "2.5 km" ou "150 m")
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  } else if (distance < 10) {
    return `${distance.toFixed(1)} km`;
  } else {
    return `${Math.round(distance)} km`;
  }
}

/**
 * Verifica se um ponto está dentro de um raio
 * @param center - Centro do círculo
 * @param point - Ponto a verificar
 * @param radiusKm - Raio em quilômetros
 * @returns true se o ponto está dentro do raio
 */
export function isWithinRadius(
  center: Coordinates,
  point: Coordinates,
  radiusKm: number
): boolean {
  const distance = calculateDistance(center, point);
  return distance <= radiusKm;
}

/**
 * Busca pontos dentro de um raio
 * @param center - Centro do círculo
 * @param points - Array de pontos com coordenadas
 * @param radiusKm - Raio em quilômetros
 * @returns Array de pontos dentro do raio, ordenados por distância
 */
export function findPointsWithinRadius<T extends { location?: { lat?: number; lng?: number } }>(
  center: Coordinates,
  points: T[],
  radiusKm: number
): Array<T & { distance: number }> {
  return points
    .map(point => {
      const pointCoords = point.location;
      if (!pointCoords || pointCoords.lat === undefined || pointCoords.lng === undefined) {
        return null;
      }

      const distance = calculateDistance(center, {
        lat: pointCoords.lat,
        lng: pointCoords.lng
      });

      if (distance <= radiusKm) {
        return {
          ...point,
          distance
        };
      }

      return null;
    })
    .filter((point): point is T & { distance: number } => point !== null)
    .sort((a, b) => a.distance - b.distance);
}

/**
 * Valida se as coordenadas são válidas
 */
export function isValidCoordinates(coords: Coordinates): boolean {
  return (
    typeof coords.lat === 'number' &&
    typeof coords.lng === 'number' &&
    coords.lat >= -90 &&
    coords.lat <= 90 &&
    coords.lng >= -180 &&
    coords.lng <= 180
  );
}

