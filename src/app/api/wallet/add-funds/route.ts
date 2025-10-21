import { NextRequest, NextResponse } from 'next/server';
import { walletService } from '@/services/wallet';

export async function POST(request: NextRequest) {
  try {
    const { userId, amount, description, paymentMethod } = await request.json();

    // Validações
    if (!userId || !amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    const transaction = await walletService.addFunds(
      userId,
      amount,
      description || 'Adição de fundos',
      paymentMethod || 'pix'
    );

    return NextResponse.json({
      success: true,
      transaction
    });
  } catch (error) {
    console.error('Erro ao adicionar fundos:', error);
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

