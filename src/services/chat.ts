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
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Incrementar contador de não lidas
      if (data.senderType === 'client') {
        updateData.unreadCountProfessional = (chatData.unreadCountProfessional || 0) + 1;
      } else if (data.senderType === 'professional') {
        updateData.unreadCountClient = (chatData.unreadCountClient || 0) + 1;
      }

      await updateDoc(chatRef, updateData);
    }

    console.log('✅ Mensagem enviada:', messageRef.id);
    return messageRef.id;
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error);
    throw error;
  }
}

/**
 * Marcar mensagens como lidas
 */
export async function markAsRead(chatId: string, userId: string, userType: 'client' | 'professional'): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    
    const updateData: any = {
      updatedAt: serverTimestamp()
    };

    if (userType === 'client') {
      updateData.unreadCountClient = 0;
    } else {
      updateData.unreadCountProfessional = 0;
    }

    await updateDoc(chatRef, updateData);

    // Marcar mensagens específicas como lidas
    const messagesQuery = query(
      collection(db, 'chatMessages'),
      where('chatId', '==', chatId),
      where('senderId', '!=', userId),
      where('isRead', '==', false)
    );

    const snapshot = await getDocs(messagesQuery);
    const updates = snapshot.docs.map(doc =>
      updateDoc(doc.ref, {
        isRead: true,
        updatedAt: serverTimestamp()
      })
    );

    await Promise.all(updates);

    console.log('✅ Mensagens marcadas como lidas');
  } catch (error) {
    console.error('❌ Erro ao marcar como lido:', error);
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
  const messagesQuery = query(
    collection(db, 'chatMessages'),
    where('chatId', '==', chatId),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(messagesQuery, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ChatMessage[];

    callback(messages);
  });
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
  
  const chatsQuery = query(
    collection(db, 'chats'),
    where(field, '==', userId),
    orderBy('lastMessageAt', 'desc')
  );

  return onSnapshot(chatsQuery, (snapshot) => {
    const chats = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Chat[];

    callback(chats);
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


