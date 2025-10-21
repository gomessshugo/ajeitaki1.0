import { NextRequest, NextResponse } from 'next/server';
import { walletService } from '@/services/wallet';
import { db } from '@/lib/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

export async function POST(request: NextRequest) {
  try {
    const { serviceId, clientId, professionalId, amount } = await request.json();

    // Validações
    if (!serviceId || !clientId || !professionalId || !amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    // Processar pagamento
    const result = await walletService.processServicePayment(
      clientId,
      professionalId,
      serviceId,
      amount
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    // Atualizar status do serviço
    const serviceRef = doc(db, 'service_requests', serviceId);
    await updateDoc(serviceRef, {
      paymentStatus: 'pago',
      paidAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    return NextResponse.json({
      success: true,
      message: 'Pagamento processado com sucesso'
    });
  } catch (error) {
    console.error('Erro ao processar pagamento:', error);
    return NextResponse.json(
      { error: 'Erro ao processar pagamento' },
      { status: 500 }
    );
  }
}

