/**
 * 💳 SERVIÇO MERCADOPAGO - AJEITAKI
 * 
 * Integração com MercadoPago para processamento de pagamentos
 * Suporta PIX e Cartão de Crédito/Débito
 */

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface MercadoPagoPayment {
  id: string;
  status: 'pending' | 'approved' | 'authorized' | 'in_process' | 'in_mediation' | 'rejected' | 'cancelled' | 'refunded' | 'charged_back';
  status_detail: string;
  transaction_amount: number;
  currency_id: string;
  payment_method_id: string;
  payment_type_id: string;
  date_created: string;
  date_approved?: string;
  metadata?: Record<string, any>;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
      ticket_url?: string;
    };
  };
}

export interface CreateMercadoPagoPaymentData {
  transaction_amount: number;
  description: string;
  payment_method_id: 'pix' | 'credit_card' | 'debit_card';
  payer: {
    email: string;
    first_name?: string;
    last_name?: string;
  };
  metadata?: Record<string, any>;
}

export interface MercadoPagoPreference {
  id: string;
  init_point?: string;
  sandbox_init_point?: string;
  client_id?: string;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Criar pagamento PIX
 */
export async function createPixPayment(data: {
  amount: number;
  description: string;
  payerEmail: string;
  metadata?: Record<string, any>;
}): Promise<MercadoPagoPayment> {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    console.log('🔍 Verificando Access Token:', {
      hasToken: !!accessToken,
      tokenLength: accessToken?.length || 0,
      tokenPrefix: accessToken?.substring(0, 10) || 'N/A',
    });

    if (!accessToken) {
      console.error('❌ MERCADOPAGO_ACCESS_TOKEN não encontrado no process.env');
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado. Verifique o arquivo .env.local e reinicie o servidor.');
    }

    // 🔥 ARREDONDAR VALOR PARA 2 CASAS DECIMAIS (MercadoPago exige isso)
    const amountRounded = Math.round(data.amount * 100) / 100;
    
    // Validar valor mínimo (R$ 0,50)
    if (amountRounded < 0.5) {
      throw new Error('Valor mínimo para pagamento é R$ 0,50');
    }

    const paymentData: CreateMercadoPagoPaymentData = {
      transaction_amount: amountRounded,
      description: data.description,
      payment_method_id: 'pix',
      payer: {
        email: data.payerEmail,
      },
      metadata: data.metadata || {},
    };

    console.log('📡 Enviando requisição para MercadoPago PIX:', {
      url: 'https://api.mercadopago.com/v1/payments',
      amount: paymentData.transaction_amount,
      method: paymentData.payment_method_id,
    });

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'X-Idempotency-Key': `pix_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      },
      body: JSON.stringify(paymentData),
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error('❌ Erro na resposta do MercadoPago:', {
        status: response.status,
        statusText: response.statusText,
        error: responseData,
      });
      throw new Error(
        responseData.message || 
        responseData.error || 
        `Erro ao criar pagamento PIX: ${response.status} ${response.statusText}`
      );
    }

    console.log('✅ Pagamento PIX criado com sucesso:', responseData.id);
    return responseData;
  } catch (error: any) {
    console.error('❌ Erro ao criar pagamento PIX:', error);
    throw error;
  }
}

/**
 * Criar pagamento com Cartão
 */
export async function createCardPayment(data: {
  amount: number;
  description: string;
  payerEmail: string;
  token: string; // Token do cartão (gerado pelo MercadoPago no frontend)
  installments?: number;
  metadata?: Record<string, any>;
}): Promise<MercadoPagoPayment> {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado');
    }

    const paymentData = {
      transaction_amount: data.amount,
      description: data.description,
      payment_method_id: 'credit_card',
      token: data.token,
      installments: data.installments || 1,
      payer: {
        email: data.payerEmail,
      },
      metadata: data.metadata || {},
    };

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'X-Idempotency-Key': `card_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao criar pagamento com cartão');
    }

    const payment = await response.json();
    return payment;
  } catch (error: any) {
    console.error('❌ Erro ao criar pagamento com cartão:', error);
    throw error;
  }
}

/**
 * Verificar status do pagamento
 */
export async function getPaymentStatus(paymentId: string): Promise<MercadoPagoPayment> {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!accessToken) {
      console.error('❌ [mercadopago] MERCADOPAGO_ACCESS_TOKEN não configurado');
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado. Verifique o arquivo .env.local e reinicie o servidor.');
    }

    console.log('🔍 [mercadopago] Verificando pagamento:', {
      paymentId,
      hasAccessToken: !!accessToken,
      accessTokenLength: accessToken.length,
    });

    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Erro desconhecido' }));
      console.error('❌ [mercadopago] Erro na resposta do MercadoPago:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      });
      throw new Error(errorData.message || errorData.error || `Erro ao verificar status do pagamento: ${response.status} ${response.statusText}`);
    }

    const payment = await response.json();
    console.log('✅ [mercadopago] Pagamento encontrado:', {
      id: payment.id,
      status: payment.status,
      status_detail: payment.status_detail,
    });
    return payment;
  } catch (error: any) {
    console.error('❌ [mercadopago] Erro ao verificar status do pagamento:', {
      message: error.message,
      stack: error.stack,
      paymentId,
    });
    throw error;
  }
}

/**
 * Cancelar pagamento
 */
export async function cancelPayment(paymentId: string): Promise<MercadoPagoPayment> {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado');
    }

    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        status: 'cancelled',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao cancelar pagamento');
    }

    const payment = await response.json();
    return payment;
  } catch (error: any) {
    console.error('❌ Erro ao cancelar pagamento:', error);
    throw error;
  }
}

/**
 * Validar webhook do MercadoPago
 */
export function validateWebhook(data: any, xSignature: string, xRequestId: string): boolean {
  try {
    // TODO: Implementar validação de assinatura do webhook
    // Por enquanto, apenas verificar se os headers estão presentes
    if (!xSignature || !xRequestId) {
      return false;
    }

    // Em produção, validar a assinatura usando o webhook secret
    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    if (webhookSecret) {
      // Implementar validação de HMAC
      // const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(data)).digest('hex');
      // return xSignature === expectedSignature;
    }

    return true; // Por enquanto, aceitar todos os webhooks
  } catch (error) {
    console.error('❌ Erro ao validar webhook:', error);
    return false;
  }
}

/**
 * Criar preferência de pagamento (Checkout Pro)
 */
export async function createPreference(data: {
  amount: number;
  description: string;
  payerEmail: string;
  metadata?: Record<string, any>;
}): Promise<MercadoPagoPreference> {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado');
    }

    // 🔥 GARANTIR QUE A URL BASE ESTEJA DEFINIDA
    // Tentar obter de várias fontes
    let baseUrl = process.env.NEXT_PUBLIC_APP_URL;
    
    // Se não estiver definido, usar localhost:3001 como padrão
    if (!baseUrl || baseUrl.trim() === '' || baseUrl === 'undefined') {
      baseUrl = 'http://localhost:3001';
    }
    
    // Remover barra final se houver
    baseUrl = baseUrl.replace(/\/$/, '');
    
    // Garantir que seja uma URL válida
    const successUrl = `${baseUrl}/carteira?payment=success`;
    const failureUrl = `${baseUrl}/carteira?payment=failure`;
    const pendingUrl = `${baseUrl}/carteira?payment=pending`;

    console.log('🔍 URLs de retorno configuradas:', {
      baseUrl,
      successUrl,
      failureUrl,
      pendingUrl,
      hasEnvVar: !!process.env.NEXT_PUBLIC_APP_URL,
      envValue: process.env.NEXT_PUBLIC_APP_URL,
    });

    // 🔥 ARREDONDAR VALOR PARA 2 CASAS DECIMAIS (MercadoPago exige isso)
    const amountRounded = Math.round(data.amount * 100) / 100;
    
    // Validar valor mínimo (R$ 0,50)
    if (amountRounded < 0.5) {
      throw new Error('Valor mínimo para pagamento é R$ 0,50');
    }

    const preferenceData = {
      items: [
        {
          title: data.description,
          quantity: 1,
          unit_price: amountRounded,
          currency_id: 'BRL',
        },
      ],
      payer: {
        email: data.payerEmail,
      },
      back_urls: {
        success: successUrl,
        failure: failureUrl,
        pending: pendingUrl,
      },
      metadata: data.metadata || {},
    };

    // 🔥 VALIDAR URLs ANTES DE ENVIAR
    if (!successUrl || !failureUrl || !pendingUrl) {
      throw new Error('URLs de retorno não foram configuradas corretamente');
    }

    // Validar formato das URLs
    try {
      new URL(successUrl);
      new URL(failureUrl);
      new URL(pendingUrl);
    } catch (urlError) {
      throw new Error(`URLs de retorno inválidas: ${urlError}`);
    }

    // Adicionar auto_return apenas se as URLs forem HTTPS (não localhost)
    // O MercadoPago não permite auto_return com localhost
    if (successUrl && failureUrl && pendingUrl && baseUrl.startsWith('https://')) {
      (preferenceData as any).auto_return = 'approved';
    } else {
      console.log('⚠️ auto_return desabilitado (apenas funciona com HTTPS, não localhost)');
    }

    console.log('📡 Criando preferência de pagamento MercadoPago:', {
      amount: data.amount,
      description: data.description,
      back_urls: preferenceData.back_urls,
    });

    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(preferenceData),
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error('❌ Erro ao criar preferência:', {
        status: response.status,
        statusText: response.statusText,
        error: responseData,
        back_urls: preferenceData.back_urls,
        auto_return: preferenceData.auto_return,
      });
      
      // Mensagem de erro mais específica
      let errorMessage = responseData.message || responseData.error || `Erro ao criar preferência: ${response.status} ${response.statusText}`;
      
      // Se o erro for sobre back_urls, fornecer mais detalhes
      if (errorMessage.includes('back_url') || errorMessage.includes('auto_return')) {
        errorMessage += `\n\nURLs configuradas:\n- Success: ${successUrl}\n- Failure: ${failureUrl}\n- Pending: ${pendingUrl}`;
      }
      
      throw new Error(errorMessage);
    }

    console.log('✅ Preferência criada com sucesso:', responseData.id);
    return responseData;
  } catch (error: any) {
    console.error('❌ Erro ao criar preferência:', error);
    throw error;
  }
}

