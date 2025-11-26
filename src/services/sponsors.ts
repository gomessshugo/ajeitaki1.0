/**
 * 🎯 SERVIÇO DE PATROCÍNIOS - AJEITAKI
 * 
 * Gerencia banners de patrocínio que aparecem nos perfis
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
  Unsubscribe
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type SponsorTarget = 'client' | 'professional' | 'both';
export type SponsorStatus = 'active' | 'inactive' | 'scheduled';

export interface Sponsor {
  id: string;
  name: string;
  description?: string;
  imageUrl: string;
  linkUrl?: string;
  target: SponsorTarget;
  status: SponsorStatus;
  priority: number; // 1-10, maior = aparece primeiro
  startDate?: Timestamp;
  endDate?: Timestamp;
  clickCount: number;
  viewCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar novo patrocinador
 */
export async function createSponsor(data: {
  name: string;
  description?: string;
  imageUrl: string;
  linkUrl?: string;
  target: SponsorTarget;
  status?: SponsorStatus;
  priority?: number;
  startDate?: Date;
  endDate?: Date;
}): Promise<string> {
  try {
    const sponsorRef = await addDoc(collection(db, 'sponsors'), {
      name: data.name,
      description: data.description || '',
      imageUrl: data.imageUrl,
      linkUrl: data.linkUrl || '',
      target: data.target,
      status: data.status || 'active',
      priority: data.priority || 5,
      startDate: data.startDate ? Timestamp.fromDate(data.startDate) : null,
      endDate: data.endDate ? Timestamp.fromDate(data.endDate) : null,
      clickCount: 0,
      viewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    console.log('✅ Patrocinador criado:', sponsorRef.id);
    return sponsorRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar patrocinador:', error);
    throw error;
  }
}

/**
 * Atualizar patrocinador
 */
export async function updateSponsor(
  sponsorId: string,
  data: Partial<Omit<Sponsor, 'id' | 'createdAt' | 'clickCount' | 'viewCount'>>
): Promise<void> {
  try {
    const sponsorRef = doc(db, 'sponsors', sponsorId);
    await updateDoc(sponsorRef, {
      ...data,
      updatedAt: serverTimestamp()
    });

    console.log('✅ Patrocinador atualizado:', sponsorId);
  } catch (error) {
    console.error('❌ Erro ao atualizar patrocinador:', error);
    throw error;
  }
}

/**
 * Deletar patrocinador
 */
export async function deleteSponsor(sponsorId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'sponsors', sponsorId));
    console.log('✅ Patrocinador deletado:', sponsorId);
  } catch (error) {
    console.error('❌ Erro ao deletar patrocinador:', error);
    throw error;
  }
}

/**
 * Buscar patrocinadores ativos para um tipo de usuário
 */
export async function getActiveSponsors(
  userType?: 'client' | 'professional'
): Promise<Sponsor[]> {
  try {
    const now = Timestamp.now();
    
    // Se userType não for especificado, buscar todos os ativos (para landing page)
    let q;
    if (userType) {
      // Firestore não suporta 'in' com array dinâmico, então fazemos duas queries
      const q1 = query(
        collection(db, 'sponsors'),
        where('status', '==', 'active'),
        where('target', '==', userType),
        orderBy('priority', 'desc')
      );
      const q2 = query(
        collection(db, 'sponsors'),
        where('status', '==', 'active'),
        where('target', '==', 'both'),
        orderBy('priority', 'desc')
      );
      
      const [snapshot1, snapshot2] = await Promise.all([
        getDocs(q1),
        getDocs(q2)
      ]);
      
      const sponsors = [
        ...snapshot1.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        ...snapshot2.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      ] as Sponsor[];
      
      // Ordenar por prioridade e data
      const sorted = sponsors.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const aDate = a.createdAt?.toMillis() || 0;
        const bDate = b.createdAt?.toMillis() || 0;
        return bDate - aDate;
      });
      
      // Filtrar por data
      return sorted.filter(sponsor => {
        if (sponsor.startDate && sponsor.startDate.toMillis() > now.toMillis()) {
          return false;
        }
        if (sponsor.endDate && sponsor.endDate.toMillis() < now.toMillis()) {
          return false;
        }
        return true;
      });
    } else {
      // Buscar todos os ativos (para landing page)
      q = query(
        collection(db, 'sponsors'),
        where('status', '==', 'active'),
        orderBy('priority', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const sponsors = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Sponsor[];
      
      // Filtrar por data
      return sponsors.filter(sponsor => {
        if (sponsor.startDate && sponsor.startDate.toMillis() > now.toMillis()) {
          return false;
        }
        if (sponsor.endDate && sponsor.endDate.toMillis() < now.toMillis()) {
          return false;
        }
        return true;
      });
    }
  } catch (error) {
    console.error('❌ Erro ao buscar patrocinadores:', error);
    throw error;
  }
}

/**
 * Incrementar contador de visualizações
 */
export async function incrementSponsorView(sponsorId: string): Promise<void> {
  try {
    const sponsorRef = doc(db, 'sponsors', sponsorId);
    const sponsorDoc = await getDoc(sponsorRef);
    
    if (sponsorDoc.exists()) {
      const currentViews = sponsorDoc.data().viewCount || 0;
      await updateDoc(sponsorRef, {
        viewCount: currentViews + 1,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.warn('⚠️ Erro ao incrementar visualizações:', error);
  }
}

/**
 * Incrementar contador de cliques
 */
export async function incrementSponsorClick(sponsorId: string): Promise<void> {
  try {
    const sponsorRef = doc(db, 'sponsors', sponsorId);
    const sponsorDoc = await getDoc(sponsorRef);
    
    if (sponsorDoc.exists()) {
      const currentClicks = sponsorDoc.data().clickCount || 0;
      await updateDoc(sponsorRef, {
        clickCount: currentClicks + 1,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.warn('⚠️ Erro ao incrementar cliques:', error);
  }
}

/**
 * Buscar todos os patrocinadores (admin)
 */
export async function getAllSponsors(): Promise<Sponsor[]> {
  try {
    const q = query(
      collection(db, 'sponsors'),
      orderBy('priority', 'desc'),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Sponsor[];
  } catch (error) {
    console.error('❌ Erro ao buscar todos os patrocinadores:', error);
    throw error;
  }
}

/**
 * Ouvir patrocinadores ativos em tempo real
 */
export function listenToActiveSponsors(
  userType: 'client' | 'professional',
  callback: (sponsors: Sponsor[]) => void
): Unsubscribe {
  const now = Timestamp.now();
  
  // Firestore não suporta 'in' com array, então ouvimos ambas as queries
  const q1 = query(
    collection(db, 'sponsors'),
    where('status', '==', 'active'),
    where('target', '==', userType),
    orderBy('priority', 'desc')
  );
  
  const q2 = query(
    collection(db, 'sponsors'),
    where('status', '==', 'active'),
    where('target', '==', 'both'),
    orderBy('priority', 'desc')
  );

  let sponsors1: Sponsor[] = [];
  let sponsors2: Sponsor[] = [];

  const updateCallback = () => {
    const allSponsors = [...sponsors1, ...sponsors2];
    const sorted = allSponsors.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      const aDate = a.createdAt?.toMillis() || 0;
      const bDate = b.createdAt?.toMillis() || 0;
      return bDate - aDate;
    });
    
    const filtered = sorted.filter(sponsor => {
      if (sponsor.startDate && sponsor.startDate.toMillis() > now.toMillis()) {
        return false;
      }
      if (sponsor.endDate && sponsor.endDate.toMillis() < now.toMillis()) {
        return false;
      }
      return true;
    });
    
    callback(filtered);
  };

  const unsubscribe1 = onSnapshot(q1, (snapshot) => {
    sponsors1 = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Sponsor[];
    updateCallback();
  });

  const unsubscribe2 = onSnapshot(q2, (snapshot) => {
    sponsors2 = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Sponsor[];
    updateCallback();
  });

  return () => {
    unsubscribe1();
    unsubscribe2();
  };
}

