/**
 * 🔔 SERVIÇO DE NOTIFICAÇÕES - AJEITAKI
 * 
 * Sistema completo de notificações para clientes, profissionais e admin
 * Suporta notificações em tempo real e push
 */

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  limit,
  Unsubscribe,
  writeBatch
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type NotificationType = 
  | 'new_service_request'      // Profissional recebe novo pedido
  | 'new_proposal'              // Cliente recebe nova proposta
  | 'proposal_accepted'         // Profissional: proposta aceita
  | 'proposal_rejected'         // Profissional: proposta rejeitada
  | 'service_started'           // Ambos: serviço iniciado
  | 'service_completed'         // Ambos: serviço concluído
  | 'service_cancelled'         // Ambos: serviço cancelado
  | 'new_message'               // Nova mensagem no chat
  | 'payment_received'          // Profissional: pagamento recebido
  | 'payment_pending'           // Cliente: pagamento pendente
  | 'payment_refunded'          // Cliente: pagamento reembolsado
  | 'dispute_opened'            // Disputa aberta
  | 'dispute_responded'         // Disputa respondida
  | 'dispute_resolved'          // Disputa resolvida
  | 'referral_received'         // Nova indicação recebida
  | 'referral_completed'        // Indicação completada
  | 'referral_rewarded'         // Recompensa por indicação creditada
  | 'admin_message'             // Mensagem do admin
  | 'system_update';            // Atualização do sistema

export interface Notification {
  id: string;
  userId: string;
  userType: 'client' | 'professional' | 'admin';
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>; // Dados extras (IDs, links, etc)
  isRead: boolean;
  isPush: boolean; // Foi enviada como push notification?
  priority: 'low' | 'medium' | 'high';
  createdAt: Timestamp;
  readAt?: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar notificação
 */
export async function createNotification(data: {
  userId: string;
  userType: 'client' | 'professional' | 'admin';
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  priority?: 'low' | 'medium' | 'high';
}): Promise<string> {
  try {
    const notificationRef = await addDoc(collection(db, 'notifications'), {
      userId: data.userId,
      userType: data.userType,
      type: data.type,
      title: data.title,
      message: data.message,
      data: data.data || {},
      isRead: false,
      isPush: false,
      priority: data.priority || 'medium',
      createdAt: serverTimestamp()
    });

    // 🔔 ENVIAR PUSH NOTIFICATION (async, não bloquear)
    if (data.priority === 'high' || data.type === 'new_message' || data.type === 'proposal_accepted' || data.type === 'service_started') {
      try {
        const { sendPushNotification } = await import('@/services/pushNotifications');
        await sendPushNotification(data.userId, {
          title: data.title,
          body: data.message,
          data: {
            notificationId: notificationRef.id,
            type: data.type,
            ...(data.data || {}),
          },
          click_action: data.data?.link || '/',
        });
        
        // Marcar como push enviada
        await updateDoc(notificationRef, {
          isPush: true,
        });
      } catch (pushError) {
        console.warn('⚠️ Erro ao enviar push notification (não crítico):', pushError);
        // Não falhar se push não for enviado
      }
    }

    // 📱 ENVIAR WHATSAPP PARA NOTIFICAÇÕES CRÍTICAS (async, não bloquear)
    if (data.priority === 'high' && (data.type === 'service_scheduled' || data.type === 'service_started' || data.type === 'service_completed' || data.type === 'payment_received' || data.type === 'dispute_opened')) {
      try {
        // Buscar telefone do usuário
        const userDoc = await getDoc(doc(db, 'users', data.userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const phoneNumber = userData.phone || userData.phoneNumber;
          
          if (phoneNumber) {
            const { sendCriticalWhatsAppNotification } = await import('@/services/whatsapp');
            await sendCriticalWhatsAppNotification(
              phoneNumber,
              data.type as any,
              {
                ...(data.data || {}),
                serviceTitle: data.data?.serviceTitle || data.title,
                professionalName: data.data?.professionalName,
                amount: data.data?.amount,
                date: data.data?.date,
                time: data.data?.time,
                reason: data.data?.reason,
                link: data.data?.link || 'https://ajeitaki.com',
              }
            );
          }
        }
      } catch (whatsappError) {
        console.warn('⚠️ Erro ao enviar WhatsApp (não crítico):', whatsappError);
        // Não falhar se WhatsApp não for enviado
      }
    }

    console.log('✅ Notificação criada:', notificationRef.id);
    return notificationRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar notificação:', error);
    throw error;
  }
}

/**
 * Buscar notificações de um usuário
 */
export async function getUserNotifications(
  userId: string,
  limitCount: number = 50
): Promise<Notification[]> {
  try {
    // Query simplificada - apenas where, sem orderBy para evitar índice composto
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(notificationsQuery);
    
    const notifications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Notification[];
    
    // Ordenar no cliente por createdAt (mais recente primeiro)
    notifications.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });
    
    return notifications.slice(0, limitCount);
  } catch (error) {
    console.error('❌ Erro ao buscar notificações:', error);
    throw error;
  }
}

/**
 * Marcar notificação como lida
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await updateDoc(notificationRef, {
      isRead: true,
      readAt: serverTimestamp()
    });

    console.log('✅ Notificação marcada como lida:', notificationId);
  } catch (error) {
    console.error('❌ Erro ao marcar notificação como lida:', error);
    throw error;
  }
}

/**
 * Marcar todas as notificações como lidas
 */
export async function markAllAsRead(userId: string): Promise<void> {
  try {
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      where('isRead', '==', false)
    );

    const snapshot = await getDocs(notificationsQuery);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
      batch.update(doc.ref, {
        isRead: true,
        readAt: serverTimestamp()
      });
    });

    await batch.commit();

    console.log('✅ Todas as notificações marcadas como lidas');
  } catch (error) {
    console.error('❌ Erro ao marcar todas como lidas:', error);
    throw error;
  }
}

/**
 * Contar notificações não lidas
 */
export async function getUnreadCount(userId: string): Promise<number> {
  try {
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      where('isRead', '==', false)
    );

    const snapshot = await getDocs(notificationsQuery);
    return snapshot.size;
  } catch (error) {
    console.error('❌ Erro ao contar não lidas:', error);
    return 0;
  }
}

/**
 * Deletar notificação
 */
export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await deleteDoc(notificationRef);

    console.log('✅ Notificação deletada:', notificationId);
  } catch (error) {
    console.error('❌ Erro ao deletar notificação:', error);
    throw error;
  }
}

// ===========================
// 🔴 TEMPO REAL
// ===========================

/**
 * Ouvir notificações do usuário em tempo real
 */
export function listenToUserNotifications(
  userId: string,
  callback: (notifications: Notification[]) => void
): Unsubscribe {
  // Query simplificada - apenas where, sem orderBy para evitar índice composto
  const notificationsQuery = query(
    collection(db, 'notifications'),
    where('userId', '==', userId)
  );

  return onSnapshot(notificationsQuery, (snapshot) => {
    const notifications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Notification[];
    
    // Ordenar no cliente por createdAt (mais recente primeiro)
    notifications.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });

    callback(notifications.slice(0, 50)); // Limitar a 50 no cliente
  }, (error) => {
    // Silenciar erros de índice - não bloquear a UI
    console.warn('⚠️ Erro no listener de notificações (índice pode estar sendo criado):', error.message);
  });
}

/**
 * Ouvir contador de não lidas em tempo real
 */
export function listenToUnreadCount(
  userId: string,
  callback: (count: number) => void
): Unsubscribe {
  const notificationsQuery = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    where('isRead', '==', false)
  );

  return onSnapshot(notificationsQuery, (snapshot) => {
    callback(snapshot.size);
  });
}

// ===========================
// 🎯 NOTIFICAÇÕES ESPECÍFICAS
// ===========================

/**
 * Notificar profissional sobre novo pedido
 */
export async function notifyNewServiceRequest(
  professionalId: string,
  serviceRequestId: string,
  clientName: string,
  category: string
): Promise<void> {
  await createNotification({
    userId: professionalId,
    userType: 'professional',
    type: 'new_service_request',
    title: '🔔 Novo Pedido!',
    message: `${clientName} está procurando por ${category}`,
    data: { serviceRequestId, clientName, category },
    priority: 'high'
  });
}

/**
 * Notificar cliente sobre nova proposta
 */
export async function notifyNewProposal(
  clientId: string,
  proposalId: string,
  professionalName: string,
  value: number
): Promise<void> {
  await createNotification({
    userId: clientId,
    userType: 'client',
    type: 'new_proposal',
    title: '💰 Nova Proposta!',
    message: `${professionalName} enviou uma proposta de R$ ${value.toFixed(2)}`,
    data: { proposalId, professionalName, value },
    priority: 'high'
  });
}

/**
 * Notificar profissional sobre proposta aceita
 */
export async function notifyProposalAccepted(
  professionalId: string,
  proposalId: string,
  clientName: string
): Promise<void> {
  await createNotification({
    userId: professionalId,
    userType: 'professional',
    type: 'proposal_accepted',
    title: '✅ Proposta Aceita!',
    message: `${clientName} aceitou sua proposta! Combine os detalhes no chat.`,
    data: { proposalId, clientName },
    priority: 'high'
  });
}

/**
 * Notificar sobre nova mensagem no chat
 */
export async function notifyNewMessage(
  recipientId: string,
  recipientType: 'client' | 'professional',
  senderName: string,
  chatId: string
): Promise<void> {
  await createNotification({
    userId: recipientId,
    userType: recipientType,
    type: 'new_message',
    title: `💬 Nova mensagem de ${senderName}`,
    message: 'Clique para ver a conversa',
    data: { chatId, senderName },
    priority: 'medium'
  });
}

/**
 * Notificar profissional sobre pagamento recebido
 */
export async function notifyPaymentReceived(
  professionalId: string,
  amount: number,
  serviceId: string
): Promise<void> {
  await createNotification({
    userId: professionalId,
    userType: 'professional',
    type: 'payment_received',
    title: '💰 Pagamento Recebido!',
    message: `Você recebeu R$ ${amount.toFixed(2)}`,
    data: { amount, serviceId },
    priority: 'high'
  });
}

// ===========================
// 👑 FUNÇÕES ADMIN
// ===========================

/**
 * Enviar notificação para todos os usuários de um tipo
 */
export async function broadcastNotification(data: {
  userType: 'client' | 'professional' | 'all';
  title: string;
  message: string;
  priority?: 'low' | 'medium' | 'high';
}): Promise<void> {
  try {
    const notifications: Promise<string>[] = [];

    // 🔥 BUSCAR CLIENTES
    if (data.userType === 'all' || data.userType === 'client') {
      const clientsQuery = query(collection(db, 'users'));
      const clientsSnapshot = await getDocs(clientsQuery);
      
      clientsSnapshot.docs.forEach(doc => {
        notifications.push(
          createNotification({
            userId: doc.id,
            userType: 'client',
            type: 'admin_message',
            title: data.title,
            message: data.message,
            priority: data.priority || 'medium'
          })
        );
      });
    }

    // 🔥 BUSCAR PROFISSIONAIS
    if (data.userType === 'all' || data.userType === 'professional') {
      const professionalsQuery = query(collection(db, 'professionals'));
      const professionalsSnapshot = await getDocs(professionalsQuery);
      
      professionalsSnapshot.docs.forEach(doc => {
        notifications.push(
          createNotification({
            userId: doc.id,
            userType: 'professional',
            type: 'admin_message',
            title: data.title,
            message: data.message,
            priority: data.priority || 'medium'
          })
        );
      });
    }

    await Promise.all(notifications);

    console.log(`✅ ${notifications.length} notificações enviadas`);
  } catch (error) {
    console.error('❌ Erro ao enviar broadcast:', error);
    throw error;
  }
}

/**
 * Buscar todas as notificações (admin)
 */
export async function getAllNotifications(limitCount: number = 100): Promise<Notification[]> {
  try {
    const notificationsQuery = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(notificationsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Notification[];
  } catch (error) {
    console.error('❌ Erro ao buscar todas as notificações:', error);
    throw error;
  }
}


