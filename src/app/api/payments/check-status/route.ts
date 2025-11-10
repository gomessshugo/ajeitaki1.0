import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { getPaymentStatus } from '@/services/mercadopago';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const paymentIntentId = searchParams.get('paymentIntentId');
    const gateway = searchParams.get('gateway') as 'stripe' | 'mercadopago' | 'internal';

    console.log('🔍 [check-status] Iniciando verificação:', { paymentIntentId, gateway });

    if (!paymentIntentId || !gateway) {
      console.error('❌ [check-status] Parâmetros inválidos:', { paymentIntentId, gateway });
      return NextResponse.json(
        { error: 'Parâmetros inválidos' },
        { status: 400 }
      );
    }

    // Buscar pagamento no Firestore
    let paymentIntentDoc;
    let data;
    
    try {
      console.log('🔍 [check-status] Buscando payment intent no Firestore:', paymentIntentId);
      paymentIntentDoc = await getDoc(doc(db, 'payment_intents', paymentIntentId));

      if (!paymentIntentDoc.exists()) {
        console.error('❌ [check-status] Payment intent não encontrado:', paymentIntentId);
        return NextResponse.json(
          { error: 'Pagamento não encontrado' },
          { status: 404 }
        );
      }

      data = paymentIntentDoc.data();
      console.log('✅ [check-status] Payment intent encontrado:', {
        id: paymentIntentDoc.id,
        status: data.status,
        gateway: data.gateway,
        hasMercadoPagoId: !!data.mercadoPagoPaymentId,
        hasTransactionId: !!data.transactionId,
      });
    } catch (firestoreError: any) {
      console.error('❌ [check-status] Erro ao buscar no Firestore:', {
        error: firestoreError.message,
        code: firestoreError.code,
        stack: firestoreError.stack,
      });
      return NextResponse.json(
        { error: `Erro ao buscar pagamento: ${firestoreError.message}` },
        { status: 500 }
      );
    }

    // 🔥 VERIFICAR STATUS NO MERCADOPAGO
    let status = data.status || 'pending';

    if (gateway === 'mercadopago') {
      // Tentar usar mercadoPagoPaymentId ou transactionId
      const mercadoPagoPaymentId = data.mercadoPagoPaymentId || data.transactionId;
      
      if (mercadoPagoPaymentId) {
        try {
          console.log('🔍 [check-status] Verificando status no MercadoPago:', {
            paymentIntentId,
            mercadoPagoPaymentId,
            currentStatus: data.status,
            hasAccessToken: !!process.env.MERCADOPAGO_ACCESS_TOKEN,
          });
          
          const mercadoPagoPayment = await getPaymentStatus(mercadoPagoPaymentId);
          
          console.log('📊 [check-status] Status do MercadoPago:', {
            id: mercadoPagoPayment.id,
            status: mercadoPagoPayment.status,
            status_detail: mercadoPagoPayment.status_detail,
          });
          
          // Mapear status do MercadoPago para nosso formato
          if (mercadoPagoPayment.status === 'approved') {
            status = 'succeeded';
          } else if (mercadoPagoPayment.status === 'pending' || mercadoPagoPayment.status === 'in_process') {
            status = 'pending';
          } else if (mercadoPagoPayment.status === 'rejected' || mercadoPagoPayment.status === 'cancelled') {
            status = 'failed';
          } else {
            status = 'processing';
          }
          
          console.log('✅ [check-status] Status mapeado:', status);
        } catch (mercadoPagoError: any) {
          console.error('❌ [check-status] Erro ao verificar status no MercadoPago:', {
            message: mercadoPagoError.message,
            stack: mercadoPagoError.stack,
            mercadoPagoPaymentId,
            errorCode: mercadoPagoError.code,
            errorResponse: mercadoPagoError.response,
          });
          // Retornar status atual do Firestore em caso de erro
          status = data.status || 'pending';
          console.log('⚠️ [check-status] Usando status do Firestore devido ao erro:', status);
        }
      } else {
        console.warn('⚠️ [check-status] mercadoPagoPaymentId não encontrado no payment intent:', {
          paymentIntentId,
          dataKeys: Object.keys(data),
          data: {
            mercadoPagoPaymentId: data.mercadoPagoPaymentId,
            transactionId: data.transactionId,
            mercadoPagoPreferenceId: data.mercadoPagoPreferenceId,
          },
        });
        // Retornar status atual do Firestore
        status = data.status || 'pending';
      }
    }

    console.log('✅ [check-status] Retornando status final:', {
      paymentIntentId,
      status,
      gateway,
    });

    return NextResponse.json({
      success: true,
      paymentIntent: {
        id: paymentIntentDoc.id,
        gateway: data.gateway,
        amount: data.amount,
        currency: data.currency,
        status,
        paymentUrl: data.paymentUrl,
        qrCode: data.qrCode,
        transactionId: data.transactionId,
        metadata: data.metadata,
      },
    });
  } catch (error: any) {
    console.error('❌ [check-status] Erro geral ao verificar status do pagamento:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    });
    return NextResponse.json(
      { 
        error: error.message || 'Erro ao processar solicitação',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

