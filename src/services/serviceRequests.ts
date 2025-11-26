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
export async function startService(serviceRequestId: string, professionalId?: string, professionalName?: string): Promise<void> {
  try {
    // Buscar dados do pedido para obter clientId
    const serviceRequestDoc = await getDoc(doc(db, 'service_requests', serviceRequestId));
    
    if (!serviceRequestDoc.exists()) {
      throw new Error('Pedido não encontrado');
    }
    
    const serviceRequestData = serviceRequestDoc.data();
    const currentStatus = serviceRequestData.status;
    
    // Validar que o status é 'accepted' antes de iniciar
    if (currentStatus !== 'accepted') {
      throw new Error(`Não é possível iniciar um serviço com status '${currentStatus}'. O serviço deve estar 'accepted'.`);
    }
    
    // Atualizar status e adicionar timestamp
    await updateServiceRequestStatus(serviceRequestId, 'in_progress', {
      startedAt: serverTimestamp()
    } as any);
    
    console.log('✅ Serviço iniciado:', serviceRequestId);
    
    // Criar notificação para o cliente
    if (serviceRequestData.clientId) {
      try {
        const { createNotification } = await import('@/services/notifications');
        await createNotification({
          userId: serviceRequestData.clientId,
          userType: 'client',
          type: 'service_started',
          title: '🚀 Serviço Iniciado!',
          message: `${professionalName || 'O profissional'} iniciou o trabalho no seu pedido "${serviceRequestData.title || 'de serviço'}".`,
          priority: 'high',
          data: {
            serviceRequestId,
            professionalId: professionalId || serviceRequestData.acceptedProfessionalId,
            professionalName: professionalName || serviceRequestData.acceptedProfessionalName
          }
        });
        console.log('✅ Notificação enviada ao cliente');
      } catch (notifError) {
        console.error('⚠️ Erro ao criar notificação:', notifError);
        // Não bloquear o fluxo se a notificação falhar
      }
    }
  } catch (error) {
    console.error('❌ Erro ao iniciar serviço:', error);
    throw error;
  }
}

// Completar serviço
export async function completeService(
  serviceRequestId: string, 
  completedPhotos?: string[],
  professionalId?: string,
  professionalName?: string
): Promise<void> {
  try {
    // Buscar dados do pedido para obter clientId
    const serviceRequestDoc = await getDoc(doc(db, 'service_requests', serviceRequestId));
    
    if (!serviceRequestDoc.exists()) {
      throw new Error('Pedido não encontrado');
    }
    
    const serviceRequestData = serviceRequestDoc.data();
    const currentStatus = serviceRequestData.status;
    
    // Validar que o status é 'in_progress' antes de completar
    if (currentStatus !== 'in_progress') {
      throw new Error(`Não é possível completar um serviço com status '${currentStatus}'. O serviço deve estar 'in_progress'.`);
    }
    
    // Preparar dados adicionais
    const additionalData: any = {
      completedAt: serverTimestamp()
    };
    
    // Adicionar fotos se fornecidas
    if (completedPhotos && completedPhotos.length > 0) {
      additionalData.completedPhotos = completedPhotos;
    }
    
    // Atualizar status e adicionar timestamp
    await updateServiceRequestStatus(serviceRequestId, 'completed', additionalData);
    
    console.log('✅ Serviço concluído:', serviceRequestId);
    
    // 🔥 Verificar e completar indicações
    try {
      const { getDocs, query, where, collection } = await import('firebase/firestore');
      const referralsQuery = query(
        collection(db, 'referrals'),
        where('referredId', '==', serviceRequestData.clientId),
        where('status', '==', 'pending')
      );
      const referralsSnapshot = await getDocs(referralsQuery);
      
      // Verificar se é o primeiro serviço completado do cliente
      const clientServicesQuery = query(
        collection(db, 'service_requests'),
        where('clientId', '==', serviceRequestData.clientId),
        where('status', '==', 'completed')
      );
      const clientServicesSnapshot = await getDocs(clientServicesQuery);
      
      // Se for o primeiro serviço completado, completar a indicação
      if (clientServicesSnapshot.size === 1 && !referralsSnapshot.empty) {
        const { completeReferral, rewardReferral } = await import('./referrals');
        
        for (const referralDoc of referralsSnapshot.docs) {
          const referralId = referralDoc.id;
          await completeReferral(referralId);
          // Recompensar imediatamente após completar
          await rewardReferral(referralId);
        }
      }
    } catch (refError) {
      console.warn('Erro ao processar indicações:', refError);
      // Não bloquear a conclusão do serviço se houver erro nas indicações
    }
    
    // Criar notificação para o cliente
    if (serviceRequestData.clientId) {
      try {
        const { createNotification } = await import('@/services/notifications');
        await createNotification({
          userId: serviceRequestData.clientId,
          userType: 'client',
          type: 'service_completed',
          title: '✅ Serviço Concluído!',
          message: `${professionalName || 'O profissional'} concluiu o trabalho no seu pedido "${serviceRequestData.title || 'de serviço'}". Confirme a conclusão para liberar o pagamento.`,
          priority: 'high',
          data: {
            serviceRequestId,
            professionalId: professionalId || serviceRequestData.acceptedProfessionalId,
            professionalName: professionalName || serviceRequestData.acceptedProfessionalName
          }
        });
        console.log('✅ Notificação enviada ao cliente');
      } catch (notifError) {
        console.error('⚠️ Erro ao criar notificação:', notifError);
        // Não bloquear o fluxo se a notificação falhar
      }
    }
  } catch (error) {
    console.error('❌ Erro ao completar serviço:', error);
    throw error;
  }
}

// Cancelar pedido
export async function cancelServiceRequest(
  serviceRequestId: string,
  cancelledBy: string,
  reason?: string
): Promise<{ refunded: boolean; refundAmount?: number }> {
  try {
    const { doc, getDoc, updateDoc, serverTimestamp, runTransaction } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase');
    const { createNotification } = await import('./notifications');
    
    const serviceRef = doc(db, 'service_requests', serviceRequestId);
    const serviceDoc = await getDoc(serviceRef);
    
    if (!serviceDoc.exists()) {
      throw new Error('Pedido não encontrado');
    }
    
    const serviceData = serviceDoc.data() as ServiceRequest;
    
    // Verificar se pode cancelar
    if (serviceData.status === 'completed') {
      throw new Error('Não é possível cancelar um serviço já concluído');
    }
    
    if (serviceData.status === 'cancelled') {
      throw new Error('Pedido já está cancelado');
    }
    
    let refunded = false;
    let refundAmount = 0;
    
    // Se houver pagamento retido, processar reembolso
    if (serviceData.acceptedProfessionalId) {
      try {
        const { getClientHeldPayments, refundPayment } = await import('./payments');
        const heldPayments = await getClientHeldPayments(serviceData.clientId);
        const paymentForService = heldPayments.find(p => p.serviceRequestId === serviceRequestId);
        
        if (paymentForService) {
          // Processar reembolso
          await refundPayment(paymentForService.id, cancelledBy, reason);
          refunded = true;
          refundAmount = paymentForService.amount;
        }
      } catch (refundError: any) {
        console.error('⚠️ Erro ao processar reembolso:', refundError);
        // Continuar com o cancelamento mesmo se o reembolso falhar
      }
    }
    
    // Atualizar status do pedido
    await runTransaction(db, async (transaction) => {
      transaction.update(serviceRef, {
        status: 'cancelled',
        cancelledBy,
        cancellationReason: reason,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      // Se houver proposta aceita, atualizar status da proposta
      if (serviceData.acceptedProposalId) {
        const proposalRef = doc(db, 'proposals', serviceData.acceptedProposalId);
        transaction.update(proposalRef, {
          status: 'cancelled',
          updatedAt: serverTimestamp()
        });
      }
    });
    
    // Notificar profissional (se houver)
    if (serviceData.acceptedProfessionalId) {
      try {
        await createNotification({
          userId: serviceData.acceptedProfessionalId,
          userType: 'professional',
          type: 'service_cancelled',
          title: 'Serviço Cancelado',
          message: `O serviço "${serviceData.title}" foi cancelado pelo cliente.${refunded ? ' Reembolso processado.' : ''}`,
          priority: 'high',
          relatedServiceId: serviceRequestId
        });
      } catch (notifError) {
        console.warn('Erro ao notificar profissional:', notifError);
      }
    }
    
    // Notificar cliente
    try {
      await createNotification({
        userId: serviceData.clientId,
        userType: 'client',
        type: 'service_cancelled',
        title: 'Serviço Cancelado',
        message: `Seu pedido "${serviceData.title}" foi cancelado com sucesso.${refunded ? ` R$ ${refundAmount.toFixed(2)} será reembolsado.` : ''}`,
        priority: 'medium',
        relatedServiceId: serviceRequestId
      });
    } catch (notifError) {
      console.warn('Erro ao notificar cliente:', notifError);
    }
    
    console.log('✅ Pedido cancelado:', serviceRequestId, refunded ? `(Reembolso: R$ ${refundAmount.toFixed(2)})` : '');
    
    return { refunded, refundAmount };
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
  category: string | undefined,
  location?: { lat: number; lng: number; city?: string },
  callback?: (requests: ServiceRequest[]) => void
): () => void {
  // Query básica - se categoria for undefined, buscar todos os pedidos abertos
  let q;
  if (category) {
    q = query(
      collection(db, 'service_requests'),
      where('category', '==', category),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
  } else {
    // Sem categoria - buscar todos os pedidos abertos
    q = query(
      collection(db, 'service_requests'),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
  }

  return onSnapshot(q, (querySnapshot) => {
    let serviceRequests = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    
    // 🔥 FILTRAR POR CIDADE SE DISPONÍVEL (PRIORIDADE) OU POR DISTÂNCIA
    if (location) {
      // Se tiver cidade, filtrar por cidade (mais preciso)
      if (location.city) {
        serviceRequests = serviceRequests
          .map(request => {
            const requestLocation = request.location;
            if (requestLocation && typeof requestLocation === 'object') {
              const requestCity = (requestLocation as any).city;
              
              // Verificar se a cidade do pedido corresponde à cidade do profissional
              if (requestCity && typeof requestCity === 'string') {
                const matchesCity = requestCity.toLowerCase().trim() === location.city.toLowerCase().trim();
                
                // Se tiver coordenadas, calcular distância para ordenação
                const lat = (requestLocation as any).lat;
                const lng = (requestLocation as any).lng;
                
                if (matchesCity && typeof lat === 'number' && typeof lng === 'number') {
                  const distance = calculateDistance(
                    { lat, lng },
                    { lat: location.lat, lng: location.lng }
                  );
                  
                  return {
                    ...request,
                    distance
                  } as ServiceRequest & { distance: number };
                }
                
                // Se corresponder à cidade mas não tiver coordenadas, incluir mesmo assim
                if (matchesCity) {
                  return request;
                }
              }
            }
            
            // Não corresponde à cidade, não incluir
            return null;
          })
          .filter((request): request is ServiceRequest => request !== null)
          .sort((a, b) => {
            // Ordenar por distância (mais próximo primeiro) se disponível
            const distA = 'distance' in a ? (a as any).distance : Infinity;
            const distB = 'distance' in b ? (b as any).distance : Infinity;
            return distA - distB;
          })
          .slice(0, 50); // Limitar a 50 resultados
      } else {
        // Sem cidade, usar filtro por distância (fallback)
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
                  { lat: location.lat, lng: location.lng }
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
      }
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

// 🔥 FUNÇÃO PARA OUVIR TRABALHOS ATIVOS DO PROFISSIONAL
export function listenToProfessionalActiveJobs(
  professionalId: string,
  callback: (jobs: ServiceRequest[]) => void
): () => void {
  console.log('🔍 Buscando trabalhos aceitos para profissional:', professionalId);
  
  const q = query(
    collection(db, 'service_requests'),
    where('acceptedProfessionalId', '==', professionalId),
    where('status', 'in', ['accepted', 'in_progress'])
  );

  return onSnapshot(q, (querySnapshot) => {
    console.log('📥 Trabalhos aceitos encontrados:', querySnapshot.size);
    const jobs = querySnapshot.docs.map(doc => {
      const data = doc.data();
      console.log('📋 Trabalho:', {
        id: doc.id,
        acceptedProfessionalId: data.acceptedProfessionalId,
        status: data.status,
        title: data.title
      });
      return {
        id: doc.id,
        ...data
      };
    }) as ServiceRequest[];
    
    // Ordenar em memória por data de atualização (mais recente primeiro)
    jobs.sort((a, b) => {
      const dateA = a.updatedAt?.toDate ? a.updatedAt.toDate().getTime() : 
                    (a.updatedAt instanceof Date ? a.updatedAt.getTime() : 
                     (a.updatedAt ? new Date(a.updatedAt).getTime() : 0));
      const dateB = b.updatedAt?.toDate ? b.updatedAt.toDate().getTime() : 
                    (b.updatedAt instanceof Date ? b.updatedAt.getTime() : 
                     (b.updatedAt ? new Date(b.updatedAt).getTime() : 0));
      return dateB - dateA; // Descendente
    });
    
    console.log('✅ Trabalhos aceitos processados:', jobs.length);
    callback(jobs);
  }, (error) => {
    console.error('❌ Erro ao buscar trabalhos ativos do profissional:', error);
    console.error('❌ Detalhes do erro:', {
      code: error.code,
      message: error.message,
      stack: error.stack
    });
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

