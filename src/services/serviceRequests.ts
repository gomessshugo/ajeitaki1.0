// Service para gerenciar pedidos de serviço
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { calculateDistance } from '@/services/location';

export type ServiceRequestStatus = 
  | 'open'           // Aberto, aguardando profissionais
  | 'in_negotiation' // Em negociação (tem propostas)
  | 'accepted'       // Proposta aceita
  | 'in_progress'    // Serviço em andamento
  | 'completed'      // Serviço concluído
  | 'cancelled';     // Cancelado

export interface ServiceRequest {
  id: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  client?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    photoURL?: string;
    avatar?: string;
  };
  category: string;
  title: string;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
  };
  budget?: number;
  status: ServiceRequestStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  acceptedProposalId?: string;
  acceptedProfessionalId?: string;
  acceptedProfessionalName?: string;
  photos?: string[];
  urgency?: 'low' | 'medium' | 'high';
  scheduledDate?: Timestamp;
}

export interface CreateServiceRequestData {
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  category: string;
  title: string;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
  };
  budget?: number;
  photos?: string[];
  urgency?: 'low' | 'medium' | 'high';
}

// Criar novo pedido de serviço
export async function createServiceRequest(data: CreateServiceRequestData): Promise<string> {
  try {
    const serviceRequest = {
      ...data,
      status: 'open' as ServiceRequestStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'service_requests'), serviceRequest);
    
    console.log('✅ Pedido criado com sucesso:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar pedido:', error);
    throw error;
  }
}

// Buscar pedido por ID
export async function getServiceRequest(id: string): Promise<ServiceRequest | null> {
  try {
    const docRef = doc(db, 'service_requests', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as ServiceRequest;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao buscar pedido:', error);
    throw error;
  }
}

// Buscar pedidos do cliente
export async function getClientServiceRequests(clientId: string): Promise<ServiceRequest[]> {
  try {
    const q = query(
      collection(db, 'service_requests'),
      where('clientId', '==', clientId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
  } catch (error) {
    console.error('❌ Erro ao buscar pedidos do cliente:', error);
    throw error;
  }
}

// Buscar pedidos abertos por categoria (para profissionais)
export async function getOpenServiceRequestsByCategory(
  category: string,
  maxResults: number = 50
): Promise<ServiceRequest[]> {
  try {
    const q = query(
      collection(db, 'service_requests'),
      where('category', '==', category),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
      limit(maxResults)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
  } catch (error) {
    console.error('❌ Erro ao buscar pedidos abertos:', error);
    throw error;
  }
}

// Buscar todos os pedidos abertos (para admin)
export async function getAllOpenServiceRequests(): Promise<ServiceRequest[]> {
  try {
    const q = query(
      collection(db, 'service_requests'),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
  } catch (error) {
    console.error('❌ Erro ao buscar todos os pedidos abertos:', error);
    throw error;
  }
}

// Atualizar status do pedido
export async function updateServiceRequestStatus(
  id: string,
  status: ServiceRequestStatus,
  additionalData?: Partial<ServiceRequest>
): Promise<void> {
  try {
    const docRef = doc(db, 'service_requests', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp(),
      ...additionalData
    });

    console.log('✅ Status do pedido atualizado:', id, status);
  } catch (error) {
    console.error('❌ Erro ao atualizar status do pedido:', error);
    throw error;
  }
}

// Aceitar proposta (cliente aceita proposta de profissional)
export async function acceptProposal(
  serviceRequestId: string,
  proposalId: string,
  professionalId: string,
  professionalName: string
): Promise<void> {
  try {
    await updateServiceRequestStatus(serviceRequestId, 'accepted', {
      acceptedProposalId: proposalId,
      acceptedProfessionalId: professionalId,
      acceptedProfessionalName: professionalName
    });

    console.log('✅ Proposta aceita:', proposalId);
  } catch (error) {
    console.error('❌ Erro ao aceitar proposta:', error);
    throw error;
  }
}

// Iniciar serviço (profissional inicia o trabalho)
export async function startService(serviceRequestId: string): Promise<void> {
  try {
    await updateServiceRequestStatus(serviceRequestId, 'in_progress');
    console.log('✅ Serviço iniciado:', serviceRequestId);
  } catch (error) {
    console.error('❌ Erro ao iniciar serviço:', error);
    throw error;
  }
}

// Completar serviço
export async function completeService(serviceRequestId: string): Promise<void> {
  try {
    await updateServiceRequestStatus(serviceRequestId, 'completed');
    console.log('✅ Serviço concluído:', serviceRequestId);
  } catch (error) {
    console.error('❌ Erro ao completar serviço:', error);
    throw error;
  }
}

// Cancelar pedido
export async function cancelServiceRequest(serviceRequestId: string): Promise<void> {
  try {
    await updateServiceRequestStatus(serviceRequestId, 'cancelled');
    console.log('✅ Pedido cancelado:', serviceRequestId);
  } catch (error) {
    console.error('❌ Erro ao cancelar pedido:', error);
    throw error;
  }
}

// Deletar pedido (apenas admin)
export async function deleteServiceRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'service_requests', id));
    console.log('✅ Pedido deletado:', id);
  } catch (error) {
    console.error('❌ Erro ao deletar pedido:', error);
    throw error;
  }
}

// Escutar mudanças em tempo real de um pedido
export function subscribeToServiceRequest(
  id: string,
  callback: (serviceRequest: ServiceRequest | null) => void
): () => void {
  const docRef = doc(db, 'service_requests', id);
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() } as ServiceRequest);
    } else {
      callback(null);
    }
  });
}

// Escutar mudanças em tempo real dos pedidos do cliente
export function subscribeToClientServiceRequests(
  clientId: string,
  callback: (serviceRequests: ServiceRequest[]) => void
): () => void {
  const q = query(
    collection(db, 'service_requests'),
    where('clientId', '==', clientId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (querySnapshot) => {
    const serviceRequests = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    callback(serviceRequests);
  });
}

// Escutar mudanças em tempo real de pedidos abertos por categoria
export function subscribeToOpenServiceRequestsByCategory(
  category: string,
  callback: (serviceRequests: ServiceRequest[]) => void
): () => void {
  const q = query(
    collection(db, 'service_requests'),
    where('category', '==', category),
    where('status', '==', 'open'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(q, (querySnapshot) => {
    const serviceRequests = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    callback(serviceRequests);
  });
}

// 🔥 FUNÇÃO PARA OUVIR PEDIDOS DISPONÍVEIS (PROFISSIONAL)
export function listenToAvailableRequests(
  category: string,
  location?: { lat: number; lng: number },
  callback?: (requests: ServiceRequest[]) => void
): () => void {
  // Query básica por categoria e status
  const q = query(
    collection(db, 'service_requests'),
    where('category', '==', category),
    where('status', '==', 'open'),
    orderBy('createdAt', 'desc'),
    limit(100) // Aumentar limite para filtrar por localização depois
  );

  return onSnapshot(q, (querySnapshot) => {
    let serviceRequests = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    
    // 🔥 FILTRAR POR LOCALIZAÇÃO SE DISPONÍVEL
    if (location) {
      const MAX_DISTANCE_KM = 50; // Raio máximo de 50km
      
      serviceRequests = serviceRequests
        .map(request => {
          // Verificar se o pedido tem coordenadas
          const requestLocation = request.location;
          if (requestLocation && typeof requestLocation === 'object') {
            const lat = (requestLocation as any).lat;
            const lng = (requestLocation as any).lng;
            
            if (typeof lat === 'number' && typeof lng === 'number') {
              const distance = calculateDistance(
                { lat, lng },
                location
              );
              
              // Adicionar distância ao objeto
              return {
                ...request,
                distance
              } as ServiceRequest & { distance: number };
            }
          }
          
          // Se não tiver coordenadas, incluir mesmo assim (sem distância)
          return request;
        })
        .filter(request => {
          // Filtrar apenas pedidos dentro do raio ou sem coordenadas
          if ('distance' in request) {
            return (request as any).distance <= MAX_DISTANCE_KM;
          }
          return true; // Incluir pedidos sem coordenadas
        })
        .sort((a, b) => {
          // Ordenar por distância (mais próximo primeiro) se disponível
          const distA = 'distance' in a ? (a as any).distance : Infinity;
          const distB = 'distance' in b ? (b as any).distance : Infinity;
          return distA - distB;
        })
        .slice(0, 50); // Limitar a 50 resultados
    } else {
      // Sem localização, apenas limitar a 50
      serviceRequests = serviceRequests.slice(0, 50);
    }
    
    if (callback) {
      callback(serviceRequests);
    }
  }, (error) => {
    console.error('❌ Erro ao buscar pedidos disponíveis:', error);
    if (callback) {
      callback([]);
    }
  });
}

// 🔥 FUNÇÃO PARA OUVIR PEDIDOS DO USUÁRIO (CLIENTE)
export function listenToUserServiceRequests(
  userId: string,
  callback: (requests: ServiceRequest[]) => void
): () => void {
  // Query sem orderBy para evitar erro de índice composto
  // Vamos ordenar em memória depois
  const q = query(
    collection(db, 'service_requests'),
    where('clientId', '==', userId)
  );

  return onSnapshot(q, (querySnapshot) => {
    const serviceRequests = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    
    // Ordenar em memória por data de criação (mais recente primeiro)
    serviceRequests.sort((a, b) => {
      const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 
                    (a.createdAt instanceof Date ? a.createdAt.getTime() : 
                     (a.createdAt ? new Date(a.createdAt).getTime() : 0));
      const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 
                    (b.createdAt instanceof Date ? b.createdAt.getTime() : 
                     (b.createdAt ? new Date(b.createdAt).getTime() : 0));
      return dateB - dateA; // Descendente
    });
    
    callback(serviceRequests);
  }, (error) => {
    console.error('❌ Erro ao buscar pedidos do usuário:', error);
    // Continuar mesmo com erro, retornando array vazio
    callback([]);
  });
}

// Buscar estatísticas (para admin)
export async function getServiceRequestsStats() {
  try {
    const allRequests = await getDocs(collection(db, 'service_requests'));
    
    const stats = {
      total: allRequests.size,
      open: 0,
      inNegotiation: 0,
      accepted: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0
    };

    allRequests.forEach(doc => {
      const data = doc.data();
      switch (data.status) {
        case 'open': stats.open++; break;
        case 'in_negotiation': stats.inNegotiation++; break;
        case 'accepted': stats.accepted++; break;
        case 'in_progress': stats.inProgress++; break;
        case 'completed': stats.completed++; break;
        case 'cancelled': stats.cancelled++; break;
      }
    });

    return stats;
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    throw error;
  }
}

