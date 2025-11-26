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
  Timestamp,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface ContentReport {
  id?: string;
  reportedBy: string; // User ID que fez a denúncia
  contentType: 'review' | 'message' | 'profile' | 'service_request' | 'portfolio';
  contentId: string; // ID do conteúdo denunciado
  reason: 'spam' | 'inappropriate' | 'harassment' | 'fake' | 'other';
  description?: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  reviewedBy?: string; // Admin ID que revisou
  reviewedAt?: Timestamp;
  resolution?: 'approved' | 'rejected' | 'content_removed' | 'user_warned' | 'user_banned';
  resolutionNotes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ReviewModeration {
  id?: string;
  reviewId: string;
  status: 'pending' | 'approved' | 'rejected' | 'edited';
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  moderationNotes?: string;
  originalContent?: string;
  editedContent?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserBan {
  id?: string;
  userId: string;
  bannedBy: string; // Admin ID
  reason: string;
  banType: 'temporary' | 'permanent';
  expiresAt?: Timestamp; // Para bans temporários
  createdAt: Timestamp;
  isActive: boolean;
}

/**
 * Criar uma denúncia de conteúdo
 */
export async function reportContent(data: {
  reportedBy: string;
  contentType: ContentReport['contentType'];
  contentId: string;
  reason: ContentReport['reason'];
  description?: string;
}): Promise<string> {
  try {
    const reportData: Omit<ContentReport, 'id'> = {
      ...data,
      status: 'pending',
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    const docRef = await addDoc(collection(db, 'content_reports'), reportData);
    return docRef.id;
  } catch (error) {
    console.error('Erro ao criar denúncia:', error);
    throw error;
  }
}

/**
 * Buscar todas as denúncias
 */
export async function getAllReports(): Promise<ContentReport[]> {
  try {
    const q = query(
      collection(db, 'content_reports'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ContentReport[];
  } catch (error) {
    console.error('Erro ao buscar denúncias:', error);
    throw error;
  }
}

/**
 * Buscar denúncias pendentes
 */
export async function getPendingReports(): Promise<ContentReport[]> {
  try {
    const q = query(
      collection(db, 'content_reports'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ContentReport[];
  } catch (error) {
    console.error('Erro ao buscar denúncias pendentes:', error);
    throw error;
  }
}

/**
 * Atualizar status de uma denúncia
 */
export async function updateReportStatus(
  reportId: string,
  status: ContentReport['status'],
  reviewedBy: string,
  resolution?: ContentReport['resolution'],
  resolutionNotes?: string
): Promise<void> {
  try {
    const updateData: any = {
      status,
      reviewedBy,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (resolution) {
      updateData.resolution = resolution;
    }

    if (resolutionNotes) {
      updateData.resolutionNotes = resolutionNotes;
    }

    await updateDoc(doc(db, 'content_reports', reportId), updateData);
  } catch (error) {
    console.error('Erro ao atualizar status da denúncia:', error);
    throw error;
  }
}

/**
 * Listener para denúncias pendentes
 */
export function listenToPendingReports(
  callback: (reports: ContentReport[]) => void
): () => void {
  const q = query(
    collection(db, 'content_reports'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const reports = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ContentReport[];
    callback(reports);
  });
}

/**
 * Moderar uma avaliação
 */
export async function moderateReview(
  reviewId: string,
  status: ReviewModeration['status'],
  reviewedBy: string,
  moderationNotes?: string,
  editedContent?: string
): Promise<void> {
  try {
    // Buscar avaliação original
    const reviewDoc = await getDoc(doc(db, 'reviews', reviewId));
    const reviewData = reviewDoc.data();

    // Criar ou atualizar registro de moderação
    const moderationData: Omit<ReviewModeration, 'id'> = {
      reviewId,
      status,
      reviewedBy,
      reviewedAt: serverTimestamp() as Timestamp,
      moderationNotes,
      originalContent: reviewData?.comment,
      editedContent,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    // Verificar se já existe moderação
    const moderationQuery = query(
      collection(db, 'review_moderations'),
      where('reviewId', '==', reviewId)
    );
    const existingModeration = await getDocs(moderationQuery);

    if (!existingModeration.empty) {
      // Atualizar moderação existente
      const moderationId = existingModeration.docs[0].id;
      await updateDoc(doc(db, 'review_moderations', moderationId), {
        status,
        reviewedBy,
        reviewedAt: serverTimestamp(),
        moderationNotes,
        editedContent,
        updatedAt: serverTimestamp()
      });
    } else {
      // Criar nova moderação
      await addDoc(collection(db, 'review_moderations'), moderationData);
    }

    // Atualizar avaliação se necessário
    if (status === 'approved' && editedContent) {
      await updateDoc(doc(db, 'reviews', reviewId), {
        comment: editedContent,
        moderated: true,
        updatedAt: serverTimestamp()
      });
    } else if (status === 'rejected') {
      // Remover avaliação
      await updateDoc(doc(db, 'reviews', reviewId), {
        comment: '[Avaliação removida por violar nossos termos de uso]',
        moderated: true,
        removed: true,
        updatedAt: serverTimestamp()
      });
    } else if (status === 'approved') {
      await updateDoc(doc(db, 'reviews', reviewId), {
        moderated: true,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.error('Erro ao moderar avaliação:', error);
    throw error;
  }
}

/**
 * Buscar avaliações pendentes de moderação
 */
export async function getPendingReviews(): Promise<any[]> {
  try {
    // Buscar avaliações que não foram moderadas ou foram reportadas
    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('moderated', '==', false),
      orderBy('createdAt', 'desc')
    );
    const reviewsSnapshot = await getDocs(reviewsQuery);
    return reviewsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Erro ao buscar avaliações pendentes:', error);
    throw error;
  }
}

/**
 * Banir usuário
 */
export async function banUser(
  userId: string,
  bannedBy: string,
  reason: string,
  banType: 'temporary' | 'permanent',
  expiresAt?: Date
): Promise<string> {
  try {
    const banData: Omit<UserBan, 'id'> = {
      userId,
      bannedBy,
      reason,
      banType,
      expiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : undefined,
      createdAt: serverTimestamp() as Timestamp,
      isActive: true
    };

    const docRef = await addDoc(collection(db, 'user_bans'), banData);

    // Atualizar status do usuário
    await updateDoc(doc(db, 'users', userId), {
      status: 'banned',
      bannedAt: serverTimestamp(),
      banReason: reason
    });

    return docRef.id;
  } catch (error) {
    console.error('Erro ao banir usuário:', error);
    throw error;
  }
}

/**
 * Desbanir usuário
 */
export async function unbanUser(userId: string): Promise<void> {
  try {
    // Buscar ban ativo
    const bansQuery = query(
      collection(db, 'user_bans'),
      where('userId', '==', userId),
      where('isActive', '==', true)
    );
    const bansSnapshot = await getDocs(bansQuery);

    // Desativar todos os bans
    for (const banDoc of bansSnapshot.docs) {
      await updateDoc(doc(db, 'user_bans', banDoc.id), {
        isActive: false,
        updatedAt: serverTimestamp()
      });
    }

    // Atualizar status do usuário
    await updateDoc(doc(db, 'users', userId), {
      status: 'active',
      bannedAt: null,
      banReason: null
    });
  } catch (error) {
    console.error('Erro ao desbanir usuário:', error);
    throw error;
  }
}

/**
 * Verificar se usuário está banido
 */
export async function isUserBanned(userId: string): Promise<boolean> {
  try {
    const bansQuery = query(
      collection(db, 'user_bans'),
      where('userId', '==', userId),
      where('isActive', '==', true)
    );
    const bansSnapshot = await getDocs(bansQuery);

    if (bansSnapshot.empty) {
      return false;
    }

    // Verificar se ban temporário expirou
    const now = Timestamp.now();
    for (const banDoc of bansSnapshot.docs) {
      const banData = banDoc.data() as UserBan;
      if (banData.banType === 'temporary' && banData.expiresAt) {
        if (banData.expiresAt.toMillis() < now.toMillis()) {
          // Ban expirado, desativar
          await updateDoc(doc(db, 'user_bans', banDoc.id), {
            isActive: false,
            updatedAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'users', userId), {
            status: 'active',
            bannedAt: null,
            banReason: null
          });
          return false;
        }
      }
      return true;
    }

    return false;
  } catch (error) {
    console.error('Erro ao verificar ban:', error);
    return false;
  }
}

/**
 * Buscar histórico de bans de um usuário
 */
export async function getUserBanHistory(userId: string): Promise<UserBan[]> {
  try {
    const q = query(
      collection(db, 'user_bans'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as UserBan[];
  } catch (error) {
    console.error('Erro ao buscar histórico de bans:', error);
    throw error;
  }
}



