// Serviço para buscar endereço a partir do CEP usando ViaCEP
export interface CEPData {
  cep: string;
  logradouro: string;
  complemento?: string;
  bairro: string;
  localidade: string;
  uf: string;
  ibge?: string;
  gia?: string;
  ddd?: string;
  siafi?: string;
  erro?: boolean;
}

export interface AddressData {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  cep: string;
  complement?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

/**
 * Busca endereço a partir do CEP usando a API ViaCEP
 * @param cep - CEP no formato "00000000" ou "00000-000"
 * @returns Dados do endereço ou null se não encontrado
 */
export async function fetchCEP(cep: string): Promise<CEPData | null> {
  try {
    // Remover caracteres não numéricos
    const cleanCEP = cep.replace(/\D/g, '');

    // Validar formato do CEP
    if (cleanCEP.length !== 8) {
      throw new Error('CEP deve conter 8 dígitos');
    }

    // Fazer requisição para ViaCEP
    const response = await fetch(`https://viacep.com.br/ws/${cleanCEP}/json/`);

    if (!response.ok) {
      throw new Error('Erro ao buscar CEP');
    }

    const data: CEPData = await response.json();

    // Verificar se o CEP foi encontrado
    if (data.erro) {
      throw new Error('CEP não encontrado');
    }

    return data;
  } catch (error) {
    console.error('Erro ao buscar CEP:', error);
    throw error;
  }
}

/**
 * Converte dados do ViaCEP para formato interno
 */
export function formatCEPData(cepData: CEPData): AddressData {
  return {
    street: cepData.logradouro || '',
    neighborhood: cepData.bairro || '',
    city: cepData.localidade || '',
    state: cepData.uf || '',
    cep: cepData.cep || '',
    complement: cepData.complemento || undefined
  };
}

/**
 * Valida formato do CEP
 */
export function validateCEP(cep: string): boolean {
  const cleanCEP = cep.replace(/\D/g, '');
  return cleanCEP.length === 8;
}

/**
 * Formata CEP para exibição (00000-000)
 */
export function formatCEP(cep: string): string {
  const cleanCEP = cep.replace(/\D/g, '');
  if (cleanCEP.length === 8) {
    return `${cleanCEP.slice(0, 5)}-${cleanCEP.slice(5)}`;
  }
  return cleanCEP;
}

/**
 * Remove formatação do CEP (apenas números)
 */
export function unformatCEP(cep: string): string {
  return cep.replace(/\D/g, '');
}

/**
 * Busca coordenadas (lat/lng) a partir do endereço usando Nominatim
 */
export async function getCoordinatesFromAddress(
  address: string,
  city: string,
  state: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const fullAddress = `${address}, ${city}, ${state}, Brasil`;
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}&limit=1`,
      {
        headers: {
          'User-Agent': 'AjeitaKi-App/1.0'
        }
      }
    );

    if (!response.ok) {
      throw new Error('Erro ao buscar coordenadas');
    }

    const data = await response.json();

    if (data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }

    return null;
  } catch (error) {
    console.error('Erro ao buscar coordenadas:', error);
    return null;
  }
}

/**
 * Busca CEP completo com coordenadas
 */
export async function fetchCEPWithCoordinates(cep: string): Promise<AddressData | null> {
  try {
    const cepData = await fetchCEP(cep);
    if (!cepData) return null;

    const addressData = formatCEPData(cepData);

    // Buscar coordenadas
    const coordinates = await getCoordinatesFromAddress(
      addressData.street,
      addressData.city,
      addressData.state
    );

    if (coordinates) {
      addressData.coordinates = coordinates;
    }

    return addressData;
  } catch (error) {
    console.error('Erro ao buscar CEP com coordenadas:', error);
    return null;
  }
}

