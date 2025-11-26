/**
 * ❤️ SERVIÇO DE FAVORITOS - AJEITAKI
 * 
 * Sistema de favoritos para clientes favoritarem profissionais
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { createNotification } from './notifications';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface Favorite {
  id: string;
  clientId: string;
  professionalId: string;
  professionalName?: string;
  professionalPhoto?: string;
  professionalRating?: number;
  createdAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Adicionar profissional aos favoritos
 */
export async function addFavorite(
  clientId: string,
  professionalId: string
): Promise<string> {
  try {
    // Verificar se já está favoritado
    const existingQuery = query(
      collection(db, 'favorites'),
      where('clientId', '==', clientId),
      where('professionalId', '==', professionalId)
    );
    const existingSnapshot = await getDocs(existingQuery);

    if (!existingSnapshot.empty) {
      throw new Error('Profissional já está nos favoritos');
    }

    // Buscar dados do profissional
    const professionalDoc = await getDoc(doc(db, 'users', professionalId));
    const professionalData = professionalDoc.data();

    // Criar favorito
    const favoriteRef = doc(collection(db, 'favorites'));
    
    const favorite: Omit<Favorite, 'id'> = {
      clientId,
      professionalId,
      professionalName: professionalData?.name || professionalData?.displayName || 'Profissional',
      professionalPhoto: professionalData?.avatar || professionalData?.photoURL || null,
      professionalRating: professionalData?.rating || 0,
      createdAt: serverTimestamp() as Timestamp
    };

    await setDoc(favoriteRef, favorite);

    // Notificar o profissional (opcional)
    try {
      await createNotification({
        userId: professionalId,
        userType: 'professional',
        type: 'system_update',
        title: 'Novo Favorito! ❤️',
        message: `${professionalData?.name || 'Alguém'} adicionou você aos favoritos`,
        priority: 'low'
      });
    } catch (notifError) {
      console.warn('Erro ao criar notificação de favorito:', notifError);
    }

    return favoriteRef.id;
  } catch (error) {
    console.error('❌ Erro ao adicionar favorito:', error);
    throw error;
  }
}

/**
 * Remover profissional dos favoritos
 */
export async function removeFavorite(
  clientId: string,
  professionalId: string
): Promise<void> {
  try {
    const favoriteQuery = query(
      collection(db, 'favorites'),
      where('clientId', '==', clientId),
      where('professionalId', '==', professionalId)
    );
    const favoriteSnapshot = await getDocs(favoriteQuery);

    if (favoriteSnapshot.empty) {
      throw new Error('Favorito não encontrado');
    }

    const favoriteDoc = favoriteSnapshot.docs[0];
    await deleteDoc(doc(db, 'favorites', favoriteDoc.id));
  } catch (error) {
    console.error('❌ Erro ao remover favorito:', error);
    throw error;
  }
}

/**
 * Verificar se profissional está favoritado
 */
export async function isFavorite(
  clientId: string,
  professionalId: string
): Promise<boolean> {
  try {
    const favoriteQuery = query(
      collection(db, 'favorites'),
      where('clientId', '==', clientId),
      where('professionalId', '==', professionalId)
    );
    const favoriteSnapshot = await getDocs(favoriteQuery);
    
    return !favoriteSnapshot.empty;
  } catch (error) {
    console.error('❌ Erro ao verificar favorito:', error);
    return false;
  }
}

/**
 * Buscar favoritos de um cliente
 */
export async function getClientFavorites(clientId: string): Promise<Favorite[]> {
  try {
    const favoritesQuery = query(
      collection(db, 'favorites'),
      where('clientId', '==', clientId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(favoritesQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Favorite[];
  } catch (error) {
    console.error('❌ Erro ao buscar favoritos:', error);
    return [];
  }
}

/**
 * Listener em tempo real dos favoritos
 */
export function listenToClientFavorites(
  clientId: string,
  callback: (favorites: Favorite[]) => void
): () => void {
  const q = query(
    collection(db, 'favorites'),
    where('clientId', '==', clientId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const favorites = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Favorite[];
    
    callback(favorites);
  }, (error) => {
    console.error('❌ Erro ao ouvir favoritos:', error);
    callback([]);
  });
}

/**
 * Buscar contagem de favoritos de um profissional
 */
export async function getProfessionalFavoriteCount(professionalId: string): Promise<number> {
  try {
    const favoritesQuery = query(
      collection(db, 'favorites'),
      where('professionalId', '==', professionalId)
    );

    const snapshot = await getDocs(favoritesQuery);
    return snapshot.size;
  } catch (error) {
    console.error('❌ Erro ao buscar contagem de favoritos:', error);
    return 0;
  }
}

/**
 * Buscar profissionais favoritados com dados completos
 */
export async function getClientFavoritesWithDetails(clientId: string): Promise<any[]> {
  try {
    const favorites = await getClientFavorites(clientId);
    
    // Buscar dados completos dos profissionais
    const favoritesWithDetails = await Promise.all(
      favorites.map(async (favorite) => {
        try {
          const professionalDoc = await getDoc(doc(db, 'users', favorite.professionalId));
          const professionalData = professionalDoc.data();
          
          return {
            ...favorite,
            professional: {
              id: favorite.professionalId,
              name: professionalData?.name || professionalData?.displayName || 'Profissional',
              email: professionalData?.email || '',
              phone: professionalData?.phone || '',
              profession: professionalData?.profession || '',
              rating: professionalData?.rating || 0,
              reviewsCount: professionalData?.reviewCount || 0,
              completedJobs: professionalData?.completedJobs || 0,
              verified: professionalData?.verified || false,
              avatar: professionalData?.avatar || professionalData?.photoURL || null,
              specialties: professionalData?.specialties || [],
              available: professionalData?.available || false
            }
          };
        } catch (error) {
          console.warn('Erro ao buscar dados do profissional:', error);
          return favorite;
        }
      })
    );
    
    return favoritesWithDetails;
  } catch (error) {
    console.error('❌ Erro ao buscar favoritos com detalhes:', error);
    return [];
  }
}

/**
 * Listener em tempo real dos favoritos com detalhes
 */
export function listenToClientFavoritesWithDetails(
  clientId: string,
  callback: (favorites: any[]) => void
): () => void {
  const unsubscribe = listenToClientFavorites(clientId, async (favorites) => {
    try {
      const favoritesWithDetails = await getClientFavoritesWithDetails(clientId);
      callback(favoritesWithDetails);
    } catch (error) {
      console.error('Erro ao buscar detalhes dos favoritos:', error);
      callback([]);
    }
  });
  
  return unsubscribe;
}

