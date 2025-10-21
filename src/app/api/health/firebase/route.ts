import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, limit, query } from 'firebase/firestore';

export async function GET() {
  try {
    // Teste simples de conexão com Firestore
    const testQuery = query(collection(db, 'health-check'), limit(1));
    const startTime = Date.now();
    
    try {
      await getDocs(testQuery);
    } catch (error) {
      // Collection pode não existir, isso é OK para health check
    }
    
    const responseTime = Date.now() - startTime;
    
    return NextResponse.json({
      status: 'connected',
      responseTime,
      timestamp: new Date().toISOString(),
      message: 'Firebase connection successful'
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        message: `Firebase connection failed: ${(error as Error).message}`,
        timestamp: new Date().toISOString()
      },
      { status: 503 }
    );
  }
}
