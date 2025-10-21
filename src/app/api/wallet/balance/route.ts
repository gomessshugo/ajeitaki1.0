import { NextRequest, NextResponse } from 'next/server';
import { walletService } from '@/services/wallet';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId é obrigatório' },
        { status: 400 }
      );
    }

    const balance = await walletService.getBalance(userId);

    return NextResponse.json({
      success: true,
      balance
    });
  } catch (error) {
    console.error('Erro ao obter saldo:', error);
    return NextResponse.json(
      { error: 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

