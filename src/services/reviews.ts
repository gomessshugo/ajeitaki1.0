/**
 * ⭐ SERVIÇO DE AVALIAÇÕES - AJEITAKI
 * 
 * Sistema completo de avaliações/reviews para clientes e profissionais
 * Permite avaliação mútua após conclusão de serviços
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
  Unsubscribe,
  runTransaction
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Review } from '@/types/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface CreateReviewData {
  serviceRequestId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerType: 'client' | 'professional';
  revieweeId: string;
  revieweeName: string;
  revieweeType: 'client' | 'professional';
  rating: number; // 1-5
  comment: string;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar avaliação
 */
export async function createReview(data: CreateReviewData): Promise<string> {
  try {
    // Validar rating
    if (data.rating < 1 || data.rating > 5) {
      throw new Error('Rating deve estar entre 1 e 5');
    }

    // Verificar se já existe avaliação para este serviço e reviewer
    const existingReview = await getReviewByServiceAndReviewer(
      data.serviceRequestId,
      data.reviewerId
    );

    if (existingReview) {
      throw new Error('Você já avaliou este serviço');
    }

    // Criar avaliação
    const reviewRef = await addDoc(collection(db, 'reviews'), {
      serviceRequestId: data.serviceRequestId,
      reviewer: {
        id: data.reviewerId,
        name: data.reviewerName,
        type: data.reviewerType
      },
      reviewee: {
        id: data.revieweeId,
        name: data.revieweeName,
        type: data.revieweeType
      },
      rating: data.rating,
      comment: data.comment,
      createdAt: serverTimestamp()
    });

    // Atualizar rating médio do reviewee
    await updateUserRating(data.revieweeId, data.revieweeType);

    // 🔥 CRIAR NOTIFICAÇÃO PARA O AVALIADO
    try {
      const { createNotification } = await import('@/services/notifications');
      await createNotification({
        userId: data.revieweeId,
        userType: data.revieweeType,
        type: 'system_update',
        title: '⭐ Nova Avaliação Recebida!',
        message: `${data.reviewerName} avaliou você com ${data.rating} estrelas${data.comment ? ': ' + data.comment.substring(0, 50) + '...' : ''}`,
        data: { reviewId: reviewRef.id, serviceRequestId: data.serviceRequestId },
        priority: 'medium'
      });
    } catch (notifError) {
      console.warn('⚠️ Erro ao criar notificação de avaliação:', notifError);
      // Não falhar se a notificação não for criada
    }

    console.log('✅ Avaliação criada:', reviewRef.id);
    return reviewRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar avaliação:', error);
    throw error;
  }
}

/**
 * Buscar avaliação por ID
 */
export async function getReview(reviewId: string): Promise<Review | null> {
  try {
    const reviewDoc = await getDoc(doc(db, 'reviews', reviewId));
    
    if (reviewDoc.exists()) {
      const data = reviewDoc.data();
      return {
        id: reviewDoc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as Review;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Erro ao buscar avaliação:', error);
    throw error;
  }
}

/**
 * Buscar avaliação por serviço e reviewer
 */
export async function getReviewByServiceAndReviewer(
  serviceRequestId: string,
  reviewerId: string
): Promise<Review | null> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('serviceRequestId', '==', serviceRequestId),
      where('reviewer.id', '==', reviewerId),
      limit(1)
    );

    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    const data = doc.data();
    
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date()
    } as Review;
  } catch (error) {
    console.error('❌ Erro ao buscar avaliação:', error);
    throw error;
  }
}

/**
 * Buscar avaliações de um usuário (quem recebeu)
 */
export async function getUserReviews(
  userId: string,
  limitCount: number = 50
): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('reviewee.id', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as Review;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar avaliações do usuário:', error);
    throw error;
  }
}

/**
 * Buscar avaliações de um serviço
 */
export async function getServiceReviews(
  serviceRequestId: string
): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('serviceRequestId', '==', serviceRequestId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as Review;
    });
  } catch (error) {
    console.error('❌ Erro ao buscar avaliações do serviço:', error);
    throw error;
  }
}

/**
 * Calcular rating médio de um usuário
 */
export async function calculateUserRating(userId: string): Promise<{
  average: number;
  count: number;
}> {
  try {
    const reviews = await getUserReviews(userId, 1000); // Buscar todas
    
    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }

    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    const average = total / reviews.length;

    return {
      average: Math.round(average * 10) / 10, // Arredondar para 1 casa decimal
      count: reviews.length
    };
  } catch (error) {
    console.error('❌ Erro ao calcular rating:', error);
    throw error;
  }
}

/**
 * Atualizar rating médio do usuário no perfil
 */
export async function updateUserRating(
  userId: string,
  userType: 'client' | 'professional'
): Promise<void> {
  try {
    const { average, count } = await calculateUserRating(userId);
    
    const collectionName = userType === 'client' ? 'users' : 'professionals';
    const userRef = doc(db, collectionName, userId);

    await updateDoc(userRef, {
      rating: average,
      reviewsCount: count,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Rating atualizado:', userId, average, count);
  } catch (error) {
    console.error('❌ Erro ao atualizar rating:', error);
    // Não lançar erro, apenas logar (pode ser que o perfil não exista ainda)
  }
}

/**
 * Verificar se usuário pode avaliar um serviço
 */
export async function canUserReviewService(
  serviceRequestId: string,
  userId: string
): Promise<boolean> {
  try {
    // Buscar o serviço
    const serviceDoc = await getDoc(doc(db, 'service_requests', serviceRequestId));
    
    if (!serviceDoc.exists()) {
      return false;
    }

    const service = serviceDoc.data();

    // Verificar se o serviço está concluído
    if (service.status !== 'completed') {
      return false;
    }

    // Verificar se o usuário participou do serviço
    const isClient = service.clientId === userId || 
                     (service.client && service.client.id === userId);
    const isProfessional = service.acceptedProfessionalId === userId ||
                          (service.professional && service.professional.id === userId);

    if (!isClient && !isProfessional) {
      return false;
    }

    // Verificar se já avaliou
    const existingReview = await getReviewByServiceAndReviewer(serviceRequestId, userId);
    
    return !existingReview;
  } catch (error) {
    console.error('❌ Erro ao verificar se pode avaliar:', error);
    return false;
  }
}

// ===========================
// 🔴 TEMPO REAL
// ===========================

/**
 * Ouvir avaliações de um usuário em tempo real
 */
export function listenToUserReviews(
  userId: string,
  callback: (reviews: Review[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reviews'),
    where('reviewee.id', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(q, (snapshot) => {
    const reviews = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as Review;
    });

    callback(reviews);
  }, (error) => {
    console.error('❌ Erro ao ouvir avaliações:', error);
    callback([]);
  });
}

/**
 * Ouvir avaliações de um serviço em tempo real
 */
export function listenToServiceReviews(
  serviceRequestId: string,
  callback: (reviews: Review[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reviews'),
    where('serviceRequestId', '==', serviceRequestId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const reviews = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as Review;
    });

    callback(reviews);
  }, (error) => {
    console.error('❌ Erro ao ouvir avaliações do serviço:', error);
    callback([]);
  });
}

