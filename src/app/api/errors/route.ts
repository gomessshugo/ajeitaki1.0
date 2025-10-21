import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/services/logger';

export async function POST(request: NextRequest) {
  try {
    const errorReport = await request.json();
    
    // Validar estrutura do erro
    if (!errorReport.error || !errorReport.timestamp) {
      return NextResponse.json(
        { error: 'Estrutura de erro inválida' },
        { status: 400 }
      );
    }
    
    // Log do erro
    logger.error('Erro reportado pela aplicação', {
      error: errorReport.error.message,
      stack: errorReport.error.stack,
      context: errorReport.context,
      userId: errorReport.userId,
      component: errorReport.component,
      action: errorReport.action,
    });
    
    // Em produção, enviar para serviços de monitoramento de erros
    // como Sentry, Bugsnag, Rollbar, etc.
    
    return NextResponse.json({ 
      success: true,
      errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    });
  } catch (error) {
    console.error('Erro ao processar relatório de erro:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
