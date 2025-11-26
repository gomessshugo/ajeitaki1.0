/**
 * 🎁 SERVIÇO DE INDICAÇÃO - AJEITAKI
 * 
 * Sistema "Indique e Ganhe" para clientes e profissionais
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  increment,
  runTransaction
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { createNotification } from './notifications';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface Referral {
  id: string;
  referrerId: string; // ID do usuário que indicou
  referrerType: 'client' | 'professional';
  referredId: string; // ID do usuário indicado
  referredType: 'client' | 'professional';
  referralCode: string; // Código único usado na indicação
  status: 'pending' | 'completed' | 'rewarded';
  rewardAmount: number; // Valor da recompensa
  rewardType: 'wallet_credit' | 'discount';
  createdAt: Timestamp;
  completedAt?: Timestamp;
  rewardedAt?: Timestamp;
}

export interface ReferralCode {
  id: string;
  userId: string;
  userType: 'client' | 'professional';
  code: string; // Código único (ex: "JOÃO123")
  totalReferrals: number;
  completedReferrals: number;
  totalRewards: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Gerar código de indicação único
 */
function generateReferralCode(name: string): string {
  // Pegar primeiras letras do nome e adicionar números aleatórios
  const nameParts = name.toUpperCase().split(' ').filter(p => p.length > 0);
  let code = '';
  
  if (nameParts.length >= 2) {
    code = nameParts[0].substring(0, 3) + nameParts[1].substring(0, 2);
  } else if (nameParts.length === 1) {
    code = nameParts[0].substring(0, 5);
  } else {
    code = 'USER';
  }
  
  // Adicionar números aleatórios
  const randomNum = Math.floor(Math.random() * 1000);
  code += randomNum.toString().padStart(3, '0');
  
  return code;
}

/**
 * Criar ou obter código de indicação do usuário
 */
export async function getOrCreateReferralCode(
  userId: string,
  userType: 'client' | 'professional',
  userName: string
): Promise<ReferralCode> {
  try {
    const referralCodeRef = doc(db, 'referral_codes', userId);
    const referralCodeDoc = await getDoc(referralCodeRef);

    if (referralCodeDoc.exists()) {
      return {
        id: referralCodeDoc.id,
        ...referralCodeDoc.data()
      } as ReferralCode;
    }

    // Gerar código único
    let code = generateReferralCode(userName);
    let attempts = 0;
    
    // Verificar se o código já existe
    while (attempts < 10) {
      const existingCodeQuery = query(
        collection(db, 'referral_codes'),
        where('code', '==', code)
      );
      const existingCodeSnapshot = await getDocs(existingCodeQuery);
      
      if (existingCodeSnapshot.empty) {
        break; // Código único encontrado
      }
      
      // Gerar novo código
      code = generateReferralCode(userName);
      attempts++;
    }

    const newReferralCode: Omit<ReferralCode, 'id'> = {
      userId,
      userType,
      code,
      totalReferrals: 0,
      completedReferrals: 0,
      totalRewards: 0,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    await setDoc(referralCodeRef, newReferralCode);

    return {
      id: referralCodeRef.id,
      ...newReferralCode
    } as ReferralCode;
  } catch (error) {
    console.error('❌ Erro ao criar/obter código de indicação:', error);
    throw error;
  }
}

/**
 * Aplicar código de indicação durante o registro
 */
export async function applyReferralCode(
  referralCode: string,
  newUserId: string,
  newUserType: 'client' | 'professional'
): Promise<Referral | null> {
  try {
    // Buscar código de indicação
    const referralCodeQuery = query(
      collection(db, 'referral_codes'),
      where('code', '==', referralCode.toUpperCase())
    );
    const referralCodeSnapshot = await getDocs(referralCodeQuery);

    if (referralCodeSnapshot.empty) {
      throw new Error('Código de indicação inválido');
    }

    const referralCodeDoc = referralCodeSnapshot.docs[0];
    const referralCodeData = referralCodeDoc.data() as ReferralCode;

    // Verificar se não está se auto-indicando
    if (referralCodeData.userId === newUserId) {
      throw new Error('Você não pode usar seu próprio código de indicação');
    }

    // Verificar se já existe uma indicação para este usuário
    const existingReferralQuery = query(
      collection(db, 'referrals'),
      where('referredId', '==', newUserId)
    );
    const existingReferralSnapshot = await getDocs(existingReferralQuery);

    if (!existingReferralSnapshot.empty) {
      throw new Error('Você já usou um código de indicação');
    }

    // Criar indicação
    const referralRef = doc(collection(db, 'referrals'));
    
    // Definir valores de recompensa baseados no tipo
    let rewardAmount = 0;
    if (referralCodeData.userType === 'client' && newUserType === 'client') {
      rewardAmount = 10; // Cliente indica cliente: R$ 10
    } else if (referralCodeData.userType === 'professional' && newUserType === 'professional') {
      rewardAmount = 20; // Profissional indica profissional: R$ 20
    } else {
      rewardAmount = 15; // Indicação cruzada: R$ 15
    }

    const newReferral: Omit<Referral, 'id'> = {
      referrerId: referralCodeData.userId,
      referrerType: referralCodeData.userType,
      referredId: newUserId,
      referredType: newUserType,
      referralCode: referralCode.toUpperCase(),
      status: 'pending',
      rewardAmount,
      rewardType: 'wallet_credit',
      createdAt: serverTimestamp() as Timestamp
    };

    await setDoc(referralRef, newReferral);

    // Atualizar contador de indicações
    await updateDoc(doc(db, 'referral_codes', referralCodeData.userId), {
      totalReferrals: increment(1),
      updatedAt: serverTimestamp()
    });

    // Criar notificação para o indicador
    await createNotification({
      userId: referralCodeData.userId,
      userType: referralCodeData.userType,
      type: 'referral_received',
      title: 'Nova Indicação! 🎉',
      message: `Alguém usou seu código de indicação! Complete seu primeiro serviço para ganhar R$ ${rewardAmount.toFixed(2)}.`,
      priority: 'medium'
    });

    return {
      id: referralRef.id,
      ...newReferral
    } as Referral;
  } catch (error: any) {
    console.error('❌ Erro ao aplicar código de indicação:', error);
    throw error;
  }
}

/**
 * Completar indicação (quando o usuário indicado completa seu primeiro serviço)
 */
export async function completeReferral(referralId: string): Promise<void> {
  try {
    const referralRef = doc(db, 'referrals', referralId);
    const referralDoc = await getDoc(referralRef);

    if (!referralDoc.exists()) {
      throw new Error('Indicação não encontrada');
    }

    const referral = referralDoc.data() as Referral;

    if (referral.status !== 'pending') {
      return; // Já foi processada
    }

    await runTransaction(db, async (transaction) => {
      // Atualizar status da indicação
      transaction.update(referralRef, {
        status: 'completed',
        completedAt: serverTimestamp()
      });

      // Atualizar contador de indicações completadas
      const referralCodeRef = doc(db, 'referral_codes', referral.referrerId);
      transaction.update(referralCodeRef, {
        completedReferrals: increment(1),
        updatedAt: serverTimestamp()
      });
    });

    // Criar notificação
    await createNotification({
      userId: referral.referrerId,
      userType: referral.referrerType,
      type: 'referral_completed',
      title: 'Indicação Completa! 💰',
      message: `Sua indicação completou o primeiro serviço! Você ganhou R$ ${referral.rewardAmount.toFixed(2)} na carteira.`,
      priority: 'high'
    });
  } catch (error) {
    console.error('❌ Erro ao completar indicação:', error);
    throw error;
  }
}

/**
 * Recompensar indicação (quando o indicador recebe o crédito)
 */
export async function rewardReferral(referralId: string): Promise<void> {
  try {
    const referralRef = doc(db, 'referrals', referralId);
    const referralDoc = await getDoc(referralRef);

    if (!referralDoc.exists()) {
      throw new Error('Indicação não encontrada');
    }

    const referral = referralDoc.data() as Referral;

    if (referral.status !== 'completed') {
      throw new Error('Indicação ainda não foi completada');
    }

    if (referral.status === 'rewarded') {
      return; // Já foi recompensada
    }

    await runTransaction(db, async (transaction) => {
      // Atualizar status da indicação
      transaction.update(referralRef, {
        status: 'rewarded',
        rewardedAt: serverTimestamp()
      });

      // Creditar na carteira do indicador
      const walletRef = doc(db, 'wallets', referral.referrerId);
      const walletDoc = await transaction.get(walletRef);

      if (walletDoc.exists()) {
        transaction.update(walletRef, {
          balance: increment(referral.rewardAmount),
          updatedAt: serverTimestamp()
        });
      } else {
        transaction.set(walletRef, {
          userId: referral.referrerId,
          balance: referral.rewardAmount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Criar transação
      const transactionRef = doc(collection(db, 'transactions'));
      transaction.set(transactionRef, {
        userId: referral.referrerId,
        type: 'credit',
        amount: referral.rewardAmount,
        description: `Recompensa por indicação - ${referral.referralCode}`,
        category: 'referral_reward',
        createdAt: serverTimestamp()
      });

      // Atualizar total de recompensas
      const referralCodeRef = doc(db, 'referral_codes', referral.referrerId);
      transaction.update(referralCodeRef, {
        totalRewards: increment(referral.rewardAmount),
        updatedAt: serverTimestamp()
      });
    });

    // Criar notificação
    await createNotification({
      userId: referral.referrerId,
      userType: referral.referrerType,
      type: 'referral_rewarded',
      title: 'Recompensa Creditada! 🎁',
      message: `R$ ${referral.rewardAmount.toFixed(2)} foram creditados na sua carteira por indicação.`,
      priority: 'high'
    });
  } catch (error) {
    console.error('❌ Erro ao recompensar indicação:', error);
    throw error;
  }
}

/**
 * Buscar indicações do usuário
 */
export async function getUserReferrals(
  userId: string
): Promise<Referral[]> {
  try {
    const referralsQuery = query(
      collection(db, 'referrals'),
      where('referrerId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(referralsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Referral[];
  } catch (error) {
    console.error('❌ Erro ao buscar indicações:', error);
    throw error;
  }
}

/**
 * Ouvir indicações do usuário em tempo real
 */
export function listenToUserReferrals(
  userId: string,
  callback: (referrals: Referral[]) => void
): () => void {
  const referralsQuery = query(
    collection(db, 'referrals'),
    where('referrerId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(referralsQuery, (snapshot) => {
    const referrals = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Referral[];
    
    callback(referrals);
  }, (error) => {
    console.error('❌ Erro ao ouvir indicações:', error);
    callback([]);
  });
}

/**
 * Buscar estatísticas de indicação do usuário
 */
export async function getReferralStats(userId: string): Promise<{
  totalReferrals: number;
  completedReferrals: number;
  pendingRewards: number;
  totalRewards: number;
  referralCode: string;
}> {
  try {
    const referralCodeDoc = await getDoc(doc(db, 'referral_codes', userId));
    
    if (!referralCodeDoc.exists()) {
      return {
        totalReferrals: 0,
        completedReferrals: 0,
        pendingRewards: 0,
        totalRewards: 0,
        referralCode: ''
      };
    }

    const referralCodeData = referralCodeDoc.data() as ReferralCode;

    // Buscar indicações completadas mas não recompensadas
    const pendingReferralsQuery = query(
      collection(db, 'referrals'),
      where('referrerId', '==', userId),
      where('status', '==', 'completed')
    );
    const pendingReferralsSnapshot = await getDocs(pendingReferralsQuery);
    
    const pendingRewards = pendingReferralsSnapshot.docs.reduce((sum, doc) => {
      const referral = doc.data() as Referral;
      return sum + referral.rewardAmount;
    }, 0);

    return {
      totalReferrals: referralCodeData.totalReferrals,
      completedReferrals: referralCodeData.completedReferrals,
      pendingRewards,
      totalRewards: referralCodeData.totalRewards,
      referralCode: referralCodeData.code
    };
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas de indicação:', error);
    throw error;
  }
}



