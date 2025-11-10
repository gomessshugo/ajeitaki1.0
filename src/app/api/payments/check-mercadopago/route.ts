import { NextRequest, NextResponse } from 'next/server';
import { getPaymentStatus } from '@/services/mercadopago';

/**
 * API Route para verificar status do pagamento apenas no MercadoPago
 * Não acessa o Firestore, apenas consulta o MercadoPago
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const paymentId = searchParams.get('paymentId');

    if (!paymentId) {
      return NextResponse.json(
        { error: 'ID do pagamento não fornecido' },
        { status: 400 }
      );
    }

    console.log('🔍 [check-mercadopago] Verificando status no MercadoPago:', { paymentId });

    try {
      const mercadoPagoPayment = await getPaymentStatus(paymentId);
      
      console.log('✅ [check-mercadopago] Status retornado:', {
        id: mercadoPagoPayment.id,
        status: mercadoPagoPayment.status,
        status_detail: mercadoPagoPayment.status_detail,
      });

      return NextResponse.json({
        success: true,
        status: mercadoPagoPayment.status,
        status_detail: mercadoPagoPayment.status_detail,
        transaction_amount: mercadoPagoPayment.transaction_amount,
        date_approved: mercadoPagoPayment.date_approved,
      });
    } catch (mercadoPagoError: any) {
      console.error('❌ [check-mercadopago] Erro ao verificar no MercadoPago:', {
        message: mercadoPagoError.message,
        stack: mercadoPagoError.stack,
        paymentId,
      });
      
      return NextResponse.json(
        { 
          error: mercadoPagoError.message || 'Erro ao verificar status no MercadoPago',
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('❌ [check-mercadopago] Erro geral:', {
      message: error.message,
      stack: error.stack,
    });
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

