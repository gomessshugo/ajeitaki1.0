import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/services/logger';

export async function POST(request: NextRequest) {
  try {
    const logEntry = await request.json();
    
    // Validar estrutura do log
    if (!logEntry.level || !logEntry.message || !logEntry.timestamp) {
      return NextResponse.json(
        { error: 'Estrutura de log inválida' },
        { status: 400 }
      );
    }
    
    // Processar log (salvar em banco, enviar para serviço externo, etc.)
    console.log(`[${logEntry.level.toUpperCase()}] ${logEntry.message}`, logEntry.context);
    
    // Em produção, você pode enviar para serviços como:
    // - Sentry
    // - LogRocket
    // - DataDog
    // - New Relic
    // - CloudWatch
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro ao processar log:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
