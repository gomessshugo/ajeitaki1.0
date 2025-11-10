import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';

export async function POST(request: NextRequest) {
  try {
    const { paymentIntentId, gateway } = await request.json();

    if (!paymentIntentId || !gateway) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    // Buscar pagamento
    const paymentIntentRef = doc(db, 'payment_intents', paymentIntentId);
    const paymentIntentDoc = await getDoc(paymentIntentRef);

    if (!paymentIntentDoc.exists()) {
      return NextResponse.json(
        { error: 'Pagamento não encontrado' },
        { status: 404 }
      );
    }

    const data = paymentIntentDoc.data();

    // Verificar se pode cancelar
    if (data.status === 'succeeded') {
      return NextResponse.json(
        { error: 'Não é possível cancelar um pagamento já confirmado' },
        { status: 400 }
      );
    }

    if (data.status === 'canceled') {
      return NextResponse.json({
        success: true,
        message: 'Pagamento já estava cancelado',
      });
    }

    // Atualizar status
    await updateDoc(paymentIntentRef, {
      status: 'canceled',
      canceledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Pagamento cancelado',
    });
  } catch (error: any) {
    console.error('Erro ao cancelar pagamento:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

