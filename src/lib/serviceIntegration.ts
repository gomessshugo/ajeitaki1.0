import { collection, addDoc, serverTimestamp, query, where, onSnapshot, updateDoc, doc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ServiceRequestData {
  title: string;
  description: string;
  category: string;
  budget: number;
  urgency: 'low' | 'medium' | 'urgent';
  clientId: string;
  clientName: string;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
    city?: string;
    state?: string;
  };
  requirements?: string[];
  preferredTime?: string;
  images?: string[];
}

export interface ServiceRequestUpdate {
  status: 'aguardando_propostas' | 'em_negociacao' | 'aceito' | 'concluido' | 'cancelado';
  professionalId?: string;
  professionalName?: string;
  proposalValue?: number;
  proposalMessage?: string;
  updatedAt?: any;
}

// Criar um novo pedido de serviço
export const createServiceRequest = async (requestData: ServiceRequestData): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'service_requests'), {
      ...requestData,
      status: 'aguardando_propostas',
      createdAt: serverTimestamp(),
      proposalsCount: 0,
      viewsCount: 0
    });

    console.log('Pedido criado com ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Erro ao criar pedido:', error);
    throw new Error('Falha ao criar pedido de serviço');
  }
};

// Atualizar status do pedido
export const updateServiceRequest = async (requestId: string, updates: ServiceRequestUpdate): Promise<void> => {
  try {
    await updateDoc(doc(db, 'service_requests', requestId), {
      ...updates,
      updatedAt: serverTimestamp()
    });

    console.log('Pedido atualizado:', requestId);
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error);
    throw new Error('Falha ao atualizar pedido');
  }
};

// Enviar proposta para um pedido
export const submitProposal = async (
  requestId: string, 
  professionalId: string, 
  professionalName: string,
  proposalValue: number,
  message: string
): Promise<void> => {
  try {
    // Criar a proposta
    await addDoc(collection(db, 'proposals'), {
      requestId,
      professionalId,
      professionalName,
      value: proposalValue,
      message,
      status: 'pending',
      createdAt: serverTimestamp()
    });

    // Atualizar contador de propostas no pedido
    await updateDoc(doc(db, 'service_requests', requestId), {
      proposalsCount: increment(1),
      status: 'em_negociacao'
    });

    console.log('Proposta enviada para pedido:', requestId);
  } catch (error) {
    console.error('Erro ao enviar proposta:', error);
    throw new Error('Falha ao enviar proposta');
  }
};

// Hook para ouvir pedidos em tempo real (para profissionais)
export const useServiceRequestsForProfessional = (
  professionalCategory: string,
  location?: { latitude: number; longitude: number },
  radius: number = 25,
  onUpdate?: (requests: any[]) => void
) => {
  const subscribeToRequests = () => {
    const q = query(
      collection(db, 'service_requests'),
      where('status', 'in', ['aguardando_propostas', 'em_negociacao']),
      where('category', '==', professionalCategory)
    );

    return onSnapshot(q, (querySnapshot) => {
      const requests = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];

      // Filtrar por distância se a localização estiver disponível
      let filteredRequests = requests;
      if (location) {
        filteredRequests = requests.filter(request => {
          if (!request.location) return false;
          
          const distance = calculateDistance(
            location.latitude,
            location.longitude,
            request.location.latitude,
            request.location.longitude
          );
          
          return distance <= radius;
        });
      }

      if (onUpdate) {
        onUpdate(filteredRequests);
      }
    });
  };

  return { subscribeToRequests };
};

// Hook para ouvir pedidos do cliente
export const useServiceRequestsForClient = (
  clientId: string,
  onUpdate?: (requests: any[]) => void
) => {
  const subscribeToRequests = () => {
    const q = query(
      collection(db, 'service_requests'),
      where('clientId', '==', clientId)
    );

    return onSnapshot(q, (querySnapshot) => {
      const requests = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];

      if (onUpdate) {
        onUpdate(requests);
      }
    });
  };

  return { subscribeToRequests };
};

// Simular dados para demonstração
export const simulateServiceRequest = async (clientId: string, clientName: string) => {
  const mockRequests = [
    {
      title: 'Instalação de tomadas e interruptores',
      description: 'Preciso instalar 3 tomadas no quarto e 2 interruptores na sala. Material já comprado.',
      category: 'eletricista',
      budget: 150,
      urgency: 'medium' as const,
      location: {
        latitude: -23.5505,
        longitude: -46.6333,
        address: 'Rua das Flores, 123 - Vila Madalena, São Paulo',
        city: 'São Paulo',
        state: 'SP'
      },
      requirements: ['Experiência comprovada', 'Ferramentas próprias'],
      preferredTime: 'Manhã'
    },
    {
      title: 'Reparo em vazamento da pia',
      description: 'Pia da cozinha está vazando por baixo. Urgente!',
      category: 'encanador',
      budget: 200,
      urgency: 'urgent' as const,
      location: {
        latitude: -23.5489,
        longitude: -46.6388,
        address: 'Av. Paulista, 1000 - Bela Vista, São Paulo',
        city: 'São Paulo',
        state: 'SP'
      },
      requirements: ['Disponibilidade imediata'],
      preferredTime: 'Qualquer horário'
    }
  ];

  for (const request of mockRequests) {
    await createServiceRequest({
      ...request,
      clientId,
      clientName
    });
  }
};

// Função utilitária já existente (duplicada do useLocation para evitar dependência circular)
const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};


