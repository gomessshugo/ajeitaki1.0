import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Métricas simuladas para o dashboard
    const dashboardMetrics = {
      users: {
        activeUsers: 1250,
        newUsers: 89,
        returningUsers: 1161,
        sessionDuration: 420000, // 7 minutos em ms
        bounceRate: 0.32,
      },
      services: {
        totalRequests: 3456,
        completedServices: 2987,
        averageCompletionTime: 2.5 * 24 * 60 * 60 * 1000, // 2.5 dias em ms
        averageRating: 4.3,
        topCategories: [
          { category: 'Limpeza', count: 1234 },
          { category: 'Elétrica', count: 987 },
          { category: 'Encanamento', count: 756 },
          { category: 'Pintura', count: 479 },
          { category: 'Jardinagem', count: 234 },
        ],
        revenueMetrics: {
          totalRevenue: 125690.50,
          platformFee: 12569.05,
          averageOrderValue: 180.75,
        },
      },
      performance: {
        pageLoadTime: 1250,
        firstContentfulPaint: 800,
        largestContentfulPaint: 1100,
        cumulativeLayoutShift: 0.05,
        firstInputDelay: 45,
      },
      trends: {
        userGrowth: [
          { month: 'Jan', users: 800 },
          { month: 'Fev', users: 950 },
          { month: 'Mar', users: 1100 },
          { month: 'Abr', users: 1250 },
        ],
        revenueGrowth: [
          { month: 'Jan', revenue: 85000 },
          { month: 'Fev', revenue: 95000 },
          { month: 'Mar', revenue: 110000 },
          { month: 'Abr', revenue: 125690 },
        ],
        serviceRequests: [
          { month: 'Jan', requests: 2100 },
          { month: 'Fev', requests: 2400 },
          { month: 'Mar', requests: 2900 },
          { month: 'Abr', requests: 3456 },
        ],
      },
      timestamp: new Date().toISOString(),
    };
    
    return NextResponse.json(dashboardMetrics);
  } catch (error) {
    console.error('Erro ao buscar métricas do dashboard:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
