import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, updateDoc, getDoc, serverTimestamp, query, collection, where, getDocs } from 'firebase/firestore';
import { walletService } from '@/services/wallet';
import { validateWebhook, getPaymentStatus } from '@/services/mercadopago';

/**
 * Webhook para receber confirmações de pagamento dos gateways
 * 
 * Stripe: POST /api/payments/webhook?gateway=stripe
 * MercadoPago: POST /api/payments/webhook?gateway=mercadopago
 */
export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const gateway = searchParams.get('gateway') as 'stripe' | 'mercadopago';

    if (!gateway) {
      return NextResponse.json(
        { error: 'Gateway não especificado' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const xSignature = request.headers.get('x-signature') || '';
    const xRequestId = request.headers.get('x-request-id') || '';

    let paymentIntentId: string | null = null;
    let mercadoPagoPaymentId: string | null = null;

    if (gateway === 'mercadopago') {
      // Validar webhook
      if (!validateWebhook(body, xSignature, xRequestId)) {
        return NextResponse.json(
          { error: 'Webhook inválido' },
          { status: 401 }
        );
      }

      // Extrair ID do pagamento
      mercadoPagoPaymentId = body.data?.id || body.payment?.id;
      
      if (!mercadoPagoPaymentId) {
        return NextResponse.json(
          { error: 'ID do pagamento não encontrado' },
          { status: 400 }
        );
      }

      // Buscar payment intent pelo ID do MercadoPago
      const paymentIntentsQuery = query(
        collection(db, 'payment_intents'),
        where('mercadoPagoPaymentId', '==', mercadoPagoPaymentId)
      );
      const paymentIntentsSnapshot = await getDocs(paymentIntentsQuery);
      
      if (!paymentIntentsSnapshot.empty) {
        paymentIntentId = paymentIntentsSnapshot.docs[0].id;
      } else {
        // Se não encontrar, buscar pelo transactionId (pode estar salvo assim)
        const paymentIntentsQuery2 = query(
          collection(db, 'payment_intents'),
          where('transactionId', '==', mercadoPagoPaymentId)
        );
        const paymentIntentsSnapshot2 = await getDocs(paymentIntentsQuery2);
        
        if (!paymentIntentsSnapshot2.empty) {
          paymentIntentId = paymentIntentsSnapshot2.docs[0].id;
        } else {
          // Se ainda não encontrar, buscar status do pagamento e extrair userId do metadata
          const mercadoPagoPayment = await getPaymentStatus(mercadoPagoPaymentId);
          const userId = mercadoPagoPayment.metadata?.userId;
          
          if (!userId) {
            return NextResponse.json(
              { error: 'Payment intent não encontrado e userId não disponível' },
              { status: 404 }
            );
          }
          
          // Buscar payment intent pelo userId e amount
          const paymentIntentsQuery3 = query(
            collection(db, 'payment_intents'),
            where('userId', '==', userId),
            where('amount', '==', mercadoPagoPayment.transaction_amount)
          );
          const paymentIntentsSnapshot3 = await getDocs(paymentIntentsQuery3);
          
          if (!paymentIntentsSnapshot3.empty) {
            // Pegar o mais recente
            paymentIntentId = paymentIntentsSnapshot3.docs[0].id;
          } else {
            return NextResponse.json(
              { error: 'Payment intent não encontrado' },
              { status: 404 }
            );
          }
        }
      }
    } else if (gateway === 'stripe') {
      // Simular evento do Stripe (não implementado ainda)
      paymentIntentId = body.data?.object?.id || body.payment_intent?.id;
    }

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: 'ID do pagamento não encontrado' },
        { status: 400 }
      );
    }

    // Buscar pagamento no Firestore
    const paymentIntentRef = doc(db, 'payment_intents', paymentIntentId);
    const paymentIntentDoc = await getDoc(paymentIntentRef);

    if (!paymentIntentDoc.exists()) {
      return NextResponse.json(
        { error: 'Pagamento não encontrado' },
        { status: 404 }
      );
    }

    const data = paymentIntentDoc.data();

    // Verificar status do pagamento no MercadoPago (se for MercadoPago)
    let paymentStatus = data.status;
    
    if (gateway === 'mercadopago' && mercadoPagoPaymentId) {
      try {
        const mercadoPagoPayment = await getPaymentStatus(mercadoPagoPaymentId);
        
        // Mapear status do MercadoPago
        if (mercadoPagoPayment.status === 'approved') {
          paymentStatus = 'succeeded';
        } else if (mercadoPagoPayment.status === 'pending' || mercadoPagoPayment.status === 'in_process') {
          paymentStatus = 'pending';
        } else if (mercadoPagoPayment.status === 'rejected' || mercadoPagoPayment.status === 'cancelled') {
          paymentStatus = 'failed';
        }
      } catch (error) {
        console.error('❌ Erro ao verificar status no MercadoPago:', error);
      }
    }

    // Verificar se já foi confirmado
    if (paymentStatus === 'succeeded' && data.status === 'succeeded') {
      return NextResponse.json({
        success: true,
        message: 'Pagamento já confirmado',
      });
    }

    // Atualizar status
    await updateDoc(paymentIntentRef, {
      status: paymentStatus,
      transactionId: data.transactionId || mercadoPagoPaymentId || body.transaction_id || `tx_${Date.now()}`,
      confirmedAt: paymentStatus === 'succeeded' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });

    // Adicionar fundos à carteira apenas se o pagamento foi aprovado
    if (paymentStatus === 'succeeded') {
      // Usar valorBase do metadata se existir (valor sem taxa), senão usar amount
      const valorBase = data.metadata?.valorBase || data.amount;
      const taxaPercentual = data.metadata?.taxaPercentual || 0;
      
      await walletService.addFunds(
        data.userId,
        valorBase, // Valor que será creditado (sem taxa)
        data.description || `Depósito via ${gateway} - R$ ${valorBase.toFixed(2)}${taxaPercentual > 0 ? ` (Taxa: ${taxaPercentual}%)` : ''}`,
        data.method === 'pix' ? 'pix' : 'cartao'
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Webhook processado com sucesso',
    });
  } catch (error: any) {
    console.error('Erro ao processar webhook:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar webhook' },
      { status: 500 }
    );
  }
}

