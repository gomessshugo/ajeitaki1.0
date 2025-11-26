/**
 * 🎟️ SERVIÇO DE CUPONS - AJEITAKI
 * 
 * Sistema de cupons de desconto para clientes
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

export interface Coupon {
  id: string;
  code: string; // Código do cupom (ex: "PRIMEIROSERVICO")
  description: string;
  discountType: 'percentage' | 'fixed'; // Porcentagem ou valor fixo
  discountValue: number; // Valor do desconto (ex: 10 para 10% ou R$ 10)
  minPurchaseAmount?: number; // Valor mínimo de compra
  maxDiscountAmount?: number; // Desconto máximo (para cupons percentuais)
  validFrom: Timestamp;
  validUntil: Timestamp;
  usageLimit?: number; // Limite total de usos
  usageCount: number; // Quantidade de vezes usado
  userLimit?: number; // Limite de usos por usuário
  applicableTo: 'all' | 'clients' | 'professionals' | 'new_users' | 'premium';
  status: 'active' | 'inactive' | 'expired';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy?: string; // ID do admin que criou
}

export interface CouponUsage {
  id: string;
  couponId: string;
  couponCode: string;
  userId: string;
  userType: 'client' | 'professional';
  serviceRequestId?: string;
  paymentId?: string;
  discountAmount: number;
  originalAmount: number;
  finalAmount: number;
  usedAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar cupom (Admin)
 */
export async function createCoupon(couponData: Omit<Coupon, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    // Verificar se o código já existe
    const existingCouponQuery = query(
      collection(db, 'coupons'),
      where('code', '==', couponData.code.toUpperCase())
    );
    const existingCouponSnapshot = await getDocs(existingCouponQuery);

    if (!existingCouponSnapshot.empty) {
      throw new Error('Código de cupom já existe');
    }

    const couponRef = doc(collection(db, 'coupons'));
    
    const newCoupon: Omit<Coupon, 'id'> = {
      ...couponData,
      code: couponData.code.toUpperCase(),
      usageCount: 0,
      status: couponData.status || 'active',
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    await setDoc(couponRef, newCoupon);

    return couponRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar cupom:', error);
    throw error;
  }
}

/**
 * Validar e aplicar cupom
 */
export async function validateCoupon(
  code: string,
  userId: string,
  userType: 'client' | 'professional',
  purchaseAmount: number
): Promise<{ valid: boolean; coupon?: Coupon; discountAmount?: number; error?: string }> {
  try {
    const couponQuery = query(
      collection(db, 'coupons'),
      where('code', '==', code.toUpperCase()),
      where('status', '==', 'active')
    );
    const couponSnapshot = await getDocs(couponQuery);

    if (couponSnapshot.empty) {
      return { valid: false, error: 'Cupom não encontrado ou inválido' };
    }

    const couponDoc = couponSnapshot.docs[0];
    const coupon = { id: couponDoc.id, ...couponDoc.data() } as Coupon;

    // Verificar validade
    const now = new Date();
    const validFrom = coupon.validFrom?.toDate ? coupon.validFrom.toDate() : new Date(coupon.validFrom);
    const validUntil = coupon.validUntil?.toDate ? coupon.validUntil.toDate() : new Date(coupon.validUntil);

    if (now < validFrom) {
      return { valid: false, error: 'Cupom ainda não está válido' };
    }

    if (now > validUntil) {
      // Atualizar status para expirado
      await updateDoc(doc(db, 'coupons', coupon.id), {
        status: 'expired',
        updatedAt: serverTimestamp()
      });
      return { valid: false, error: 'Cupom expirado' };
    }

    // Verificar limite de usos
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      return { valid: false, error: 'Cupom esgotado' };
    }

    // Verificar limite por usuário
    if (coupon.userLimit) {
      const userUsagesQuery = query(
        collection(db, 'coupon_usages'),
        where('couponId', '==', coupon.id),
        where('userId', '==', userId)
      );
      const userUsagesSnapshot = await getDocs(userUsagesQuery);
      
      if (userUsagesSnapshot.size >= coupon.userLimit) {
        return { valid: false, error: 'Você já usou este cupom o máximo de vezes permitido' };
      }
    }

    // Verificar valor mínimo de compra
    if (coupon.minPurchaseAmount && purchaseAmount < coupon.minPurchaseAmount) {
      return { 
        valid: false, 
        error: `Valor mínimo de compra: R$ ${coupon.minPurchaseAmount.toFixed(2)}` 
      };
    }

    // Verificar aplicabilidade
    if (coupon.applicableTo === 'new_users') {
      // Verificar se o usuário é novo (criado nos últimos 30 dias)
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const createdAt = userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(userData.createdAt);
        const daysSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysSinceCreation > 30) {
          return { valid: false, error: 'Este cupom é válido apenas para novos usuários' };
        }
      }
    } else if (coupon.applicableTo === 'premium') {
      // Verificar se o usuário tem plano premium
      const { hasPremiumPlan } = await import('./subscriptions');
      const isPremium = await hasPremiumPlan(userId);
      
      if (!isPremium) {
        return { valid: false, error: 'Este cupom é válido apenas para usuários Premium' };
      }
    } else if (coupon.applicableTo === 'clients' && userType !== 'client') {
      return { valid: false, error: 'Este cupom é válido apenas para clientes' };
    } else if (coupon.applicableTo === 'professionals' && userType !== 'professional') {
      return { valid: false, error: 'Este cupom é válido apenas para profissionais' };
    }

    // Calcular desconto
    let discountAmount = 0;
    
    if (coupon.discountType === 'percentage') {
      discountAmount = (purchaseAmount * coupon.discountValue) / 100;
      
      // Aplicar desconto máximo se definido
      if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = coupon.maxDiscountAmount;
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    // Garantir que o desconto não seja maior que o valor da compra
    if (discountAmount > purchaseAmount) {
      discountAmount = purchaseAmount;
    }

    return {
      valid: true,
      coupon,
      discountAmount
    };
  } catch (error) {
    console.error('❌ Erro ao validar cupom:', error);
    return { valid: false, error: 'Erro ao validar cupom' };
  }
}

/**
 * Aplicar cupom em um pagamento
 */
export async function applyCoupon(
  couponCode: string,
  userId: string,
  userType: 'client' | 'professional',
  paymentId: string,
  serviceRequestId: string,
  originalAmount: number
): Promise<{ success: boolean; discountAmount?: number; finalAmount?: number; error?: string }> {
  try {
    // Validar cupom
    const validation = await validateCoupon(couponCode, userId, userType, originalAmount);
    
    if (!validation.valid || !validation.coupon || !validation.discountAmount) {
      return { success: false, error: validation.error || 'Cupom inválido' };
    }

    const { coupon, discountAmount } = validation;
    const finalAmount = originalAmount - discountAmount;

    await runTransaction(db, async (transaction) => {
      // Registrar uso do cupom
      const usageRef = doc(collection(db, 'coupon_usages'));
      const usage: Omit<CouponUsage, 'id'> = {
        couponId: coupon.id,
        couponCode: coupon.code,
        userId,
        userType,
        serviceRequestId,
        paymentId,
        discountAmount,
        originalAmount,
        finalAmount,
        usedAt: serverTimestamp() as Timestamp
      };
      transaction.set(usageRef, usage);

      // Atualizar contador de usos
      const couponRef = doc(db, 'coupons', coupon.id);
      transaction.update(couponRef, {
        usageCount: increment(1),
        updatedAt: serverTimestamp()
      });

      // Verificar se atingiu o limite
      if (coupon.usageLimit && coupon.usageCount + 1 >= coupon.usageLimit) {
        transaction.update(couponRef, {
          status: 'inactive'
        });
      }

      // Atualizar pagamento com desconto
      const paymentRef = doc(db, 'payments', paymentId);
      transaction.update(paymentRef, {
        couponCode: coupon.code,
        couponDiscount: discountAmount,
        originalAmount,
        finalAmount,
        updatedAt: serverTimestamp()
      });
    });

    // Criar notificação
    await createNotification({
      userId,
      userType,
      type: 'system_update',
      title: 'Cupom Aplicado! 🎉',
      message: `Desconto de R$ ${discountAmount.toFixed(2)} aplicado com sucesso!`,
      priority: 'medium'
    });

    return {
      success: true,
      discountAmount,
      finalAmount
    };
  } catch (error: any) {
    console.error('❌ Erro ao aplicar cupom:', error);
    return { success: false, error: error.message || 'Erro ao aplicar cupom' };
  }
}

/**
 * Buscar cupons disponíveis
 */
export async function getAvailableCoupons(
  userId?: string,
  userType?: 'client' | 'professional',
  purchaseAmount?: number
): Promise<Coupon[]> {
  try {
    const now = new Date();
    const nowTimestamp = Timestamp.fromDate(now);

    const couponsQuery = query(
      collection(db, 'coupons'),
      where('status', '==', 'active'),
      where('validFrom', '<=', nowTimestamp),
      where('validUntil', '>=', nowTimestamp),
      orderBy('validUntil', 'asc')
    );

    const snapshot = await getDocs(couponsQuery);
    
    let coupons = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Coupon[];

    // Filtrar por aplicabilidade
    if (userType) {
      coupons = coupons.filter(coupon => {
        if (coupon.applicableTo === 'all') return true;
        if (coupon.applicableTo === 'clients' && userType === 'client') return true;
        if (coupon.applicableTo === 'professionals' && userType === 'professional') return true;
        return false;
      });
    }

    // Filtrar por valor mínimo
    if (purchaseAmount) {
      coupons = coupons.filter(coupon => {
        if (!coupon.minPurchaseAmount) return true;
        return purchaseAmount >= coupon.minPurchaseAmount;
      });
    }

    // Filtrar cupons esgotados
    coupons = coupons.filter(coupon => {
      if (!coupon.usageLimit) return true;
      return coupon.usageCount < coupon.usageLimit;
    });

    return coupons;
  } catch (error) {
    console.error('❌ Erro ao buscar cupons disponíveis:', error);
    return [];
  }
}

/**
 * Buscar histórico de uso de cupons do usuário
 */
export async function getUserCouponUsages(userId: string): Promise<CouponUsage[]> {
  try {
    const usagesQuery = query(
      collection(db, 'coupon_usages'),
      where('userId', '==', userId),
      orderBy('usedAt', 'desc')
    );

    const snapshot = await getDocs(usagesQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as CouponUsage[];
  } catch (error) {
    console.error('❌ Erro ao buscar histórico de cupons:', error);
    return [];
  }
}

/**
 * Buscar todos os cupons (Admin)
 */
export async function getAllCoupons(): Promise<Coupon[]> {
  try {
    const couponsQuery = query(
      collection(db, 'coupons'),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(couponsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Coupon[];
  } catch (error) {
    console.error('❌ Erro ao buscar cupons:', error);
    return [];
  }
}

/**
 * Atualizar cupom (Admin)
 */
export async function updateCoupon(
  couponId: string,
  updates: Partial<Coupon>
): Promise<void> {
  try {
    const couponRef = doc(db, 'coupons', couponId);
    
    await updateDoc(couponRef, {
      ...updates,
      code: updates.code?.toUpperCase(),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar cupom:', error);
    throw error;
  }
}

/**
 * Desativar cupom (Admin)
 */
export async function deactivateCoupon(couponId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'coupons', couponId), {
      status: 'inactive',
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao desativar cupom:', error);
    throw error;
  }
}



