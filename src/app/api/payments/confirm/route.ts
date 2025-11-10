import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { walletService } from '@/services/wallet';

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

    // 🔥 VERIFICAR SE JÁ FOI CREDITADO (verificar se confirmedAt existe)
    const jaFoiCreditado = data.confirmedAt != null;
    
    // Se o status já está 'succeeded' E já foi creditado, retornar
    if (data.status === 'succeeded' && jaFoiCreditado) {
      return NextResponse.json({
        success: true,
        message: 'Pagamento já confirmado e creditado',
      });
    }

    // 🔥 SE O STATUS ESTÁ 'succeeded' MAS NÃO FOI CREDITADO, CREDITAR AGORA
    // Se o status ainda não está 'succeeded', atualizar primeiro
    if (data.status !== 'succeeded') {
      await updateDoc(paymentIntentRef, {
        status: 'succeeded',
        transactionId: data.transactionId || `tx_${Date.now()}`,
        confirmedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      // Status já está 'succeeded', apenas adicionar confirmedAt se não existir
      if (!jaFoiCreditado) {
        await updateDoc(paymentIntentRef, {
          confirmedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 🔥 ADICIONAR FUNDOS À CARTEIRA (só se ainda não foi creditado)
    if (!jaFoiCreditado) {
      // Usar valorBase do metadata se existir (valor sem taxa), senão usar amount
      const valorBase = data.metadata?.valorBase || data.amount;
      const taxa = data.metadata?.taxa || 0;
      const taxaPercentual = data.metadata?.taxaPercentual || 0;
      
      console.log('💰 Creditando fundos na carteira:', {
        userId: data.userId,
        valorBase,
        paymentIntentId,
      });
      
      await walletService.addFunds(
        data.userId,
        valorBase, // Valor que será creditado (sem taxa)
        data.description || `Depósito via ${gateway} - R$ ${valorBase.toFixed(2)}${taxaPercentual > 0 ? ` (Taxa: ${taxaPercentual}%)` : ''}`,
        data.method === 'pix' ? 'pix' : 'cartao'
      );
      
      console.log('✅ Fundos creditados com sucesso');
    }

    return NextResponse.json({
      success: true,
      message: 'Pagamento confirmado e fundos adicionados',
    });
  } catch (error: any) {
    console.error('Erro ao confirmar pagamento:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

