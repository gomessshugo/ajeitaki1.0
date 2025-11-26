/**
 * 🔥 SERVIÇO DE DISPUTAS - AJEITAKI
 * 
 * Gerencia disputas entre clientes e profissionais
 */

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { createNotification } from './notifications';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type DisputeStatus = 
  | 'open'        // Disputa aberta pelo cliente
  | 'responded'   // Profissional respondeu
  | 'resolved'    // Admin resolveu
  | 'closed';     // Disputa fechada

export type DisputeResolution = 
  | 'release'     // Liberar pagamento para profissional
  | 'refund';     // Reembolsar cliente

export interface Dispute {
  id: string;
  serviceRequestId: string;
  paymentId: string;
  clientId: string;
  clientName: string;
  professionalId: string;
  professionalName: string;
  reason: string;              // Motivo da disputa
  description: string;         // Descrição detalhada
  clientMessage?: string;      // Mensagem inicial do cliente
  professionalResponse?: string; // Resposta do profissional
  status: DisputeStatus;
  resolution?: DisputeResolution;
  resolvedBy?: string;         // ID do admin que resolveu
  resolvedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  attachments?: string[];      // URLs de fotos/documentos
}

export interface CreateDisputeData {
  serviceRequestId: string;
  paymentId: string;
  clientId: string;
  clientName: string;
  professionalId: string;
  professionalName: string;
  reason: string;
  description: string;
  clientMessage?: string;
  attachments?: string[];
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar nova disputa
 */
export async function createDispute(data: CreateDisputeData): Promise<string> {
  try {
    const disputeRef = await addDoc(collection(db, 'disputes'), {
      ...data,
      status: 'open' as DisputeStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    console.log('✅ Disputa criada:', disputeRef.id);

    // Notificar profissional
    try {
      await createNotification({
        userId: data.professionalId,
        userType: 'professional',
        type: 'dispute_opened',
        title: '⚠️ Disputa Aberta',
        message: `${data.clientName} abriu uma disputa sobre o serviço. Por favor, responda o mais breve possível.`,
        priority: 'high',
        data: {
          disputeId: disputeRef.id,
          serviceRequestId: data.serviceRequestId,
          paymentId: data.paymentId
        }
      });
    } catch (notifError) {
      console.error('⚠️ Erro ao criar notificação:', notifError);
    }

    // Notificar todos os admins
    try {
      const adminQuery = query(
        collection(db, 'users'),
        where('type', '==', 'admin')
      );
      const adminSnapshot = await getDocs(adminQuery);
      
      const notifyAdmins = adminSnapshot.docs.map(async (adminDoc) => {
        await createNotification({
          userId: adminDoc.id,
          userType: 'admin',
          type: 'dispute_opened',
          title: '⚠️ Nova Disputa',
          message: `Cliente ${data.clientName} abriu uma disputa sobre um serviço. Ação necessária.`,
          priority: 'high',
          data: {
            disputeId: disputeRef.id,
            serviceRequestId: data.serviceRequestId,
            paymentId: data.paymentId
          }
        });
      });

      await Promise.all(notifyAdmins);
    } catch (notifError) {
      console.error('⚠️ Erro ao notificar admins:', notifError);
    }

    return disputeRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar disputa:', error);
    throw error;
  }
}

/**
 * Profissional responde à disputa
 */
export async function respondToDispute(
  disputeId: string,
  professionalId: string,
  response: string
): Promise<void> {
  try {
    const disputeRef = doc(db, 'disputes', disputeId);
    const disputeDoc = await getDoc(disputeRef);

    if (!disputeDoc.exists()) {
      throw new Error('Disputa não encontrada');
    }

    const disputeData = disputeDoc.data() as Dispute;

    if (disputeData.professionalId !== professionalId) {
      throw new Error('Você não tem permissão para responder esta disputa');
    }

    if (disputeData.status !== 'open') {
      throw new Error('Esta disputa já foi respondida ou resolvida');
    }

    await updateDoc(disputeRef, {
      professionalResponse: response,
      status: 'responded' as DisputeStatus,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Resposta à disputa enviada:', disputeId);

    // Notificar cliente
    try {
      await createNotification({
        userId: disputeData.clientId,
        userType: 'client',
        type: 'dispute_responded',
        title: '📩 Resposta à Disputa',
        message: `${disputeData.professionalName} respondeu à sua disputa. O administrador analisará o caso.`,
        priority: 'medium',
        data: {
          disputeId,
          serviceRequestId: disputeData.serviceRequestId
        }
      });
    } catch (notifError) {
      console.error('⚠️ Erro ao criar notificação:', notifError);
    }

    // Notificar admins
    try {
      const adminQuery = query(
        collection(db, 'users'),
        where('type', '==', 'admin')
      );
      const adminSnapshot = await getDocs(adminQuery);
      
      const notifyAdmins = adminSnapshot.docs.map(async (adminDoc) => {
        await createNotification({
          userId: adminDoc.id,
          userType: 'admin',
          type: 'dispute_responded',
          title: '📩 Disputa Respondida',
          message: `Profissional respondeu à disputa. Pronto para análise.`,
          priority: 'high',
          data: {
            disputeId,
            serviceRequestId: disputeData.serviceRequestId
          }
        });
      });

      await Promise.all(notifyAdmins);
    } catch (notifError) {
      console.error('⚠️ Erro ao notificar admins:', notifError);
    }
  } catch (error) {
    console.error('❌ Erro ao responder disputa:', error);
    throw error;
  }
}

/**
 * Admin resolve disputa
 */
export async function resolveDispute(
  disputeId: string,
  adminId: string,
  resolution: DisputeResolution,
  resolutionNotes?: string
): Promise<void> {
  try {
    const disputeRef = doc(db, 'disputes', disputeId);
    const disputeDoc = await getDoc(disputeRef);

    if (!disputeDoc.exists()) {
      throw new Error('Disputa não encontrada');
    }

    const disputeData = disputeDoc.data() as Dispute;

    if (disputeData.status === 'resolved' || disputeData.status === 'closed') {
      throw new Error('Esta disputa já foi resolvida');
    }

    await updateDoc(disputeRef, {
      status: 'resolved' as DisputeStatus,
      resolution,
      resolvedBy: adminId,
      resolvedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      resolutionNotes
    });

    console.log('✅ Disputa resolvida:', disputeId, resolution);

    // Processar resolução (liberar ou reembolsar)
    if (resolution === 'release') {
      // Liberar pagamento para profissional
      try {
        const { releasePaymentToProfessional } = await import('@/services/payments');
        await releasePaymentToProfessional(disputeData.paymentId, adminId);
        console.log('✅ Pagamento liberado para profissional');
      } catch (paymentError) {
        console.error('❌ Erro ao liberar pagamento:', paymentError);
        throw paymentError;
      }
    } else if (resolution === 'refund') {
      // Reembolsar cliente
      try {
        const { refundPayment } = await import('@/services/payments');
        await refundPayment(disputeData.paymentId, adminId, resolutionNotes);
        console.log('✅ Pagamento reembolsado ao cliente');
      } catch (paymentError) {
        console.error('❌ Erro ao reembolsar:', paymentError);
        throw paymentError;
      }
    }

    // Notificar cliente
    try {
      await createNotification({
        userId: disputeData.clientId,
        userType: 'client',
        type: 'dispute_resolved',
        title: resolution === 'refund' ? '✅ Disputa Resolvida - Reembolso Aprovado' : '✅ Disputa Resolvida',
        message: resolution === 'refund' 
          ? 'Sua disputa foi analisada e o reembolso foi aprovado. O valor será creditado em sua carteira.'
          : 'Sua disputa foi analisada e o pagamento foi liberado para o profissional.',
        priority: 'high',
        data: {
          disputeId,
          serviceRequestId: disputeData.serviceRequestId,
          resolution
        }
      });
    } catch (notifError) {
      console.error('⚠️ Erro ao criar notificação:', notifError);
    }

    // Notificar profissional
    try {
      await createNotification({
        userId: disputeData.professionalId,
        userType: 'professional',
        type: 'dispute_resolved',
        title: resolution === 'release' ? '✅ Disputa Resolvida - Pagamento Liberado' : '✅ Disputa Resolvida',
        message: resolution === 'release'
          ? 'A disputa foi analisada e o pagamento foi liberado para sua carteira.'
          : 'A disputa foi analisada e o pagamento foi reembolsado ao cliente.',
        priority: 'high',
        data: {
          disputeId,
          serviceRequestId: disputeData.serviceRequestId,
          resolution
        }
      });
    } catch (notifError) {
      console.error('⚠️ Erro ao criar notificação:', notifError);
    }
  } catch (error) {
    console.error('❌ Erro ao resolver disputa:', error);
    throw error;
  }
}

/**
 * Buscar disputas de um cliente
 */
export async function getClientDisputes(clientId: string): Promise<Dispute[]> {
  try {
    const disputesQuery = query(
      collection(db, 'disputes'),
      where('clientId', '==', clientId)
    );

    const snapshot = await getDocs(disputesQuery);
    
    const disputes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Dispute[];

    // Ordenar client-side (mais recente primeiro)
    return disputes.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
      const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar disputas do cliente:', error);
    throw error;
  }
}

/**
 * Buscar disputas de um profissional
 */
export async function getProfessionalDisputes(professionalId: string): Promise<Dispute[]> {
  try {
    const disputesQuery = query(
      collection(db, 'disputes'),
      where('professionalId', '==', professionalId)
    );

    const snapshot = await getDocs(disputesQuery);
    
    const disputes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Dispute[];

    // Ordenar client-side (mais recente primeiro)
    return disputes.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
      const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar disputas do profissional:', error);
    throw error;
  }
}

/**
 * Buscar todas as disputas (admin)
 */
export async function getAllDisputes(): Promise<Dispute[]> {
  try {
    const disputesQuery = query(collection(db, 'disputes'));

    const snapshot = await getDocs(disputesQuery);
    
    const disputes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Dispute[];

    // Ordenar client-side (mais recente primeiro)
    return disputes.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
      const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar todas as disputas:', error);
    throw error;
  }
}

/**
 * Buscar disputas abertas (admin)
 */
export async function getOpenDisputes(): Promise<Dispute[]> {
  try {
    const disputesQuery = query(
      collection(db, 'disputes'),
      where('status', 'in', ['open', 'responded'])
    );

    const snapshot = await getDocs(disputesQuery);
    
    const disputes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Dispute[];

    // Ordenar client-side (mais recente primeiro)
    return disputes.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
      const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar disputas abertas:', error);
    throw error;
  }
}

/**
 * Buscar disputa por ID
 */
export async function getDisputeById(disputeId: string): Promise<Dispute | null> {
  try {
    const disputeDoc = await getDoc(doc(db, 'disputes', disputeId));
    
    if (!disputeDoc.exists()) {
      return null;
    }

    return {
      id: disputeDoc.id,
      ...disputeDoc.data()
    } as Dispute;
  } catch (error) {
    console.error('❌ Erro ao buscar disputa:', error);
    throw error;
  }
}

/**
 * Ouvir disputas de um cliente em tempo real
 */
export function listenToClientDisputes(
  clientId: string,
  callback: (disputes: Dispute[]) => void
): Unsubscribe {
  const disputesQuery = query(
    collection(db, 'disputes'),
    where('clientId', '==', clientId)
  );

  return onSnapshot(
    disputesQuery,
    (snapshot) => {
      const disputes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Dispute[];

      // Ordenar client-side
      const sorted = disputes.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
        const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
        return bTime - aTime;
      });

      callback(sorted);
    },
    (error) => {
      console.error('❌ Erro ao ouvir disputas do cliente:', error);
      callback([]);
    }
  );
}

/**
 * Ouvir disputas de um profissional em tempo real
 */
export function listenToProfessionalDisputes(
  professionalId: string,
  callback: (disputes: Dispute[]) => void
): Unsubscribe {
  const disputesQuery = query(
    collection(db, 'disputes'),
    where('professionalId', '==', professionalId)
  );

  return onSnapshot(
    disputesQuery,
    (snapshot) => {
      const disputes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Dispute[];

      // Ordenar client-side
      const sorted = disputes.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
        const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
        return bTime - aTime;
      });

      callback(sorted);
    },
    (error) => {
      console.error('❌ Erro ao ouvir disputas do profissional:', error);
      callback([]);
    }
  );
}

/**
 * Ouvir disputas abertas (admin)
 */
export function listenToOpenDisputes(
  callback: (disputes: Dispute[]) => void
): Unsubscribe {
  const disputesQuery = query(
    collection(db, 'disputes'),
    where('status', 'in', ['open', 'responded'])
  );

  return onSnapshot(
    disputesQuery,
    (snapshot) => {
      const disputes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Dispute[];

      // Ordenar client-side
      const sorted = disputes.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
        const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
        return bTime - aTime;
      });

      callback(sorted);
    },
    (error) => {
      console.error('❌ Erro ao ouvir disputas abertas:', error);
      callback([]);
    }
  );
}


