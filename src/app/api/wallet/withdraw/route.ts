import { NextRequest, NextResponse } from 'next/server';
import { walletService } from '@/services/wallet';

export async function POST(request: NextRequest) {
  try {
    const { userId, amount, paymentMethod, pixKey } = await request.json();

    // Validações
    if (!userId || !amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    if (amount < 10) {
      return NextResponse.json(
        { error: 'Valor mínimo de saque: R$ 10,00' },
        { status: 400 }
      );
    }

    const result = await walletService.requestWithdrawal(
      userId,
      amount,
      paymentMethod || 'pix',
      pixKey
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Solicitação de saque em processamento'
    });
  } catch (error) {
    console.error('Erro ao processar saque:', error);
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

