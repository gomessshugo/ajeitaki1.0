import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

/**
 * API Route para enviar notificação push
 * 
 * Por enquanto simula o envio
 * TODO: Integrar com Firebase Admin SDK para enviar notificações reais
 */
export async function POST(request: NextRequest) {
  try {
    const { userId, notification } = await request.json();

    if (!userId || !notification) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    // Buscar token FCM do usuário
    const tokenDoc = await getDoc(doc(db, 'fcm_tokens', userId));

    if (!tokenDoc.exists()) {
      return NextResponse.json(
        { error: 'Token FCM não encontrado para este usuário' },
        { status: 404 }
      );
    }

    const tokenData = tokenDoc.data();
    const fcmToken = tokenData.token;

    // 🔥 POR ENQUANTO: SIMULAR ENVIO
    // TODO: Integrar com Firebase Admin SDK
    // const admin = require('firebase-admin');
    // await admin.messaging().send({
    //   token: fcmToken,
    //   notification: {
    //     title: notification.title,
    //     body: notification.body,
    //   },
    //   data: notification.data || {},
    // });

    console.log('📨 Simulando envio de notificação push:', {
      userId,
      token: fcmToken.substring(0, 20) + '...',
      notification,
    });

    return NextResponse.json({
      success: true,
      message: 'Notificação enviada (simulado)',
    });
  } catch (error: any) {
    console.error('Erro ao enviar notificação push:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

