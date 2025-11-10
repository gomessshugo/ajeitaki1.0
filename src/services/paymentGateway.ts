/**
 * 💳 SERVIÇO DE GATEWAY DE PAGAMENTO - AJEITAKI
 * 
 * Integração com gateways de pagamento externos (Stripe, MercadoPago)
 * Gerencia criação de pagamentos, confirmação e webhooks
 */

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export type PaymentGateway = 'stripe' | 'mercadopago' | 'internal';

export interface PaymentIntent {
  id: string;
  gateway: PaymentGateway;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  clientSecret?: string; // Para Stripe
  paymentUrl?: string; // Para MercadoPago
  qrCode?: string; // Para PIX
  qrCodeBase64?: string; // Para PIX (base64)
  ticketUrl?: string; // URL do comprovante PIX
  transactionId?: string;
  metadata?: Record<string, any>;
}

export interface CreatePaymentIntentData {
  userId: string;
  amount: number;
  currency?: string;
  method: 'pix' | 'credit_card' | 'debit_card' | 'boleto';
  gateway: PaymentGateway;
  description?: string;
  metadata?: Record<string, any>;
  paymentIntentId?: string; // ID do payment intent criado pelo cliente (opcional)
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar intenção de pagamento
 */
export async function createPaymentIntent(
  data: CreatePaymentIntentData
): Promise<PaymentIntent> {
  try {
    // Obter token de autenticação do usuário
    const { auth } = await import('@/lib/firebase');
    const token = await auth.currentUser?.getIdToken();
    
    // Chamar API route para criar pagamento
    const response = await fetch('/api/payments/create-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Erro desconhecido' }));
      console.error('❌ Erro na resposta da API:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      });
      throw new Error(errorData.error || errorData.message || `Erro ao criar pagamento (${response.status})`);
    }

    const result = await response.json();
    return result.paymentIntent;
  } catch (error) {
    console.error('❌ Erro ao criar intenção de pagamento:', error);
    throw error;
  }
}

/**
 * Verificar status do pagamento
 * Verifica primeiro no Firestore (cliente autenticado) e depois no MercadoPago se necessário
 */
export async function checkPaymentStatus(
  paymentIntentId: string,
  gateway: PaymentGateway
): Promise<PaymentIntent> {
  try {
    // 🔥 VERIFICAR PRIMEIRO NO FIRESTORE (cliente autenticado)
    const { db } = await import('@/lib/firebase');
    const { doc, getDoc } = await import('firebase/firestore');
    
    const paymentIntentDoc = await getDoc(doc(db, 'payment_intents', paymentIntentId));
    
    if (!paymentIntentDoc.exists()) {
      throw new Error('Pagamento não encontrado');
    }
    
    const data = paymentIntentDoc.data();
    let status = data.status || 'pending';
    
    // 🔥 SE O STATUS AINDA ESTIVER PENDING E FOR MERCADOPAGO, VERIFICAR NO MERCADOPAGO
    if (gateway === 'mercadopago' && (status === 'pending' || status === 'processing')) {
      const mercadoPagoPaymentId = data.mercadoPagoPaymentId || data.transactionId;
      
      if (mercadoPagoPaymentId) {
        try {
          // Chamar API route apenas para verificar no MercadoPago (sem acessar Firestore)
          const { auth } = await import('@/lib/firebase');
          const token = await auth.currentUser?.getIdToken();
          
          const response = await fetch(
            `/api/payments/check-mercadopago?paymentId=${mercadoPagoPaymentId}`,
            {
              headers: {
                ...(token && { 'Authorization': `Bearer ${token}` }),
              },
            }
          );
          
          if (response.ok) {
            const result = await response.json();
            const mercadoPagoStatus = result.status;
            
            // Mapear status do MercadoPago
            if (mercadoPagoStatus === 'approved') {
              status = 'succeeded';
              
              // 🔥 APENAS ATUALIZAR STATUS, NÃO CREDITAR AQUI
              // O crédito será feito pelo confirmPayment quando detectar que está 'succeeded'
              const { updateDoc, serverTimestamp } = await import('firebase/firestore');
              await updateDoc(doc(db, 'payment_intents', paymentIntentId), {
                status: 'succeeded',
                updatedAt: serverTimestamp(),
                // NÃO adicionar confirmedAt aqui - isso será feito pelo confirmPayment
              });
            } else if (mercadoPagoStatus === 'pending' || mercadoPagoStatus === 'in_process') {
              status = 'pending';
            } else if (mercadoPagoStatus === 'rejected' || mercadoPagoStatus === 'cancelled') {
              status = 'failed';
              
              // Atualizar status no Firestore se falhou
              const { updateDoc, serverTimestamp } = await import('firebase/firestore');
              await updateDoc(doc(db, 'payment_intents', paymentIntentId), {
                status: 'failed',
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (error) {
          console.warn('⚠️ Erro ao verificar status no MercadoPago, usando status do Firestore:', error);
          // Continuar com o status do Firestore
        }
      }
    }
    
    return {
      id: paymentIntentDoc.id,
      gateway: data.gateway || gateway,
      amount: data.amount || 0,
      currency: data.currency || 'BRL',
      status: status as PaymentIntent['status'],
      paymentUrl: data.paymentUrl,
      qrCode: data.qrCode,
      qrCodeBase64: data.qrCodeBase64,
      ticketUrl: data.ticketUrl,
      transactionId: data.transactionId || data.mercadoPagoPaymentId,
      metadata: data.metadata,
    };
  } catch (error) {
    console.error('❌ Erro ao verificar status do pagamento:', error);
    throw error;
  }
}

/**
 * Confirmar pagamento (após webhook ou verificação manual)
 */
export async function confirmPayment(
  paymentIntentId: string,
  gateway: PaymentGateway
): Promise<void> {
  try {
    const response = await fetch('/api/payments/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentIntentId,
        gateway,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao confirmar pagamento');
    }
  } catch (error) {
    console.error('❌ Erro ao confirmar pagamento:', error);
    throw error;
  }
}

/**
 * Cancelar pagamento
 */
export async function cancelPayment(
  paymentIntentId: string,
  gateway: PaymentGateway
): Promise<void> {
  try {
    const response = await fetch('/api/payments/cancel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentIntentId,
        gateway,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao cancelar pagamento');
    }
  } catch (error) {
    console.error('❌ Erro ao cancelar pagamento:', error);
    throw error;
  }
}

