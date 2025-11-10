import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { createPixPayment } from '@/services/mercadopago';

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação via token no header
    const authHeader = request.headers.get('Authorization');
    let authenticatedUserId: string | null = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        // Verificar token do Firebase (simplificado - em produção usar Firebase Admin)
        // Por enquanto, vamos confiar que o userId enviado corresponde ao usuário autenticado
        // A validação real deve ser feita no cliente antes de chamar a API
        console.log('🔐 Token recebido:', token.substring(0, 20) + '...');
      } catch (error) {
        console.warn('⚠️ Erro ao verificar token:', error);
      }
    }
    
    const {
      userId,
      amount,
      currency = 'BRL',
      method,
      gateway,
      description,
      metadata,
      paymentIntentId, // ID do payment intent criado pelo cliente (opcional)
    } = await request.json();

    // Validações
    if (!userId || !amount || amount <= 0 || !method || !gateway) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }
    
    // IMPORTANTE: Em produção, validar que userId corresponde ao token autenticado
    // Por enquanto, confiamos que o cliente envia o userId correto
    console.log('🔥 Criando payment intent para userId:', userId);

    // 🔥 INTEGRAÇÃO COM MERCADOPAGO
    if (gateway === 'mercadopago') {
      try {
        // Verificar se Access Token está configurado
        const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
        if (!accessToken) {
          console.error('❌ MERCADOPAGO_ACCESS_TOKEN não configurado');
          return NextResponse.json(
            { error: 'Configuração do gateway de pagamento não encontrada. Por favor, reinicie o servidor.' },
            { status: 500 }
          );
        }

        // 🔥 ARREDONDAR VALOR PARA 2 CASAS DECIMAIS (MercadoPago exige isso)
        const amountRounded = Math.round(amount * 100) / 100;
        
        // Validar valor mínimo (R$ 0,50)
        if (amountRounded < 0.5) {
          return NextResponse.json(
            { error: 'Valor mínimo para pagamento é R$ 0,50' },
            { status: 400 }
          );
        }

        // Buscar email do usuário (necessário para MercadoPago)
        // O email deve ser enviado pelo cliente no metadata ou no body da requisição
        // Não podemos ler do Firestore no servidor sem Admin SDK
        const userEmail = metadata?.userEmail || metadata?.email || 'cliente@ajeitaki.com';

        console.log('🔥 Criando pagamento MercadoPago:', {
          method,
          amount: amountRounded, // Usar valor arredondado
          amountOriginal: amount,
          currency,
          userEmail,
          userId,
          hasAccessToken: !!accessToken,
          accessTokenLength: accessToken?.length || 0,
        });

        if (method === 'pix') {
          // Criar pagamento PIX
          console.log('📱 Criando pagamento PIX...');
          const mercadoPagoPayment = await createPixPayment({
            amount: amountRounded, // Usar valor arredondado
            description: description || `Depósito via PIX - R$ ${amountRounded.toFixed(2)}`,
            payerEmail: userEmail,
            metadata: {
              ...metadata,
              userId,
              type: 'wallet_deposit',
              paymentIntentId, // Associar ao payment intent do Firestore
            },
          });
          console.log('✅ Pagamento PIX criado:', mercadoPagoPayment.id);

          // NOTA: O payment intent deve ser criado pelo cliente ANTES de chamar esta API
          // Esta API apenas retorna os dados do MercadoPago para atualizar o payment intent
          // O cliente atualizará o payment intent no Firestore com esses dados

          // Preparar resposta com dados do MercadoPago
          const paymentIntent: any = {
            id: paymentIntentId || `temp_${Date.now()}`, // ID do payment intent criado pelo cliente
            gateway,
            amount: amountRounded, // Usar valor arredondado
            currency,
            status: mercadoPagoPayment.status === 'approved' ? 'succeeded' : 
                    mercadoPagoPayment.status === 'pending' ? 'pending' : 'processing',
            transactionId: mercadoPagoPayment.id,
            mercadoPagoPaymentId: mercadoPagoPayment.id,
            metadata,
          };

          // Adicionar QR Code se for PIX
          if (mercadoPagoPayment.point_of_interaction?.transaction_data) {
            const transactionData = mercadoPagoPayment.point_of_interaction.transaction_data;
            paymentIntent.qrCode = transactionData.qr_code;
            paymentIntent.qrCodeBase64 = transactionData.qr_code_base64;
            paymentIntent.ticketUrl = transactionData.ticket_url;
            
            console.log('✅ QR Code PIX gerado:', {
              hasQrCode: !!transactionData.qr_code,
              hasQrCodeBase64: !!transactionData.qr_code_base64,
              hasTicketUrl: !!transactionData.ticket_url,
            });
          } else {
            console.warn('⚠️ Pagamento PIX criado mas sem dados de QR Code:', mercadoPagoPayment);
          }

          return NextResponse.json({
            success: true,
            paymentIntent,
          });
        } else if (method === 'credit_card' || method === 'debit_card') {
          // Para cartão, criar preferência de pagamento (Checkout Pro)
          console.log('💳 Criando preferência de pagamento para cartão...');
          
          const { createPreference } = await import('@/services/mercadopago');
          
          const preference = await createPreference({
            amount: amountRounded, // Usar valor arredondado
            description: description || `Depósito via Cartão - R$ ${amountRounded.toFixed(2)}`,
            payerEmail: userEmail,
            metadata: {
              ...metadata,
              userId,
              type: 'wallet_deposit',
              paymentIntentId, // Associar ao payment intent do Firestore
            },
          });

          // NOTA: O payment intent deve ser criado pelo cliente ANTES de chamar esta API
          // Esta API apenas retorna os dados do MercadoPago para atualizar o payment intent
          // O cliente atualizará o payment intent no Firestore com esses dados

          // Retornar URL de checkout
          return NextResponse.json({
            success: true,
            paymentIntent: {
              id: paymentIntentId || `temp_${Date.now()}`, // Usar o ID do intent do cliente
              gateway,
              amount: amountRounded, // Usar valor arredondado
              currency,
              status: 'pending',
              paymentUrl: preference.init_point || preference.sandbox_init_point,
              mercadoPagoPreferenceId: preference.id,
              metadata,
            },
          });
        }
      } catch (error: any) {
        console.error('❌ Erro ao criar pagamento MercadoPago:', error);
        console.error('❌ Stack do erro:', error.stack);
        console.error('❌ Detalhes completos:', {
          message: error.message,
          code: error.code,
          response: error.response,
          name: error.name,
        });
        
        // Mensagem de erro mais específica
        let errorMessage = 'Erro ao processar pagamento';
        
        if (error.message) {
          if (error.message.includes('Access Token') || error.message.includes('MERCADOPAGO_ACCESS_TOKEN')) {
            errorMessage = 'Configuração do gateway não encontrada. Verifique o arquivo .env.local e reinicie o servidor.';
          } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
            errorMessage = 'Credenciais do MercadoPago inválidas. Verifique o Access Token no .env.local.';
          } else if (error.message.includes('400')) {
            errorMessage = `Dados inválidos: ${error.message}`;
          } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
            errorMessage = 'Acesso negado. Verifique as permissões da aplicação no MercadoPago.';
          } else {
            errorMessage = error.message;
          }
        }
        
        return NextResponse.json(
          { 
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
          },
          { status: 500 }
        );
      }
    }

    // 🔥 PAGAMENTO INTERNO (fallback)
    if (gateway === 'internal') {
      return NextResponse.json({
        success: true,
        paymentIntent: {
          id: `internal_${Date.now()}`,
          gateway: 'internal',
          amount,
          currency,
          status: 'succeeded',
          transactionId: `tx_${Date.now()}`,
          metadata,
        },
      });
    }

    // 🔥 OUTROS GATEWAYS (Stripe, etc.)
    return NextResponse.json(
      { error: 'Gateway não suportado' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Erro ao criar intenção de pagamento:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

