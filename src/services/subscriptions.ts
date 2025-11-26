/**
 * 💎 SERVIÇO DE ASSINATURAS - AJEITAKI
 * 
 * Gerencia planos de assinatura premium para clientes e profissionais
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
  Unsubscribe
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type SubscriptionPlan = 'basic' | 'premium' | 'pro';
export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'trial' | 'pending';
export type BillingCycle = 'monthly' | 'annual';

export interface Subscription {
  id: string;
  userId: string;
  userType: 'client' | 'professional';
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: Timestamp;
  endDate: Timestamp;
  nextBillingDate?: Timestamp;
  mercadoPagoSubscriptionId?: string;
  paymentMethod?: 'credit_card' | 'pix';
  price: number;
  billingCycle: BillingCycle;
  cancelledAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ===========================
// 💰 PREÇOS DOS PLANOS
// ===========================

export const PLAN_PRICES = {
  premium: {
    monthly: 9.90,
    annual: 99.00 // Economia de R$ 19,80 por ano (R$ 9,90 × 12 = R$ 118,80)
  },
  pro: {
    monthly: 19.90,
    annual: 199.00 // Economia de R$ 39,80 por ano (R$ 19,90 × 12 = R$ 238,80)
  }
};

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar nova assinatura
 */
export async function createSubscription(data: {
  userId: string;
  userType: 'client' | 'professional';
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  mercadoPagoSubscriptionId?: string;
  paymentMethod?: 'credit_card' | 'pix';
}): Promise<string> {
  try {
    const price = data.plan === 'premium' 
      ? PLAN_PRICES.premium[data.billingCycle]
      : PLAN_PRICES.pro[data.billingCycle];

    const now = new Date();
    const endDate = new Date(now);
    
    if (data.billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    const nextBillingDate = new Date(endDate);

    const subscriptionRef = await addDoc(collection(db, 'subscriptions'), {
      userId: data.userId,
      userType: data.userType,
      plan: data.plan,
      status: 'active' as SubscriptionStatus,
      startDate: serverTimestamp(),
      endDate: Timestamp.fromDate(endDate),
      nextBillingDate: Timestamp.fromDate(nextBillingDate),
      mercadoPagoSubscriptionId: data.mercadoPagoSubscriptionId || null,
      paymentMethod: data.paymentMethod || null,
      price,
      billingCycle: data.billingCycle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Atualizar campo no documento do usuário
    const userCollection = data.userType === 'client' ? 'users' : 'professionals';
    const userRef = doc(db, userCollection, data.userId);
    await updateDoc(userRef, {
      subscriptionPlan: data.plan,
      subscriptionStatus: 'active',
      updatedAt: serverTimestamp()
    });

    console.log('✅ Assinatura criada:', subscriptionRef.id);
    return subscriptionRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar assinatura:', error);
    throw error;
  }
}

/**
 * Buscar assinatura ativa de um usuário
 */
export async function getActiveSubscription(
  userId: string
): Promise<Subscription | null> {
  try {
    // Query simplificada - apenas where, sem orderBy para evitar índice composto
    const q = query(
      collection(db, 'subscriptions'),
      where('userId', '==', userId),
      where('status', '==', 'active')
    );

    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      return null;
    }

    // Ordenar no cliente por createdAt e endDate (mais recente primeiro)
    const subscriptions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Subscription[];
    
    subscriptions.sort((a, b) => {
      const aCreated = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bCreated = b.createdAt?.toMillis?.() || b.createdAt || 0;
      if (bCreated !== aCreated) {
        return bCreated - aCreated; // Mais recente primeiro
      }
      const aEnd = a.endDate?.toMillis?.() || a.endDate || 0;
      const bEnd = b.endDate?.toMillis?.() || b.endDate || 0;
      return bEnd - aEnd; // Mais recente primeiro
    });

    return subscriptions[0];
  } catch (error) {
    console.error('❌ Erro ao buscar assinatura:', error);
    return null;
  }
}

/**
 * Verificar se usuário tem plano premium ou pro
 */
export async function hasPremiumPlan(userId: string): Promise<boolean> {
  try {
    const subscription = await getActiveSubscription(userId);
    return subscription !== null && (subscription.plan === 'premium' || subscription.plan === 'pro');
  } catch (error) {
    console.error('❌ Erro ao verificar plano premium:', error);
    return false;
  }
}

/**
 * Verificar se usuário tem plano pro
 */
export async function hasProPlan(userId: string): Promise<boolean> {
  try {
    const subscription = await getActiveSubscription(userId);
    return subscription !== null && subscription.plan === 'pro';
  } catch (error) {
    console.error('❌ Erro ao verificar plano pro:', error);
    return false;
  }
}

/**
 * Cancelar assinatura
 */
export async function cancelSubscription(
  subscriptionId: string
): Promise<void> {
  try {
    const subscriptionRef = doc(db, 'subscriptions', subscriptionId);
    const subscriptionDoc = await getDoc(subscriptionRef);
    
    if (!subscriptionDoc.exists()) {
      throw new Error('Assinatura não encontrada');
    }

    const subscription = subscriptionDoc.data() as Subscription;

    await updateDoc(subscriptionRef, {
      status: 'cancelled' as SubscriptionStatus,
      cancelledAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Atualizar documento do usuário
    const userCollection = subscription.userType === 'client' ? 'users' : 'professionals';
    const userRef = doc(db, userCollection, subscription.userId);
    await updateDoc(userRef, {
      subscriptionPlan: 'basic',
      subscriptionStatus: 'cancelled',
      updatedAt: serverTimestamp()
    });

    console.log('✅ Assinatura cancelada:', subscriptionId);
  } catch (error) {
    console.error('❌ Erro ao cancelar assinatura:', error);
    throw error;
  }
}

/**
 * Renovar assinatura (chamado pelo webhook do MercadoPago)
 */
export async function renewSubscription(
  subscriptionId: string
): Promise<void> {
  try {
    const subscriptionRef = doc(db, 'subscriptions', subscriptionId);
    const subscriptionDoc = await getDoc(subscriptionRef);
    
    if (!subscriptionDoc.exists()) {
      throw new Error('Assinatura não encontrada');
    }

    const subscription = subscriptionDoc.data() as Subscription;
    const currentEndDate = subscription.endDate.toDate();
    
    let newEndDate: Date;
    if (subscription.billingCycle === 'monthly') {
      newEndDate = new Date(currentEndDate);
      newEndDate.setMonth(newEndDate.getMonth() + 1);
    } else {
      newEndDate = new Date(currentEndDate);
      newEndDate.setFullYear(newEndDate.getFullYear() + 1);
    }

    await updateDoc(subscriptionRef, {
      status: 'active' as SubscriptionStatus,
      endDate: Timestamp.fromDate(newEndDate),
      nextBillingDate: Timestamp.fromDate(newEndDate),
      updatedAt: serverTimestamp()
    });

    // Atualizar documento do usuário
    const userCollection = subscription.userType === 'client' ? 'users' : 'professionals';
    const userRef = doc(db, userCollection, subscription.userId);
    await updateDoc(userRef, {
      subscriptionStatus: 'active',
      updatedAt: serverTimestamp()
    });

    console.log('✅ Assinatura renovada:', subscriptionId);
  } catch (error) {
    console.error('❌ Erro ao renovar assinatura:', error);
    throw error;
  }
}

/**
 * Verificar e atualizar assinaturas expiradas
 */
export async function checkExpiredSubscriptions(): Promise<void> {
  try {
    const now = Timestamp.now();
    const q = query(
      collection(db, 'subscriptions'),
      where('status', '==', 'active'),
      where('endDate', '<', now)
    );

    const snapshot = await getDocs(q);
    
    const updates = snapshot.docs.map(async (doc) => {
      const subscription = doc.data() as Subscription;
      
      await updateDoc(doc.ref, {
        status: 'expired' as SubscriptionStatus,
        updatedAt: serverTimestamp()
      });

      // Atualizar documento do usuário
      const userCollection = subscription.userType === 'client' ? 'users' : 'professionals';
      const userRef = doc(db, userCollection, subscription.userId);
      await updateDoc(userRef, {
        subscriptionPlan: 'basic',
        subscriptionStatus: 'expired',
        updatedAt: serverTimestamp()
      });
    });

    await Promise.all(updates);
    console.log(`✅ ${updates.length} assinaturas expiradas atualizadas`);
  } catch (error) {
    console.error('❌ Erro ao verificar assinaturas expiradas:', error);
  }
}

/**
 * Ouvir assinatura de um usuário em tempo real
 */
export function listenToUserSubscription(
  userId: string,
  callback: (subscription: Subscription | null) => void
): Unsubscribe {
  // Query simplificada - apenas where, sem orderBy para evitar índice composto
  const q = query(
    collection(db, 'subscriptions'),
    where('userId', '==', userId),
    where('status', '==', 'active')
  );

  return onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      callback(null);
      return;
    }

    // Ordenar no cliente por createdAt (mais recente primeiro)
    const subscriptions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Subscription[];
    
    subscriptions.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
      const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
      return bTime - aTime; // Descendente
    });

    callback(subscriptions[0] || null);
  }, (error) => {
    // Silenciar erros de índice - não bloquear a UI
    console.warn('⚠️ Erro no listener de assinatura (índice pode estar sendo criado):', error.message);
  });
}

/**
 * Buscar todas as assinaturas (admin)
 */
export async function getAllSubscriptions(): Promise<Subscription[]> {
  try {
    const q = query(
      collection(db, 'subscriptions'),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Subscription[];
  } catch (error) {
    console.error('❌ Erro ao buscar assinaturas:', error);
    throw error;
  }
}

/**
 * Contar pedidos do mês (para verificar limite do plano básico)
 */
export async function countMonthlyServiceRequests(userId: string): Promise<number> {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const { collection, query, where, getDocs, Timestamp } = await import('firebase/firestore');
    const q = query(
      collection(db, 'service_requests'),
      where('clientId', '==', userId),
      where('createdAt', '>=', Timestamp.fromDate(startOfMonth))
    );

    const snapshot = await getDocs(q);
    return snapshot.size;
  } catch (error) {
    console.error('❌ Erro ao contar pedidos:', error);
    return 0;
  }
}

/**
 * Contar propostas do mês (para verificar limite do plano básico)
 */
export async function countMonthlyProposals(professionalId: string): Promise<number> {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const { collection, query, where, getDocs, Timestamp } = await import('firebase/firestore');
    const q = query(
      collection(db, 'proposals'),
      where('professionalId', '==', professionalId),
      where('createdAt', '>=', Timestamp.fromDate(startOfMonth))
    );

    const snapshot = await getDocs(q);
    return snapshot.size;
  } catch (error) {
    console.error('❌ Erro ao contar propostas:', error);
    return 0;
  }
}

