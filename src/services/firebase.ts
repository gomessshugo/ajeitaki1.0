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
  limit,
  onSnapshot,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { 
  ServiceRequest, 
  ServiceProposal, 
  User, 
  Chat, 
  ChatMessage, 
  Review, 
  Payment,
  Notification,
  ServiceCategory 
} from '@/types/firebase';

// ========== CHATS SERVICE ==========
export const chatsService = {
  // Buscar chats do usuário
  async getByUser(userId: string): Promise<Chat[]> {
    try {
      const q = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', userId),
        orderBy('lastMessageAt', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        lastMessageAt: doc.data().lastMessageAt?.toDate()
      })) as Chat[];
    } catch (error) {
      console.error('Erro ao buscar chats:', error);
      throw error;
    }
  },

  // Criar novo chat
  async create(chat: Omit<Chat, 'id' | 'createdAt' | 'lastMessageAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'chats'), {
        ...chat,
        createdAt: Timestamp.now(),
        lastMessageAt: Timestamp.now()
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar chat:', error);
      throw error;
    }
  },

  // Atualizar chat
  async update(chatId: string, updates: Partial<Chat>): Promise<void> {
    try {
      const chatRef = doc(db, 'chats', chatId);
      await updateDoc(chatRef, {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Erro ao atualizar chat:', error);
      throw error;
    }
  }
};

// ========== SERVICE CATEGORIES ==========
export const categoriesService = {
  // Buscar todas as categorias
  async getAll(): Promise<ServiceCategory[]> {
    try {
      const q = query(collection(db, 'categories'), where('active', '==', true), orderBy('name'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      })) as ServiceCategory[];
    } catch (error) {
      console.error('Erro ao buscar categorias:', error);
      throw error;
    }
  },

  // Criar categoria
  async create(category: Omit<ServiceCategory, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'categories'), {
        ...category,
        createdAt: Timestamp.now()
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar categoria:', error);
      throw error;
    }
  }
};

// ========== SERVICE REQUESTS ==========
export const serviceRequestsService = {
  // Criar solicitação de serviço
  async create(request: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt' | 'proposals'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'service_requests'), {
        ...request,
        proposals: [],
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar solicitação:', error);
      throw error;
    }
  },

  // Buscar solicitações por cliente
  async getByClient(clientId: string): Promise<ServiceRequest[]> {
    try {
      const q = query(
        collection(db, 'service_requests'),
        where('client.id', '==', clientId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
        completedAt: doc.data().completedAt?.toDate()
      })) as ServiceRequest[];
    } catch (error) {
      console.error('Erro ao buscar solicitações do cliente:', error);
      throw error;
    }
  },

  // Buscar solicitações abertas por categoria/localização
  async getOpen(filters?: { category?: string; city?: string; limit?: number }): Promise<ServiceRequest[]> {
    try {
      let q = query(
        collection(db, 'service_requests'),
        where('status', '==', 'open')
      );

      if (filters?.category) {
        q = query(q, where('category', '==', filters.category));
      }

      if (filters?.city) {
        q = query(q, where('location.city', '==', filters.city));
      }

      q = query(q, orderBy('createdAt', 'desc'));

      if (filters?.limit) {
        q = query(q, limit(filters.limit));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate()
      })) as ServiceRequest[];
    } catch (error) {
      console.error('Erro ao buscar solicitações abertas:', error);
      throw error;
    }
  },

  // Atualizar status da solicitação
  async updateStatus(requestId: string, status: ServiceRequest['status']): Promise<void> {
    try {
      await updateDoc(doc(db, 'service_requests', requestId), {
        status,
        updatedAt: Timestamp.now(),
        ...(status === 'completed' && { completedAt: Timestamp.now() })
      });
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      throw error;
    }
  },

  // Buscar por ID
  async getById(requestId: string): Promise<ServiceRequest | null> {
    try {
      const docSnap = await getDoc(doc(db, 'service_requests', requestId));
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate(),
          updatedAt: docSnap.data().updatedAt?.toDate(),
          completedAt: docSnap.data().completedAt?.toDate()
        } as ServiceRequest;
      }
      return null;
    } catch (error) {
      console.error('Erro ao buscar solicitação:', error);
      throw error;
    }
  }
};

// ========== SERVICE PROPOSALS ==========
export const proposalsService = {
  // Criar proposta
  async create(proposal: Omit<ServiceProposal, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // Adicionar proposta à coleção
      const docRef = await addDoc(collection(db, 'proposals'), {
        ...proposal,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      });

      // Atualizar a solicitação com a nova proposta
      const requestDoc = doc(db, 'service_requests', proposal.serviceRequestId);
      const requestSnap = await getDoc(requestDoc);
      
      if (requestSnap.exists()) {
        const currentProposals = requestSnap.data().proposals || [];
        await updateDoc(requestDoc, {
          proposals: [...currentProposals, docRef.id],
          status: 'proposals_received',
          updatedAt: Timestamp.now()
        });
      }

      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar proposta:', error);
      throw error;
    }
  },

  // Buscar propostas por profissional
  async getByProfessional(professionalId: string): Promise<ServiceProposal[]> {
    try {
      const q = query(
        collection(db, 'proposals'),
        where('professional.id', '==', professionalId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate()
      })) as ServiceProposal[];
    } catch (error) {
      console.error('Erro ao buscar propostas do profissional:', error);
      throw error;
    }
  },

  // Aceitar proposta
  async accept(proposalId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Atualizar proposta aceita
      const proposalRef = doc(db, 'proposals', proposalId);
      batch.update(proposalRef, {
        status: 'accepted',
        updatedAt: Timestamp.now()
      });

      // Buscar a proposta para pegar o serviceRequestId
      const proposalSnap = await getDoc(proposalRef);
      if (proposalSnap.exists()) {
        const proposalData = proposalSnap.data();
        
        // Atualizar solicitação
        const requestRef = doc(db, 'service_requests', proposalData.serviceRequestId);
        batch.update(requestRef, {
          status: 'accepted',
          professional: proposalData.professional,
          updatedAt: Timestamp.now()
        });

        // Rejeitar outras propostas
        const otherProposalsQuery = query(
          collection(db, 'proposals'),
          where('serviceRequestId', '==', proposalData.serviceRequestId),
          where('status', '==', 'pending')
        );
        const otherProposalsSnap = await getDocs(otherProposalsQuery);
        
        otherProposalsSnap.docs.forEach(doc => {
          if (doc.id !== proposalId) {
            batch.update(doc.ref, {
              status: 'rejected',
              updatedAt: Timestamp.now()
            });
          }
        });
      }

      await batch.commit();
    } catch (error) {
      console.error('Erro ao aceitar proposta:', error);
      throw error;
    }
  }
};

// ========== USERS ==========
export const usersService = {
  // Criar usuário
  async create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'users'), {
        ...user,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      throw error;
    }
  },

  // Buscar usuário por ID
  async getById(userId: string): Promise<User | null> {
    try {
      const docSnap = await getDoc(doc(db, 'users', userId));
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate(),
          updatedAt: docSnap.data().updatedAt?.toDate()
        } as User;
      }
      return null;
    } catch (error) {
      console.error('Erro ao buscar usuário:', error);
      throw error;
    }
  },

  // Buscar profissionais por especialidade
  async getProfessionalsBySpecialty(specialty: string, city?: string): Promise<User[]> {
    try {
      let q = query(
        collection(db, 'users'),
        where('type', '==', 'professional'),
        where('status', '==', 'active'),
        where('professionalData.verified', '==', true),
        where('professionalData.specialties', 'array-contains', specialty)
      );

      const snapshot = await getDocs(q);
      let professionals = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate()
      })) as User[];

      // Filtrar por cidade se especificada (não podemos fazer no query devido às limitações do Firestore)
      if (city) {
        professionals = professionals.filter(prof => 
          prof.clientData?.address.city.toLowerCase() === city.toLowerCase()
        );
      }

      return professionals;
    } catch (error) {
      console.error('Erro ao buscar profissionais:', error);
      throw error;
    }
  },

  async getProfessionals(options?: {
    specialties?: string[];
    city?: string;
    limit?: number;
  }): Promise<User[]> {
    try {
      let q = query(
        collection(db, 'users'),
        where('type', '==', 'professional'),
        where('status', '==', 'active')
      );

      if (options?.specialties && options.specialties.length === 1) {
        q = query(q, where('professionalData.specialties', 'array-contains', options.specialties[0]));
      }

      const snapshot = await getDocs(q);
      let professionals = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate()
      })) as User[];

      if (options?.specialties && options.specialties.length > 1) {
        professionals = professionals.filter(prof =>
          options.specialties?.every(specialty => prof.professionalData?.specialties?.includes(specialty))
        );
      }

      if (options?.city) {
        professionals = professionals.filter(prof =>
          prof.clientData?.address.city?.toLowerCase() === options.city?.toLowerCase()
        );
      }

      if (options?.limit && professionals.length > options.limit) {
        professionals = professionals.slice(0, options.limit);
      }

      return professionals;
    } catch (error) {
      console.error('Erro ao buscar profissionais:', error);
      throw error;
    }
  },

  // Atualizar usuário
  async update(userId: string, updates: Partial<User>): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', userId), {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      throw error;
    }
  }
};

// ========== NOTIFICATIONS ==========
export const notificationsService = {
  // Criar notificação
  async create(notification: Omit<Notification, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'notifications'), {
        ...notification,
        createdAt: Timestamp.now()
      });
      return docRef.id;
    } catch (error) {
      console.error('Erro ao criar notificação:', error);
      throw error;
    }
  },

  // Buscar notificações do usuário
  async getByUser(userId: string): Promise<Notification[]> {
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      })) as Notification[];
    } catch (error) {
      console.error('Erro ao buscar notificações:', error);
      throw error;
    }
  },

  // Marcar como lida
  async markAsRead(notificationId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true
      });
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
      throw error;
    }
  }
};

// ========== REAL-TIME LISTENERS ==========
export const realtimeService = {
  // Escutar mudanças nas solicitações do cliente
  onClientRequests(clientId: string, callback: (requests: ServiceRequest[]) => void) {
    const q = query(
      collection(db, 'service_requests'),
      where('client.id', '==', clientId),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
        completedAt: doc.data().completedAt?.toDate()
      })) as ServiceRequest[];
      callback(requests);
    });
  },

  // Escutar notificações do usuário
  onUserNotifications(userId: string, callback: (notifications: Notification[]) => void) {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      where('read', '==', false),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      })) as Notification[];
      callback(notifications);
    });
  }
};
