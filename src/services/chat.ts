/**
 * 💬 SERVIÇO DE CHAT - AJEITAKI
 * 
 * Gerencia toda a comunicação entre clientes e profissionais
 * Admin pode intermediar qualquer conversa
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
  onSnapshot,
  serverTimestamp,
  Timestamp,
  limit,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderType: 'client' | 'professional' | 'admin';
  message: string;
  imageUrl?: string;
  fileUrl?: string;
  fileName?: string;
  isRead: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Chat {
  id: string;
  serviceRequestId: string;
  clientId: string;
  clientName: string;
  professionalId: string;
  professionalName: string;
  lastMessage: string;
  lastMessageAt: Timestamp;
  unreadCountClient: number;
  unreadCountProfessional: number;
  status: 'active' | 'closed' | 'disputed';
  adminIntervention: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // 🔥 Indicador de digitação
  isTypingClient?: boolean;
  isTypingProfessional?: boolean;
  isTypingAdmin?: boolean;
  lastTypingAtClient?: Timestamp;
  lastTypingAtProfessional?: Timestamp;
  lastTypingAtAdmin?: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar novo chat entre cliente e profissional
 */
export async function createChat(data: {
  serviceRequestId: string;
  clientId: string;
  clientName: string;
  professionalId: string;
  professionalName: string;
}): Promise<string> {
  try {
    const chatRef = await addDoc(collection(db, 'chats'), {
      serviceRequestId: data.serviceRequestId,
      clientId: data.clientId,
      clientName: data.clientName,
      professionalId: data.professionalId,
      professionalName: data.professionalName,
      lastMessage: 'Chat iniciado',
      lastMessageAt: serverTimestamp(),
      unreadCountClient: 0,
      unreadCountProfessional: 0,
      status: 'active',
      adminIntervention: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    console.log('✅ Chat criado:', chatRef.id);
    return chatRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar chat:', error);
    throw error;
  }
}

/**
 * Enviar mensagem no chat
 */
export async function sendMessage(data: {
  chatId: string;
  senderId: string;
  senderName: string;
  senderType: 'client' | 'professional' | 'admin';
  message: string;
  imageUrl?: string;
  fileUrl?: string;
  fileName?: string;
}): Promise<string> {
  try {
    // Adicionar mensagem
    const messageRef = await addDoc(collection(db, 'chatMessages'), {
      chatId: data.chatId,
      senderId: data.senderId,
      senderName: data.senderName,
      senderType: data.senderType,
      message: data.message,
      imageUrl: data.imageUrl || null,
      fileUrl: data.fileUrl || null,
      fileName: data.fileName || null,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Atualizar chat com última mensagem
    const chatRef = doc(db, 'chats', data.chatId);
    const chatDoc = await getDoc(chatRef);
    
    if (chatDoc.exists()) {
      const chatData = chatDoc.data();
      const updateData: any = {
        lastMessage: data.message.substring(0, 100),
        lastMessageAt: serverTimestamp()
        // Removido updatedAt para evitar loops de atualização
      };

      // Incrementar contador de não lidas
      if (data.senderType === 'client') {
        updateData.unreadCountProfessional = (chatData.unreadCountProfessional || 0) + 1;
      } else if (data.senderType === 'professional') {
        updateData.unreadCountClient = (chatData.unreadCountClient || 0) + 1;
      }

      await updateDoc(chatRef, updateData);

      // 🔥 CRIAR NOTIFICAÇÃO PARA O RECEPTOR (async, não bloquear)
      try {
        const { notifyNewMessage } = await import('@/services/notifications');
        const recipientId = data.senderType === 'client' 
          ? chatData.professionalId 
          : chatData.clientId;
        const recipientType = data.senderType === 'client' ? 'professional' : 'client';
        
        // Não aguardar notificação - não crítico
        notifyNewMessage(
          recipientId,
          recipientType,
          data.senderName,
          data.chatId
        ).catch(() => {
          // Silenciar erros de notificação
        });
      } catch (notifError) {
        // Silenciar erros de notificação
      }
    }

    return messageRef.id;
  } catch (error: any) {
    console.error('❌ Erro ao enviar mensagem:', error.message);
    throw error;
  }
}

/**
 * Marcar mensagens como lidas
 */
export async function markAsRead(chatId: string, userId: string, userType: 'client' | 'professional'): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    
    const updateData: any = {};
    // Removido updatedAt para evitar loops de atualização

    if (userType === 'client') {
      updateData.unreadCountClient = 0;
    } else {
      updateData.unreadCountProfessional = 0;
    }

    await updateDoc(chatRef, updateData);

    // Marcar mensagens específicas como lidas (simplificado - sem query complexa)
    // Buscar apenas mensagens do chat e filtrar no cliente
    try {
      const messagesQuery = query(
        collection(db, 'chatMessages'),
        where('chatId', '==', chatId),
        where('isRead', '==', false)
      );

      const snapshot = await getDocs(messagesQuery);
      const updates = snapshot.docs
        .filter(doc => doc.data().senderId !== userId) // Filtrar no cliente
        .map(doc =>
          updateDoc(doc.ref, {
            isRead: true,
            updatedAt: serverTimestamp()
          })
        );

      if (updates.length > 0) {
        await Promise.all(updates);
      }

      console.log('✅ Mensagens marcadas como lidas');
    } catch (queryError: any) {
      // Se a query falhar (índice não criado), apenas logar o erro mas não bloquear
      console.warn('⚠️ Não foi possível marcar mensagens como lidas (índice pode estar sendo criado):', queryError.message);
      // Continuar sem erro - o contador de não lidas já foi atualizado acima
    }
  } catch (error) {
    console.error('❌ Erro ao marcar como lido:', error);
    throw error;
  }
}

/**
 * Buscar ou criar chat entre cliente e profissional para um pedido
 */
export async function getOrCreateChat(data: {
  serviceRequestId: string;
  clientId: string;
  professionalId: string;
  clientName?: string;
  professionalName?: string;
}): Promise<string> {
  try {
    // Primeiro, tentar encontrar chat existente
    const chatsQuery = query(
      collection(db, 'chats'),
      where('serviceRequestId', '==', data.serviceRequestId),
      where('clientId', '==', data.clientId),
      where('professionalId', '==', data.professionalId)
    );

    const existingChats = await getDocs(chatsQuery);
    
    if (!existingChats.empty) {
      // Chat já existe, retornar o ID
      const existingChat = existingChats.docs[0];
      console.log('✅ Chat existente encontrado:', existingChat.id);
      return existingChat.id;
    }

    // Chat não existe, criar novo
    console.log('📝 Criando novo chat...');
    const chatId = await createChat({
      serviceRequestId: data.serviceRequestId,
      clientId: data.clientId,
      clientName: data.clientName || 'Cliente',
      professionalId: data.professionalId,
      professionalName: data.professionalName || 'Profissional'
    });

    return chatId;
  } catch (error) {
    console.error('❌ Erro ao buscar/criar chat:', error);
    throw error;
  }
}

/**
 * Buscar chat por ID
 */
export async function getChatById(chatId: string): Promise<Chat | null> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    const chatDoc = await getDoc(chatRef);

    if (!chatDoc.exists()) {
      return null;
    }

    return {
      id: chatDoc.id,
      ...chatDoc.data()
    } as Chat;
  } catch (error) {
    console.error('❌ Erro ao buscar chat:', error);
    throw error;
  }
}

/**
 * Buscar chats de um usuário
 */
export async function getUserChats(userId: string, userType: 'client' | 'professional'): Promise<Chat[]> {
  try {
    const field = userType === 'client' ? 'clientId' : 'professionalId';
    
    const chatsQuery = query(
      collection(db, 'chats'),
      where(field, '==', userId),
      orderBy('lastMessageAt', 'desc')
    );

    const snapshot = await getDocs(chatsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Chat[];
  } catch (error) {
    console.error('❌ Erro ao buscar chats do usuário:', error);
    throw error;
  }
}

/**
 * Buscar mensagens de um chat
 */
export async function getChatMessages(chatId: string, limitCount: number = 50): Promise<ChatMessage[]> {
  try {
    const messagesQuery = query(
      collection(db, 'chatMessages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(messagesQuery);
    
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ChatMessage[];

    return messages.reverse(); // Mais antigas primeiro
  } catch (error) {
    console.error('❌ Erro ao buscar mensagens:', error);
    throw error;
  }
}

/**
 * Fechar chat
 */
export async function closeChat(chatId: string): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      status: 'closed',
      updatedAt: serverTimestamp()
    });

    console.log('✅ Chat fechado:', chatId);
  } catch (error) {
    console.error('❌ Erro ao fechar chat:', error);
    throw error;
  }
}

/**
 * Marcar chat como disputado (admin intervém)
 */
export async function markChatAsDisputed(chatId: string): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      status: 'disputed',
      adminIntervention: true,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Chat marcado como disputado:', chatId);
  } catch (error) {
    console.error('❌ Erro ao marcar chat como disputado:', error);
    throw error;
  }
}

// ===========================
// 🔴 TEMPO REAL
// ===========================

/**
 * Ouvir um chat específico em tempo real
 */
export function listenToChat(
  chatId: string,
  callback: (chat: Chat | null) => void
): Unsubscribe {
  const chatRef = doc(db, 'chats', chatId);

  return onSnapshot(chatRef, (snapshot) => {
    if (snapshot.exists()) {
      const chat = {
        id: snapshot.id,
        ...snapshot.data()
      } as Chat;
      callback(chat);
    } else {
      callback(null);
    }
  });
}

/**
 * Ouvir mensagens em tempo real
 */
export function listenToChatMessages(
  chatId: string,
  callback: (messages: ChatMessage[]) => void
): Unsubscribe {
  // Query simplificada - apenas where, sem orderBy para evitar necessidade de índice
  const messagesQuery = query(
    collection(db, 'chatMessages'),
    where('chatId', '==', chatId)
  );

  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      const messages = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as ChatMessage[];
      
      // Ordenar no cliente por createdAt
      messages.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
        const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
        return aTime - bTime;
      });

      callback(messages);
    },
    () => {
      // Silenciar erros - não bloquear a UI
    }
  );
}

/**
 * Ouvir chats do usuário em tempo real
 */
export function listenToUserChats(
  userId: string,
  userType: 'client' | 'professional',
  callback: (chats: Chat[]) => void
): Unsubscribe {
  const field = userType === 'client' ? 'clientId' : 'professionalId';
  
  // Query simplificada - apenas where, sem orderBy para evitar índice composto
  const chatsQuery = query(
    collection(db, 'chats'),
    where(field, '==', userId)
  );

  return onSnapshot(chatsQuery, (snapshot) => {
    const chats = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Chat[];

    // Ordenar no cliente por lastMessageAt (mais recente primeiro)
    chats.sort((a, b) => {
      const aTime = a.lastMessageAt?.toMillis?.() || a.lastMessageAt || 0;
      const bTime = b.lastMessageAt?.toMillis?.() || b.lastMessageAt || 0;
      return bTime - aTime; // Descendente
    });

    callback(chats);
  }, (error) => {
    // Silenciar erros de índice - não bloquear a UI
    console.warn('⚠️ Erro no listener de chats (índice pode estar sendo criado):', error.message);
  });
}

// ===========================
// 👑 FUNÇÕES ADMIN
// ===========================

/**
 * Buscar todos os chats (admin)
 */
export async function getAllChats(): Promise<Chat[]> {
  try {
    const chatsQuery = query(
      collection(db, 'chats'),
      orderBy('lastMessageAt', 'desc')
    );

    const snapshot = await getDocs(chatsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Chat[];
  } catch (error) {
    console.error('❌ Erro ao buscar todos os chats:', error);
    throw error;
  }
}

/**
 * Buscar chats disputados (admin)
 */
export async function getDisputedChats(): Promise<Chat[]> {
  try {
    const chatsQuery = query(
      collection(db, 'chats'),
      where('status', '==', 'disputed'),
      orderBy('updatedAt', 'desc')
    );

    const snapshot = await getDocs(chatsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Chat[];
  } catch (error) {
    console.error('❌ Erro ao buscar chats disputados:', error);
    throw error;
  }
}

/**
 * Admin intervém no chat
 */
export async function adminInterveneChatNotify(chatId: string): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      adminIntervention: true,
      updatedAt: serverTimestamp()
    });

    // Enviar mensagem automática
    await sendMessage({
      chatId,
      senderId: 'admin',
      senderName: 'Administração AjeitaKi',
      senderType: 'admin',
      message: '👋 Olá! Um administrador entrou na conversa para ajudar. Como podemos resolver isso?'
    });

    console.log('✅ Admin interveio no chat:', chatId);
  } catch (error) {
    console.error('❌ Erro ao admin intervir:', error);
    throw error;
  }
}

// ===========================
// ⌨️ INDICADOR DE DIGITAÇÃO
// ===========================

/**
 * Atualizar status de digitação no chat
 */
export async function updateChatTypingStatus(
  chatId: string,
  userId: string,
  userType: 'client' | 'professional' | 'admin',
  isTyping: boolean
): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    const updateData: any = {};
    // Removido updatedAt para evitar loops de atualização

    if (userType === 'client') {
      updateData.isTypingClient = isTyping;
      updateData.lastTypingAtClient = isTyping ? serverTimestamp() : null;
    } else if (userType === 'professional') {
      updateData.isTypingProfessional = isTyping;
      updateData.lastTypingAtProfessional = isTyping ? serverTimestamp() : null;
    } else if (userType === 'admin') {
      updateData.isTypingAdmin = isTyping;
      updateData.lastTypingAtAdmin = isTyping ? serverTimestamp() : null;
    }

    await updateDoc(chatRef, updateData);
  } catch (error) {
    // Silenciar erros de digitação - não crítico
  }
}

/**
 * Ouvir status de digitação de um chat em tempo real
 */
export function listenToChatTypingStatus(
  chatId: string,
  callback: (isClientTyping: boolean, isProfessionalTyping: boolean, isAdminTyping: boolean) => void
): Unsubscribe {
  const chatRef = doc(db, 'chats', chatId);
  return onSnapshot(chatRef, (doc) => {
    if (doc.exists()) {
      const chatData = doc.data() as Chat;
      const now = Timestamp.now().toMillis();
      const typingThreshold = 5000; // 5 segundos

      const isClientTyping = chatData.isTypingClient && 
                             (now - (chatData.lastTypingAtClient?.toMillis() || 0) < typingThreshold);
      const isProfessionalTyping = chatData.isTypingProfessional && 
                                   (now - (chatData.lastTypingAtProfessional?.toMillis() || 0) < typingThreshold);
      const isAdminTyping = chatData.isTypingAdmin && 
                            (now - (chatData.lastTypingAtAdmin?.toMillis() || 0) < typingThreshold);
      
      callback(isClientTyping, isProfessionalTyping, isAdminTyping);
    }
  });
}


