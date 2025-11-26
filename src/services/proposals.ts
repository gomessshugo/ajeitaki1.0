// Service para gerenciar propostas de profissionais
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
import { updateServiceRequestStatus } from './serviceRequests';

export type ProposalStatus = 'pending' | 'accepted' | 'rejected';

export interface Proposal {
  id: string;
  serviceRequestId: string;
  professionalId: string;
  professionalName: string;
  professionalEmail: string;
  professionalPhone?: string;
  professionalPhoto?: string;
  professionalRating?: number;
  price: number;
  estimatedTime: string; // Ex: "2-3 horas", "1 dia", "2-5 dias úteis"
  message: string;
  status: ProposalStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateProposalData {
  serviceRequestId: string;
  professionalId: string;
  professionalName: string;
  professionalEmail: string;
  professionalPhone?: string;
  professionalPhoto?: string;
  professionalRating?: number;
  price: number;
  estimatedTime: string;
  message: string;
}

// Criar nova proposta
export async function createProposal(data: CreateProposalData): Promise<string> {
  try {
    // Verificar se já existe proposta deste profissional para este pedido
    const existingProposal = await getProposalByProfessionalAndRequest(
      data.professionalId,
      data.serviceRequestId
    );

    if (existingProposal) {
      throw new Error('Você já enviou uma proposta para este pedido');
    }

    // Removido: verificação de limite de propostas (não há mais limite)

    const proposal = {
      ...data,
      status: 'pending' as ProposalStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'proposals'), proposal);

    // Atualizar status do pedido para "in_negotiation"
    await updateServiceRequestStatus(data.serviceRequestId, 'in_negotiation');
    
    console.log('✅ Proposta criada com sucesso:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar proposta:', error);
    throw error;
  }
}

// Buscar proposta por ID
export async function getProposal(id: string): Promise<Proposal | null> {
  try {
    const docRef = doc(db, 'proposals', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Proposal;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao buscar proposta:', error);
    throw error;
  }
}

// Buscar proposta específica de um profissional para um pedido
async function getProposalByProfessionalAndRequest(
  professionalId: string,
  serviceRequestId: string
): Promise<Proposal | null> {
  try {
    const q = query(
      collection(db, 'proposals'),
      where('professionalId', '==', professionalId),
      where('serviceRequestId', '==', serviceRequestId)
    );

    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() } as Proposal;
    }
    return null;
  } catch (error) {
    console.error('❌ Erro ao buscar proposta:', error);
    throw error;
  }
}

// Buscar todas as propostas de um pedido
export async function getProposalsForServiceRequest(serviceRequestId: string): Promise<Proposal[]> {
  try {
    // Query simplificada - apenas where, sem orderBy para evitar índice composto
    const q = query(
      collection(db, 'proposals'),
      where('serviceRequestId', '==', serviceRequestId)
    );

    const querySnapshot = await getDocs(q);
    const proposals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    
    // Ordenar no cliente por createdAt (mais recente primeiro)
    proposals.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });
    
    return proposals;
  } catch (error) {
    console.error('❌ Erro ao buscar propostas do pedido:', error);
    throw error;
  }
}

// Buscar propostas enviadas por um profissional
export async function getProposalsByProfessional(professionalId: string): Promise<Proposal[]> {
  try {
    const q = query(
      collection(db, 'proposals'),
      where('professionalId', '==', professionalId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
  } catch (error) {
    console.error('❌ Erro ao buscar propostas do profissional:', error);
    throw error;
  }
}

// Atualizar status da proposta
export async function updateProposalStatus(
  id: string,
  status: ProposalStatus
): Promise<void> {
  try {
    const docRef = doc(db, 'proposals', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Status da proposta atualizado:', id, status);
  } catch (error) {
    console.error('❌ Erro ao atualizar status da proposta:', error);
    throw error;
  }
}

// Aceitar proposta
export async function acceptProposal(proposalId: string, couponCode?: string): Promise<void> {
  try {
    // Buscar a proposta
    const proposal = await getProposal(proposalId);
    if (!proposal) {
      throw new Error('Proposta não encontrada');
    }

    // Atualizar status da proposta para "accepted"
    await updateProposalStatus(proposalId, 'accepted');

    // Rejeitar todas as outras propostas do mesmo pedido
    const allProposals = await getProposalsForServiceRequest(proposal.serviceRequestId);
    const rejectPromises = allProposals
      .filter(p => p.id !== proposalId && p.status === 'pending')
      .map(p => updateProposalStatus(p.id, 'rejected'));
    
    await Promise.all(rejectPromises);

    // 🔥 ATUALIZAR PEDIDO COM INFORMAÇÕES DO PROFISSIONAL
    const { doc, updateDoc, getDoc, serverTimestamp } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase');
    
    const serviceRequestRef = doc(db, 'service_requests', proposal.serviceRequestId);
    const updateData = {
      status: 'accepted',
      acceptedProposalId: proposalId,
      acceptedProfessionalId: proposal.professionalId,
      acceptedProfessionalName: proposal.professionalName,
      professional: {
        id: proposal.professionalId,
        name: proposal.professionalName,
        email: proposal.professionalEmail
      },
      updatedAt: serverTimestamp()
    };
    
    console.log('📝 Atualizando pedido com dados:', {
      serviceRequestId: proposal.serviceRequestId,
      acceptedProfessionalId: proposal.professionalId,
      status: 'accepted'
    });
    
    await updateDoc(serviceRequestRef, updateData);
    
    console.log('✅ Pedido atualizado com sucesso:', proposal.serviceRequestId);

    // 🔥 CRIAR E PROCESSAR PAGAMENTO AUTOMATICAMENTE
    try {
      const { createPayment, processWalletPayment } = await import('@/services/payments');
      const serviceRequestDoc = await getDoc(serviceRequestRef);
      const serviceData = serviceRequestDoc.data();
      
      // Determinar valor do pagamento (usar valor da proposta ou budget do pedido)
      let paymentAmount = proposal.price || proposal.value || 0;
      
      if (paymentAmount === 0 && serviceData?.budget) {
        if (typeof serviceData.budget === 'number') {
          paymentAmount = serviceData.budget;
        } else if (serviceData.budget.max) {
          paymentAmount = serviceData.budget.max;
        } else if (serviceData.budget.min) {
          paymentAmount = serviceData.budget.min;
        }
      }

      if (paymentAmount > 0 && serviceData?.clientId) {
        let finalAmount = paymentAmount;
        let discountAmount = 0;
        
        // 🔥 Aplicar cupom se fornecido
        if (couponCode) {
          try {
            const { validateCoupon } = await import('./coupons');
            const validation = await validateCoupon(
              couponCode,
              serviceData.clientId,
              'client',
              paymentAmount
            );
            
            if (validation.valid && validation.discountAmount) {
              discountAmount = validation.discountAmount;
              finalAmount = paymentAmount - discountAmount;
              console.log(`✅ Cupom aplicado: ${couponCode}, desconto: R$ ${discountAmount.toFixed(2)}`);
            } else {
              console.warn(`⚠️ Cupom inválido: ${validation.error}`);
              // Não bloquear a aceitação se o cupom for inválido, apenas ignorar
            }
          } catch (couponError) {
            console.warn('⚠️ Erro ao validar cupom:', couponError);
            // Não bloquear a aceitação se houver erro no cupom
          }
        }
        
        // Criar pagamento
        const paymentId = await createPayment({
          serviceRequestId: proposal.serviceRequestId,
          proposalId: proposalId,
          clientId: serviceData.clientId,
          professionalId: proposal.professionalId,
          amount: finalAmount,
          originalAmount: paymentAmount,
          couponCode: couponCode && discountAmount > 0 ? couponCode.toUpperCase() : undefined,
          couponDiscount: discountAmount > 0 ? discountAmount : undefined,
          method: 'wallet', // Usar carteira interna
          gateway: 'internal'
        });
        
        // 🔥 Aplicar cupom no pagamento se válido
        if (couponCode && discountAmount > 0) {
          try {
            const { applyCoupon } = await import('./coupons');
            await applyCoupon(
              couponCode,
              serviceData.clientId,
              'client',
              paymentId,
              proposal.serviceRequestId,
              paymentAmount
            );
          } catch (applyError) {
            console.warn('⚠️ Erro ao aplicar cupom no pagamento:', applyError);
            // Não bloquear o fluxo se houver erro
          }
        }
        
        console.log('✅ Pagamento criado automaticamente:', paymentId);
        
        // 🔥 RETER PAGAMENTO (debita do cliente mas NÃO credita no profissional ainda)
        // O dinheiro fica retido até o cliente confirmar que o serviço foi feito e o admin aprovar
        try {
          const { holdPayment } = await import('@/services/payments');
          await holdPayment(paymentId);
          console.log('✅ Pagamento retido automaticamente ao aceitar proposta (aguardando confirmação do cliente e aprovação do admin)');
        } catch (holdError: any) {
          console.error('❌ Erro ao reter pagamento:', holdError);
          // Se falhar por saldo insuficiente, lançar erro para o cliente saber
          if (holdError.message?.includes('Saldo insuficiente') || holdError.message?.includes('insuficiente')) {
            throw new Error('Saldo insuficiente na carteira. Adicione fundos antes de aceitar a proposta.');
          }
          // Outros erros não bloqueiam a aceitação, mas são logados
          console.warn('⚠️ Pagamento criado mas não retido:', holdError);
        }
      }
    } catch (paymentError: any) {
      console.error('❌ Erro ao criar/processar pagamento:', paymentError);
      // Se for erro de saldo, propagar para o cliente
      if (paymentError.message?.includes('Saldo insuficiente') || paymentError.message?.includes('insuficiente')) {
        throw paymentError;
      }
      // Outros erros não bloqueiam a aceitação da proposta
      console.warn('⚠️ Erro ao criar pagamento automático (não crítico):', paymentError);
    }

    // 🔔 NOTIFICAR PROFISSIONAL SOBRE PROPOSTA ACEITA
    try {
      const { notifyProposalAccepted } = await import('@/services/notifications');
      const serviceRequestDoc = await getDoc(serviceRequestRef);
      const serviceData = serviceRequestDoc.data();
      
      // Buscar nome do cliente
      let clientName = 'Cliente';
      if (serviceData?.clientId) {
        try {
          const clientDoc = await getDoc(doc(db, 'users', serviceData.clientId));
          if (clientDoc.exists()) {
            const clientData = clientDoc.data();
            clientName = clientData.name || clientData.displayName || 'Cliente';
          }
        } catch (clientError) {
          console.warn('⚠️ Erro ao buscar nome do cliente para notificação:', clientError);
        }
      }
      
      await notifyProposalAccepted(
        proposal.professionalId,
        proposalId,
        clientName
      );
      console.log('✅ Notificação enviada ao profissional sobre proposta aceita');
    } catch (notifyError) {
      console.warn('⚠️ Erro ao notificar profissional (não crítico):', notifyError);
      // Não bloquear a aceitação se a notificação falhar
    }

    console.log('✅ Proposta aceita e outras rejeitadas:', proposalId);
  } catch (error) {
    console.error('❌ Erro ao aceitar proposta:', error);
    throw error;
  }
}

// Rejeitar proposta
export async function rejectProposal(proposalId: string): Promise<void> {
  try {
    await updateProposalStatus(proposalId, 'rejected');
    console.log('✅ Proposta rejeitada:', proposalId);
  } catch (error) {
    console.error('❌ Erro ao rejeitar proposta:', error);
    throw error;
  }
}

// Deletar proposta (apenas admin ou o próprio profissional antes de ser respondida)
export async function deleteProposal(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'proposals', id));
    console.log('✅ Proposta deletada:', id);
  } catch (error) {
    console.error('❌ Erro ao deletar proposta:', error);
    throw error;
  }
}

// 🔥 FUNÇÃO PARA OUVIR PROPOSTAS DO PROFISSIONAL
export function listenToProfessionalProposals(
  professionalId: string,
  callback: (proposals: Proposal[]) => void
): () => void {
  // Query simplificada - apenas where, sem orderBy para evitar índice composto
  const q = query(
    collection(db, 'proposals'),
    where('professionalId', '==', professionalId)
  );

  return onSnapshot(q, (querySnapshot) => {
    const proposals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    
    // Ordenar no cliente por createdAt (mais recente primeiro)
    proposals.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });
    
    callback(proposals.slice(0, 50)); // Limitar a 50 no cliente
  }, (error) => {
    // Silenciar erros de índice - não bloquear a UI
    console.warn('⚠️ Erro no listener de propostas (índice pode estar sendo criado):', error.message);
  });
}

// 🔥 FUNÇÃO PARA OUVIR PROPOSTAS DE UM PEDIDO
export function listenToServiceProposals(
  serviceRequestId: string,
  callback: (proposals: Proposal[]) => void
): () => void {
  // Query simplificada - apenas where, sem orderBy para evitar índice composto
  const q = query(
    collection(db, 'proposals'),
    where('serviceRequestId', '==', serviceRequestId)
  );

  return onSnapshot(q, (querySnapshot) => {
    const proposals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    
    // Ordenar no cliente por createdAt (mais recente primeiro)
    proposals.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });
    
    callback(proposals.slice(0, 50)); // Limitar a 50 no cliente
  }, (error) => {
    // Silenciar erros de índice - não bloquear a UI
    console.warn('⚠️ Erro no listener de propostas (índice pode estar sendo criado):', error.message);
  });
}

// Editar proposta (apenas se ainda estiver pending)
export async function updateProposal(
  id: string,
  updates: Partial<Pick<Proposal, 'price' | 'estimatedTime' | 'message'>>
): Promise<void> {
  try {
    const proposal = await getProposal(id);
    if (!proposal) {
      throw new Error('Proposta não encontrada');
    }

    if (proposal.status !== 'pending') {
      throw new Error('Apenas propostas pendentes podem ser editadas');
    }

    const docRef = doc(db, 'proposals', id);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Proposta atualizada:', id);
  } catch (error) {
    console.error('❌ Erro ao atualizar proposta:', error);
    throw error;
  }
}

// Escutar mudanças em tempo real das propostas de um pedido
export function subscribeToProposalsForServiceRequest(
  serviceRequestId: string,
  callback: (proposals: Proposal[]) => void
): () => void {
  const q = query(
    collection(db, 'proposals'),
    where('serviceRequestId', '==', serviceRequestId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (querySnapshot) => {
    const proposals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    callback(proposals);
  });
}

// Escutar mudanças em tempo real das propostas de um profissional
export function subscribeToProposalsByProfessional(
  professionalId: string,
  callback: (proposals: Proposal[]) => void
): () => void {
  const q = query(
    collection(db, 'proposals'),
    where('professionalId', '==', professionalId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (querySnapshot) => {
    const proposals = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    callback(proposals);
  });
}

// Buscar estatísticas das propostas (para admin)
export async function getProposalsStats() {
  try {
    const allProposals = await getDocs(collection(db, 'proposals'));
    
    const stats = {
      total: allProposals.size,
      pending: 0,
      accepted: 0,
      rejected: 0
    };

    allProposals.forEach(doc => {
      const data = doc.data();
      switch (data.status) {
        case 'pending': stats.pending++; break;
        case 'accepted': stats.accepted++; break;
        case 'rejected': stats.rejected++; break;
      }
    });

    return stats;
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas de propostas:', error);
    throw error;
  }
}

// Contar quantas propostas um pedido recebeu
export async function countProposalsForServiceRequest(serviceRequestId: string): Promise<number> {
  try {
    const q = query(
      collection(db, 'proposals'),
      where('serviceRequestId', '==', serviceRequestId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('❌ Erro ao contar propostas:', error);
    throw error;
  }
}

