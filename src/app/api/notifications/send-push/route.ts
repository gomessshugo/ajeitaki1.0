import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { getAdminMessaging } from '@/lib/firebase-admin';

/**
 * API Route para enviar notificação push
 * 
 * Usa Firebase Admin SDK para enviar notificações reais via FCM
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

    if (!fcmToken || fcmToken === 'capacitor_token') {
      // Se for token do Capacitor, não enviar via FCM (será enviado pelo Capacitor)
      console.log('📱 Token do Capacitor detectado, notificação será enviada pelo Capacitor');
      return NextResponse.json({
        success: true,
        message: 'Notificação será enviada pelo Capacitor',
      });
    }

    // 🔥 ENVIAR NOTIFICAÇÃO REAL VIA FIREBASE ADMIN SDK
    try {
      const messaging = getAdminMessaging();
      
      const message = {
        token: fcmToken,
        notification: {
          title: notification.title,
          body: notification.body,
          ...(notification.icon && { imageUrl: notification.icon }),
        },
        data: {
          ...(notification.data || {}),
          click_action: notification.click_action || '',
        },
        webpush: {
          fcmOptions: {
            link: notification.click_action || '/',
          },
        },
        android: {
          priority: 'high' as const,
          notification: {
            sound: 'default',
            channelId: 'default',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await messaging.send(message);
      
      console.log('✅ Notificação push enviada com sucesso:', {
        userId,
        messageId: response,
        notification: {
          title: notification.title,
          body: notification.body,
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Notificação enviada com sucesso',
        messageId: response,
      });
    } catch (fcmError: any) {
      console.error('❌ Erro ao enviar via FCM:', fcmError);
      
      // Se o erro for de token inválido, remover o token
      if (fcmError.code === 'messaging/invalid-registration-token' || 
          fcmError.code === 'messaging/registration-token-not-registered') {
        // Remover token inválido do Firestore
        try {
          const { deleteDoc } = await import('firebase/firestore');
          await deleteDoc(doc(db, 'fcm_tokens', userId));
          console.log('🗑️ Token inválido removido do Firestore');
        } catch (deleteError) {
          console.error('❌ Erro ao remover token inválido:', deleteError);
        }
      }

      // Retornar erro, mas não falhar completamente
      return NextResponse.json({
        success: false,
        error: fcmError.message || 'Erro ao enviar notificação',
        code: fcmError.code,
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('❌ Erro ao processar solicitação de notificação push:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

