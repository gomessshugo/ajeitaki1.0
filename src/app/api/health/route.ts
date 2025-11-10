import { NextRequest, NextResponse } from 'next/server';
import { healthMonitor } from '@/services/health';

export const dynamic = 'force-static';
export const revalidate = false;

export async function GET() {
  try {
    const health = await healthMonitor.runAllChecks();
    
    const statusCode = health.overall === 'healthy' ? 200 : 
                      health.overall === 'degraded' ? 200 : 503;
    
    return NextResponse.json(health, { status: statusCode });
  } catch (error) {
    return NextResponse.json(
      {
        overall: 'unhealthy',
        error: 'Erro ao executar health checks',
        timestamp: new Date(),
      },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const health = await request.json();
    
    // Aqui você pode processar e armazenar os dados de health
    // Por exemplo, enviar para um sistema de monitoramento externo
    console.log('Health report received:', {
      overall: health.overall,
      timestamp: health.timestamp,
      services: health.services.map((s: any) => ({
        name: s.service,
        status: s.status,
        responseTime: s.responseTime,
      })),
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Erro ao processar health report' },
      { status: 400 }
    );
  }
}
