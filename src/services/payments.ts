/**
 * 💳 SERVIÇO DE PAGAMENTOS - AJEITAKI
 * 
 * Gerencia pagamentos, cobranças e transações
 * Integra com gateway externo e carteira interna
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
  serverTimestamp,
  Timestamp,
  runTransaction
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { notifyPaymentReceived } from './notifications';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type PaymentStatus = 
  | 'pending'      // Aguardando pagamento
  | 'processing'   // Processando
  | 'held'         // 🔥 RETIDO (dinheiro bloqueado, aguardando confirmação do cliente e aprovação do admin)
  | 'client_confirmed' // Cliente confirmou que serviço foi feito, aguardando aprovação do admin
  | 'completed'    // Concluído (dinheiro liberado para o profissional)
  | 'failed'       // Falhou
  | 'refunded'     // Reembolsado
  | 'cancelled';   // Cancelado

export type PaymentMethod = 
  | 'credit_card'
  | 'debit_card'
  | 'pix'
  | 'wallet'       // Carteira interna
  | 'boleto';

export interface Payment {
  id: string;
  serviceRequestId: string;
  proposalId: string;
  clientId: string;
  professionalId: string;
  amount: number;
  platformFee: number;          // Taxa da plataforma (%)
  platformFeeAmount: number;    // Valor da taxa
  professionalAmount: number;   // Valor que o profissional recebe
  method: PaymentMethod;
  status: PaymentStatus;
  gateway: 'stripe' | 'mercadopago' | 'internal'; // Gateway usado
  transactionId?: string;       // ID da transação no gateway
  errorMessage?: string;
  metadata?: Record<string, any>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
  heldAt?: Timestamp;        // Quando foi retido
  clientConfirmedAt?: Timestamp; // Quando cliente confirmou
  releasedAt?: Timestamp;    // Quando foi liberado para o profissional
  adminApprovedBy?: string;  // ID do admin que aprovou
}

export interface Withdrawal {
  id: string;
  professionalId: string;
  amount: number;
  method: 'pix' | 'bank_transfer';
  pixKey?: string;
  bankData?: {
    bank: string;
    agency: string;
    account: string;
    accountType: 'checking' | 'savings';
  };
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Taxa da plataforma (configurável)
 */
const PLATFORM_FEE_PERCENTAGE = 10; // 10%

/**
 * Calcular valores do pagamento
 */
function calculatePaymentAmounts(amount: number) {
  const platformFeeAmount = (amount * PLATFORM_FEE_PERCENTAGE) / 100;
  const professionalAmount = amount - platformFeeAmount;

  return {
    platformFee: PLATFORM_FEE_PERCENTAGE,
    platformFeeAmount,
    professionalAmount
  };
}

/**
 * Criar pagamento
 */
export async function createPayment(data: {
  serviceRequestId: string;
  proposalId: string;
  clientId: string;
  professionalId: string;
  amount: number;
  originalAmount?: number; // Valor original antes do desconto
  couponCode?: string;
  couponDiscount?: number;
  method: PaymentMethod;
  gateway?: 'stripe' | 'mercadopago' | 'internal';
}): Promise<string> {
  try {
    const amounts = calculatePaymentAmounts(data.amount);

    const paymentData: any = {
      serviceRequestId: data.serviceRequestId,
      proposalId: data.proposalId,
      clientId: data.clientId,
      professionalId: data.professionalId,
      amount: data.amount,
      ...amounts,
      method: data.method,
      status: 'pending',
      gateway: data.gateway || 'internal',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    // Adicionar dados do cupom se houver
    if (data.originalAmount) {
      paymentData.originalAmount = data.originalAmount;
    }
    if (data.couponCode) {
      paymentData.couponCode = data.couponCode;
    }
    if (data.couponDiscount) {
      paymentData.couponDiscount = data.couponDiscount;
    }
    
    const paymentRef = await addDoc(collection(db, 'payments'), paymentData);

    console.log('✅ Pagamento criado:', paymentRef.id);
    return paymentRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar pagamento:', error);
    throw error;
  }
}

/**
 * 🔥 RETER PAGAMENTO (Escrow) - Debita do cliente mas NÃO credita no profissional ainda
 * O dinheiro fica retido até o cliente confirmar e o admin aprovar
 */
export async function holdPayment(paymentId: string): Promise<void> {
  try {
    await runTransaction(db, async (transaction) => {
      // Buscar pagamento
      const paymentRef = doc(db, 'payments', paymentId);
      const paymentDoc = await transaction.get(paymentRef);

      if (!paymentDoc.exists()) {
        throw new Error('Pagamento não encontrado');
      }

      const payment = paymentDoc.data() as Payment;

      // Buscar carteira do cliente
      const clientWalletRef = doc(db, 'wallets', payment.clientId);
      const clientWalletDoc = await transaction.get(clientWalletRef);

      if (!clientWalletDoc.exists()) {
        throw new Error('Carteira do cliente não encontrada');
      }

      const clientBalance = clientWalletDoc.data().balance || 0;

      // Verificar saldo
      if (clientBalance < payment.amount) {
        throw new Error('Saldo insuficiente');
      }

      // 🔥 DEBITAR DA CARTEIRA DO CLIENTE (dinheiro fica retido)
      transaction.update(clientWalletRef, {
        balance: clientBalance - payment.amount,
        updatedAt: serverTimestamp()
      });

      // 🔥 NÃO CREDITAR NO PROFISSIONAL AINDA - apenas atualizar status para "held"
      transaction.update(paymentRef, {
        status: 'held',
        heldAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Registrar transação do cliente (débito retido)
      const clientTransactionRef = doc(collection(db, 'transactions'));
      transaction.set(clientTransactionRef, {
        userId: payment.clientId,
        type: 'debit',
        amount: payment.amount,
        description: `Pagamento retido - Serviço #${payment.serviceRequestId.substring(0, 8)}...`,
        status: 'pendente', // Status pendente porque está retido
        relatedId: paymentId,
        relatedType: 'payment',
        createdAt: serverTimestamp()
      });
    });

    console.log('✅ Pagamento retido com sucesso (aguardando confirmação do cliente e aprovação do admin)');
  } catch (error) {
    console.error('❌ Erro ao reter pagamento:', error);
    
    // Atualizar pagamento como falho
    await updateDoc(doc(db, 'payments', paymentId), {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Erro desconhecido',
      updatedAt: serverTimestamp()
    });

    throw error;
  }
}

/**
 * 🔥 CLIENTE CONFIRMA QUE SERVIÇO FOI FEITO
 */
export async function confirmServiceCompleted(paymentId: string): Promise<void> {
  try {
    const paymentRef = doc(db, 'payments', paymentId);
    const paymentDoc = await getDoc(paymentRef);

    if (!paymentDoc.exists()) {
      throw new Error('Pagamento não encontrado');
    }

    const payment = paymentDoc.data() as Payment;

    if (payment.status !== 'held') {
      throw new Error('Pagamento não está retido. Status atual: ' + payment.status);
    }

    // Atualizar status para "client_confirmed" (aguardando aprovação do admin)
    await updateDoc(paymentRef, {
      status: 'client_confirmed',
      clientConfirmedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    console.log('✅ Cliente confirmou que serviço foi concluído. Aguardando aprovação do admin.');
  } catch (error) {
    console.error('❌ Erro ao confirmar serviço:', error);
    throw error;
  }
}

/**
 * 🔥 ADMIN APROVA LIBERAÇÃO DO PAGAMENTO - Aí sim credita no profissional
 */
export async function releasePaymentToProfessional(paymentId: string, adminId: string): Promise<void> {
  try {
    await runTransaction(db, async (transaction) => {
      // Buscar pagamento
      const paymentRef = doc(db, 'payments', paymentId);
      const paymentDoc = await transaction.get(paymentRef);

      if (!paymentDoc.exists()) {
        throw new Error('Pagamento não encontrado');
      }

      const payment = paymentDoc.data() as Payment;

      // Verificar se está no status correto
      if (payment.status !== 'client_confirmed' && payment.status !== 'held') {
        throw new Error(`Pagamento não pode ser liberado. Status atual: ${payment.status}`);
      }

      // 🔥 CREDITAR NA CARTEIRA DO PROFISSIONAL
      const professionalWalletRef = doc(db, 'wallets', payment.professionalId);
      const professionalWalletDoc = await transaction.get(professionalWalletRef);

      if (professionalWalletDoc.exists()) {
        const professionalBalance = professionalWalletDoc.data().balance || 0;
        transaction.update(professionalWalletRef, {
          balance: professionalBalance + payment.professionalAmount,
          updatedAt: serverTimestamp()
        });
      } else {
        // Criar carteira se não existir
        transaction.set(professionalWalletRef, {
          userId: payment.professionalId,
          balance: payment.professionalAmount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Atualizar status do pagamento para "completed"
      transaction.update(paymentRef, {
        status: 'completed',
        releasedAt: serverTimestamp(),
        completedAt: serverTimestamp(),
        adminApprovedBy: adminId,
        updatedAt: serverTimestamp()
      });

      // Registrar transação do profissional (crédito)
      const professionalTransactionRef = doc(collection(db, 'transactions'));
      transaction.set(professionalTransactionRef, {
        userId: payment.professionalId,
        type: 'entrada',
        amount: payment.professionalAmount,
        description: `Recebimento do serviço #${payment.serviceRequestId.substring(0, 8)}...`,
        status: 'concluida',
        category: 'pagamento',
        relatedId: paymentId,
        relatedType: 'payment',
        createdAt: serverTimestamp()
      });

      // Atualizar transação do cliente para "concluida"
      const clientTransactionsQuery = query(
        collection(db, 'transactions'),
        where('relatedId', '==', paymentId),
        where('userId', '==', payment.clientId)
      );
      const clientTransactionsSnapshot = await getDocs(clientTransactionsQuery);
      clientTransactionsSnapshot.forEach((txDoc) => {
        transaction.update(txDoc.ref, {
          status: 'concluida',
          updatedAt: serverTimestamp()
        });
      });
    });

    // Notificar profissional
    const paymentDoc = await getDoc(doc(db, 'payments', paymentId));
    const payment = paymentDoc.data() as Payment;
    
    await notifyPaymentReceived(
      payment.professionalId,
      payment.professionalAmount,
      payment.serviceRequestId
    );

    console.log('✅ Pagamento liberado para o profissional com sucesso');
  } catch (error) {
    console.error('❌ Erro ao liberar pagamento:', error);
    throw error;
  }
}

/**
 * 🔥 REEMBOLSAR PAGAMENTO AO CLIENTE (em caso de disputa resolvida a favor do cliente)
 */
export async function refundPayment(
  paymentId: string,
  adminId: string,
  reason?: string
): Promise<void> {
  try {
    await runTransaction(db, async (transaction) => {
      // Buscar pagamento
      const paymentRef = doc(db, 'payments', paymentId);
      const paymentDoc = await transaction.get(paymentRef);

      if (!paymentDoc.exists()) {
        throw new Error('Pagamento não encontrado');
      }

      const payment = paymentDoc.data() as Payment;

      // Verificar se pode ser reembolsado
      if (payment.status === 'refunded') {
        throw new Error('Este pagamento já foi reembolsado');
      }

      if (payment.status === 'completed') {
        // Se já foi liberado para o profissional, debitar da carteira dele
        const professionalWalletRef = doc(db, 'wallets', payment.professionalId);
        const professionalWalletDoc = await transaction.get(professionalWalletRef);

        if (professionalWalletDoc.exists()) {
          const professionalBalance = professionalWalletDoc.data().balance || 0;
          const newBalance = Math.max(0, professionalBalance - payment.professionalAmount);
          
          transaction.update(professionalWalletRef, {
            balance: newBalance,
            updatedAt: serverTimestamp()
          });

          // Registrar transação de débito para o profissional
          const professionalDebitRef = doc(collection(db, 'transactions'));
          transaction.set(professionalDebitRef, {
            userId: payment.professionalId,
            type: 'saida',
            amount: payment.professionalAmount,
            description: `Reembolso do serviço #${payment.serviceRequestId.substring(0, 8)}...${reason ? ` - ${reason}` : ''}`,
            status: 'concluida',
            category: 'reembolso',
            relatedId: paymentId,
            relatedType: 'payment',
            createdAt: serverTimestamp()
          });
        }
      }

      // 🔥 CREDITAR NA CARTEIRA DO CLIENTE
      const clientWalletRef = doc(db, 'wallets', payment.clientId);
      const clientWalletDoc = await transaction.get(clientWalletRef);

      if (clientWalletDoc.exists()) {
        const clientBalance = clientWalletDoc.data().balance || 0;
        transaction.update(clientWalletRef, {
          balance: clientBalance + payment.amount,
          updatedAt: serverTimestamp()
        });
      } else {
        // Criar carteira se não existir
        transaction.set(clientWalletRef, {
          userId: payment.clientId,
          balance: payment.amount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Registrar transação de crédito para o cliente
      const clientCreditRef = doc(collection(db, 'transactions'));
      transaction.set(clientCreditRef, {
        userId: payment.clientId,
        type: 'entrada',
        amount: payment.amount,
        description: `Reembolso do serviço #${payment.serviceRequestId.substring(0, 8)}...${reason ? ` - ${reason}` : ''}`,
        status: 'concluida',
        category: 'reembolso',
        relatedId: paymentId,
        relatedType: 'payment',
        createdAt: serverTimestamp()
      });

      // Atualizar status do pagamento para "refunded"
      transaction.update(paymentRef, {
        status: 'refunded',
        refundedAt: serverTimestamp(),
        refundedBy: adminId,
        refundReason: reason || 'Disputa resolvida a favor do cliente',
        updatedAt: serverTimestamp()
      });

      // Atualizar transações relacionadas
      const relatedTransactionsQuery = query(
        collection(db, 'transactions'),
        where('relatedId', '==', paymentId)
      );
      const relatedTransactionsSnapshot = await getDocs(relatedTransactionsQuery);
      relatedTransactionsSnapshot.forEach((txDoc) => {
        transaction.update(txDoc.ref, {
          status: 'cancelada',
          updatedAt: serverTimestamp()
        });
      });
    });

    // Notificar cliente
    const paymentDoc = await getDoc(doc(db, 'payments', paymentId));
    const payment = paymentDoc.data() as Payment;
    
    try {
      const { createNotification } = await import('@/services/notifications');
      await createNotification({
        userId: payment.clientId,
        userType: 'client',
        type: 'payment_refunded',
        title: '💰 Reembolso Aprovado',
        message: `Seu reembolso de R$ ${payment.amount.toFixed(2).replace('.', ',')} foi aprovado e creditado em sua carteira.`,
        priority: 'high',
        data: {
          paymentId,
          serviceRequestId: payment.serviceRequestId,
          amount: payment.amount
        }
      });
    } catch (notifError) {
      console.error('⚠️ Erro ao criar notificação:', notifError);
    }

    console.log('✅ Pagamento reembolsado ao cliente com sucesso');
  } catch (error) {
    console.error('❌ Erro ao reembolsar pagamento:', error);
    throw error;
  }
}

/**
 * Processar pagamento com carteira interna (DEPRECATED - usar holdPayment + releasePaymentToProfessional)
 * Mantido para compatibilidade, mas não deve ser usado para novos pagamentos
 */
export async function processWalletPayment(paymentId: string): Promise<void> {
  // Por padrão, apenas reter o pagamento (não creditar no profissional)
  return holdPayment(paymentId);
}

/**
 * Atualizar status do pagamento
 */
export async function updatePaymentStatus(
  paymentId: string,
  status: PaymentStatus,
  transactionId?: string,
  errorMessage?: string
): Promise<void> {
  try {
    const updateData: any = {
      status,
      updatedAt: serverTimestamp()
    };

    if (transactionId) {
      updateData.transactionId = transactionId;
    }

    if (errorMessage) {
      updateData.errorMessage = errorMessage;
    }

    if (status === 'completed') {
      updateData.completedAt = serverTimestamp();
    }

    const paymentRef = doc(db, 'payments', paymentId);
    await updateDoc(paymentRef, updateData);

    console.log('✅ Status do pagamento atualizado:', status);
  } catch (error) {
    console.error('❌ Erro ao atualizar status:', error);
    throw error;
  }
}

/**
 * Solicitar saque (profissional)
 */
export async function requestWithdrawal(data: {
  professionalId: string;
  amount: number;
  method: 'pix' | 'bank_transfer';
  pixKey?: string;
  bankData?: Withdrawal['bankData'];
}): Promise<string> {
  try {
    // Verificar saldo
    const walletRef = doc(db, 'wallets', data.professionalId);
    const walletDoc = await getDoc(walletRef);

    if (!walletDoc.exists()) {
      throw new Error('Carteira não encontrada');
    }

    const balance = walletDoc.data().balance || 0;

    if (balance < data.amount) {
      throw new Error('Saldo insuficiente');
    }

    // Criar solicitação de saque
    const withdrawalRef = await addDoc(collection(db, 'withdrawals'), {
      professionalId: data.professionalId,
      amount: data.amount,
      method: data.method,
      pixKey: data.pixKey || null,
      bankData: data.bankData || null,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    console.log('✅ Saque solicitado:', withdrawalRef.id);
    return withdrawalRef.id;
  } catch (error) {
    console.error('❌ Erro ao solicitar saque:', error);
    throw error;
  }
}

/**
 * Processar saque (admin)
 */
export async function processWithdrawal(withdrawalId: string): Promise<void> {
  try {
    await runTransaction(db, async (transaction) => {
      // Buscar saque
      const withdrawalRef = doc(db, 'withdrawals', withdrawalId);
      const withdrawalDoc = await transaction.get(withdrawalRef);

      if (!withdrawalDoc.exists()) {
        throw new Error('Saque não encontrado');
      }

      const withdrawal = withdrawalDoc.data() as Withdrawal;

      // Buscar carteira
      const walletRef = doc(db, 'wallets', withdrawal.professionalId);
      const walletDoc = await transaction.get(walletRef);

      if (!walletDoc.exists()) {
        throw new Error('Carteira não encontrada');
      }

      const balance = walletDoc.data().balance || 0;

      if (balance < withdrawal.amount) {
        throw new Error('Saldo insuficiente');
      }

      // Debitar da carteira
      transaction.update(walletRef, {
        balance: balance - withdrawal.amount,
        updatedAt: serverTimestamp()
      });

      // Atualizar status do saque
      transaction.update(withdrawalRef, {
        status: 'completed',
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Registrar transação
      const transactionRef = doc(collection(db, 'transactions'));
      transaction.set(transactionRef, {
        userId: withdrawal.professionalId,
        type: 'withdrawal',
        amount: withdrawal.amount,
        description: `Saque via ${withdrawal.method}`,
        relatedId: withdrawalId,
        relatedType: 'withdrawal',
        createdAt: serverTimestamp()
      });
    });

    console.log('✅ Saque processado com sucesso');
  } catch (error) {
    console.error('❌ Erro ao processar saque:', error);
    
    // Atualizar saque como falho
    await updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Erro desconhecido',
      updatedAt: serverTimestamp()
    });

    throw error;
  }
}

/**
 * Buscar pagamentos de um usuário
 */
export async function getUserPayments(userId: string, type: 'client' | 'professional'): Promise<Payment[]> {
  try {
    const field = type === 'client' ? 'clientId' : 'professionalId';
    
    const paymentsQuery = query(
      collection(db, 'payments'),
      where(field, '==', userId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(paymentsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
  } catch (error) {
    console.error('❌ Erro ao buscar pagamentos:', error);
    throw error;
  }
}

/**
 * Buscar saques de um profissional
 */
export async function getProfessionalWithdrawals(professionalId: string): Promise<Withdrawal[]> {
  try {
    const withdrawalsQuery = query(
      collection(db, 'withdrawals'),
      where('professionalId', '==', professionalId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(withdrawalsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Withdrawal[];
  } catch (error) {
    console.error('❌ Erro ao buscar saques:', error);
    throw error;
  }
}

/**
 * 🔥 Buscar ganhos do mês do profissional
 */
export async function getProfessionalMonthlyEarnings(
  professionalId: string,
  year?: number,
  month?: number
): Promise<{
  received: number;
  pending: number;
  total: number;
  previousMonth: {
    received: number;
    pending: number;
    total: number;
  };
}> {
  try {
    const now = new Date();
    const currentYear = year || now.getFullYear();
    const currentMonth = month !== undefined ? month : now.getMonth();
    
    // Primeiro e último dia do mês atual
    const firstDayCurrent = new Date(currentYear, currentMonth, 1);
    const lastDayCurrent = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);
    
    // Primeiro e último dia do mês anterior
    const firstDayPrevious = new Date(currentYear, currentMonth - 1, 1);
    const lastDayPrevious = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);
    
    // Buscar todos os pagamentos do profissional
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('professionalId', '==', professionalId)
    );
    
    const snapshot = await getDocs(paymentsQuery);
    const allPayments = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
    
    // Filtrar pagamentos do mês atual
    const currentMonthPayments = allPayments.filter(payment => {
      const paymentDate = payment.createdAt?.toDate ? payment.createdAt.toDate() : new Date(payment.createdAt);
      return paymentDate >= firstDayCurrent && paymentDate <= lastDayCurrent;
    });
    
    // Filtrar pagamentos do mês anterior
    const previousMonthPayments = allPayments.filter(payment => {
      const paymentDate = payment.createdAt?.toDate ? payment.createdAt.toDate() : new Date(payment.createdAt);
      return paymentDate >= firstDayPrevious && paymentDate <= lastDayPrevious;
    });
    
    // Calcular totais do mês atual
    const received = currentMonthPayments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + (p.professionalAmount || 0), 0);
    
    const pending = currentMonthPayments
      .filter(p => p.status === 'held' || p.status === 'client_confirmed' || p.status === 'processing')
      .reduce((sum, p) => sum + (p.professionalAmount || 0), 0);
    
    const total = received + pending;
    
    // Calcular totais do mês anterior
    const previousReceived = previousMonthPayments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + (p.professionalAmount || 0), 0);
    
    const previousPending = previousMonthPayments
      .filter(p => p.status === 'held' || p.status === 'client_confirmed' || p.status === 'processing')
      .reduce((sum, p) => sum + (p.professionalAmount || 0), 0);
    
    const previousTotal = previousReceived + previousPending;
    
    return {
      received,
      pending,
      total,
      previousMonth: {
        received: previousReceived,
        pending: previousPending,
        total: previousTotal
      }
    };
  } catch (error) {
    console.error('❌ Erro ao buscar ganhos mensais:', error);
    throw error;
  }
}

// ===========================
// 👑 FUNÇÕES ADMIN
// ===========================

/**
 * Buscar todos os pagamentos (admin)
 */
export async function getAllPayments(): Promise<Payment[]> {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(paymentsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
  } catch (error) {
    console.error('❌ Erro ao buscar todos os pagamentos:', error);
    throw error;
  }
}

/**
 * Buscar saques pendentes (admin)
 */
export async function getPendingWithdrawals(): Promise<Withdrawal[]> {
  try {
    const withdrawalsQuery = query(
      collection(db, 'withdrawals'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'asc')
    );

    const snapshot = await getDocs(withdrawalsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Withdrawal[];
  } catch (error) {
    console.error('❌ Erro ao buscar saques pendentes:', error);
    throw error;
  }
}

/**
 * 🔥 Buscar pagamentos retidos (aguardando confirmação do cliente) - Admin
 */
export async function getHeldPayments(): Promise<Payment[]> {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('status', '==', 'held'),
      orderBy('heldAt', 'asc')
    );

    const snapshot = await getDocs(paymentsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
  } catch (error) {
    console.error('❌ Erro ao buscar pagamentos retidos:', error);
    throw error;
  }
}

/**
 * 🔥 Buscar pagamentos confirmados pelo cliente (aguardando aprovação do admin) - Admin
 */
export async function getClientConfirmedPayments(): Promise<Payment[]> {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('status', '==', 'client_confirmed'),
      orderBy('clientConfirmedAt', 'asc')
    );

    const snapshot = await getDocs(paymentsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
  } catch (error) {
    console.error('❌ Erro ao buscar pagamentos confirmados pelo cliente:', error);
    throw error;
  }
}

/**
 * 🔥 Buscar pagamentos retidos de um cliente específico
 */
export async function getClientHeldPayments(clientId: string): Promise<Payment[]> {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('clientId', '==', clientId),
      where('status', '==', 'held'),
      orderBy('heldAt', 'desc')
    );

    const snapshot = await getDocs(paymentsQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Payment[];
  } catch (error) {
    console.error('❌ Erro ao buscar pagamentos retidos do cliente:', error);
    throw error;
  }
}

/**
 * Calcular receita total da plataforma
 */
export async function getPlatformRevenue(): Promise<{
  total: number;
  thisMonth: number;
  thisWeek: number;
}> {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('status', '==', 'completed')
    );

    const snapshot = await getDocs(paymentsQuery);
    const payments = snapshot.docs.map(doc => doc.data() as Payment);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());

    let total = 0;
    let thisMonth = 0;
    let thisWeek = 0;

    payments.forEach(payment => {
      const amount = payment.platformFeeAmount || 0;
      total += amount;

      const paymentDate = payment.completedAt?.toDate();
      if (paymentDate) {
        if (paymentDate >= startOfMonth) {
          thisMonth += amount;
        }
        if (paymentDate >= startOfWeek) {
          thisWeek += amount;
        }
      }
    });

    return { total, thisMonth, thisWeek };
  } catch (error) {
    console.error('❌ Erro ao calcular receita:', error);
    return { total: 0, thisMonth: 0, thisWeek: 0 };
  }
}


