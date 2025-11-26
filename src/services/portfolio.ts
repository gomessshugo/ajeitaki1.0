/**
 * 🎨 SERVIÇO DE PORTFÓLIO - AJEITAKI
 * 
 * Sistema de portfólio de trabalhos para profissionais
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface PortfolioItem {
  id: string;
  professionalId: string;
  title: string;
  description?: string;
  category: string;
  images: string[]; // URLs das imagens
  completedAt?: Timestamp;
  clientName?: string; // Opcional, pode ser privado
  location?: string;
  tags?: string[];
  featured: boolean; // Destaque no perfil
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar item de portfólio
 */
export async function createPortfolioItem(
  professionalId: string,
  data: Omit<PortfolioItem, 'id' | 'professionalId' | 'createdAt' | 'updatedAt' | 'images'>,
  imageFiles: File[]
): Promise<string> {
  try {
    // Upload das imagens
    const imageUrls: string[] = [];
    
    for (const file of imageFiles) {
      const imageRef = ref(storage, `portfolio/${professionalId}/${Date.now()}_${file.name}`);
      await uploadBytes(imageRef, file);
      const url = await getDownloadURL(imageRef);
      imageUrls.push(url);
    }

    // Criar documento no Firestore
    const portfolioRef = doc(collection(db, 'portfolio'));
    
    const portfolioItem: Omit<PortfolioItem, 'id'> = {
      professionalId,
      ...data,
      images: imageUrls,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    await setDoc(portfolioRef, portfolioItem);

    return portfolioRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar item de portfólio:', error);
    throw error;
  }
}

/**
 * Atualizar item de portfólio
 */
export async function updatePortfolioItem(
  itemId: string,
  updates: Partial<Omit<PortfolioItem, 'id' | 'professionalId' | 'createdAt'>>,
  newImages?: File[],
  imagesToDelete?: string[]
): Promise<void> {
  try {
    const itemRef = doc(db, 'portfolio', itemId);
    const itemDoc = await getDoc(itemRef);

    if (!itemDoc.exists()) {
      throw new Error('Item de portfólio não encontrado');
    }

    const currentData = itemDoc.data() as PortfolioItem;
    let imageUrls = [...currentData.images];

    // Deletar imagens antigas se necessário
    if (imagesToDelete && imagesToDelete.length > 0) {
      for (const imageUrl of imagesToDelete) {
        try {
          // Extrair path do storage da URL
          const imageRef = ref(storage, imageUrl);
          await deleteObject(imageRef);
        } catch (deleteError) {
          console.warn('⚠️ Erro ao deletar imagem:', deleteError);
        }
      }
      imageUrls = imageUrls.filter(url => !imagesToDelete.includes(url));
    }

    // Upload de novas imagens
    if (newImages && newImages.length > 0) {
      const professionalId = currentData.professionalId;
      for (const file of newImages) {
        const imageRef = ref(storage, `portfolio/${professionalId}/${Date.now()}_${file.name}`);
        await uploadBytes(imageRef, file);
        const url = await getDownloadURL(imageRef);
        imageUrls.push(url);
      }
    }

    // Atualizar documento
    await updateDoc(itemRef, {
      ...updates,
      images: imageUrls,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar item de portfólio:', error);
    throw error;
  }
}

/**
 * Deletar item de portfólio
 */
export async function deletePortfolioItem(itemId: string): Promise<void> {
  try {
    const itemRef = doc(db, 'portfolio', itemId);
    const itemDoc = await getDoc(itemRef);

    if (!itemDoc.exists()) {
      throw new Error('Item de portfólio não encontrado');
    }

    const itemData = itemDoc.data() as PortfolioItem;

    // Deletar imagens do storage
    for (const imageUrl of itemData.images) {
      try {
        const imageRef = ref(storage, imageUrl);
        await deleteObject(imageRef);
      } catch (deleteError) {
        console.warn('⚠️ Erro ao deletar imagem:', deleteError);
      }
    }

    // Deletar documento
    await deleteDoc(itemRef);
  } catch (error) {
    console.error('❌ Erro ao deletar item de portfólio:', error);
    throw error;
  }
}

/**
 * Buscar portfólio de um profissional
 */
export async function getProfessionalPortfolio(
  professionalId: string,
  category?: string
): Promise<PortfolioItem[]> {
  try {
    let q = query(
      collection(db, 'portfolio'),
      where('professionalId', '==', professionalId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    
    let items = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as PortfolioItem[];

    // Filtrar por categoria se fornecida
    if (category && category !== 'all') {
      items = items.filter(item => item.category === category);
    }

    return items;
  } catch (error) {
    console.error('❌ Erro ao buscar portfólio:', error);
    return [];
  }
}

/**
 * Buscar item específico do portfólio
 */
export async function getPortfolioItem(itemId: string): Promise<PortfolioItem | null> {
  try {
    const itemDoc = await getDoc(doc(db, 'portfolio', itemId));
    
    if (!itemDoc.exists()) {
      return null;
    }

    return {
      id: itemDoc.id,
      ...itemDoc.data()
    } as PortfolioItem;
  } catch (error) {
    console.error('❌ Erro ao buscar item de portfólio:', error);
    return null;
  }
}

/**
 * Listener em tempo real do portfólio
 */
export function listenToProfessionalPortfolio(
  professionalId: string,
  callback: (items: PortfolioItem[]) => void
): () => void {
  const q = query(
    collection(db, 'portfolio'),
    where('professionalId', '==', professionalId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as PortfolioItem[];
    
    callback(items);
  }, (error) => {
    console.error('❌ Erro ao ouvir portfólio:', error);
    callback([]);
  });
}

/**
 * Buscar itens em destaque do portfólio
 */
export async function getFeaturedPortfolio(professionalId: string): Promise<PortfolioItem[]> {
  try {
    const q = query(
      collection(db, 'portfolio'),
      where('professionalId', '==', professionalId),
      where('featured', '==', true),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as PortfolioItem[];
  } catch (error) {
    console.error('❌ Erro ao buscar portfólio em destaque:', error);
    return [];
  }
}

/**
 * Alternar destaque de um item
 */
export async function togglePortfolioFeatured(itemId: string, featured: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'portfolio', itemId), {
      featured,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao alternar destaque:', error);
    throw error;
  }
}



