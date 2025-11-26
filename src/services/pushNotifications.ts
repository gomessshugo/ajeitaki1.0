/**
 * 🔔 SERVIÇO DE PUSH NOTIFICATIONS - AJEITAKI
 * 
 * Sistema de notificações push usando Firebase Cloud Messaging (FCM)
 * Suporta notificações nativas para iOS e Android
 */

import { getMessaging, getToken, onMessage, Messaging } from 'firebase/messaging';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { firebaseConfig } from '@/lib/firebase-config';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  image?: string;
  data?: Record<string, any>;
  click_action?: string;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Inicializar Firebase Messaging
 */
export function getFirebaseMessaging(): Messaging | null {
  try {
    // Verificar se está no browser
    if (typeof window === 'undefined') {
      return null;
    }

    // Verificar se o navegador suporta Service Worker
    if (!('serviceWorker' in navigator)) {
      console.warn('⚠️ Service Worker não suportado');
      return null;
    }

    // Verificar se está no Capacitor (mobile)
    const isCapacitor = (window as any).Capacitor?.isNativePlatform?.();
    if (isCapacitor) {
      // No Capacitor, usar Capacitor Push Notifications
      console.log('📱 Usando Capacitor Push Notifications');
      return null;
    }

    // Inicializar app Firebase
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

    // Inicializar Messaging
    const messaging = getMessaging(app);
    return messaging;
  } catch (error) {
    console.error('❌ Erro ao inicializar Firebase Messaging:', error);
    return null;
  }
}

/**
 * Solicitar permissão e obter token FCM
 */
export async function requestNotificationPermission(): Promise<string | null> {
  try {
    // Verificar se está no browser
    if (typeof window === 'undefined') {
      return null;
    }

    // Verificar se está no Capacitor
    const isCapacitor = (window as any).Capacitor?.isNativePlatform?.();
    if (isCapacitor) {
      // No Capacitor, usar Capacitor Push Notifications
      const { PushNotifications } = await import('@capacitor/push-notifications');
      
      // Solicitar permissão
      const permResult = await PushNotifications.requestPermissions();
      if (permResult.receive === 'granted') {
        // Registrar para receber notificações
        await PushNotifications.register();
        
        // Obter token (será recebido via evento)
        return 'capacitor_token';
      }
      return null;
    }

    // No browser, usar Firebase Messaging
    const messaging = getFirebaseMessaging();
    if (!messaging) {
      return null;
    }

    // Solicitar permissão
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('⚠️ Permissão de notificação negada');
      return null;
    }

    // Registrar service worker do Firebase Messaging
    try {
      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
        scope: '/',
      });
      console.log('✅ Firebase Messaging Service Worker registrado');
    } catch (swError) {
      console.warn('⚠️ Erro ao registrar Firebase Messaging Service Worker:', swError);
    }

    // Obter token FCM
    // VAPID key deve ser configurada no Firebase Console
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '';
    
    if (!vapidKey) {
      console.warn('⚠️ VAPID key não configurada - notificações push podem não funcionar');
      // Continuar mesmo sem VAPID key (pode funcionar em alguns casos)
    }

    const token = await getToken(messaging, vapidKey ? { vapidKey } : undefined);
    
    if (token) {
      console.log('✅ Token FCM obtido:', token.substring(0, 20) + '...');
      return token;
    } else {
      console.warn('⚠️ Não foi possível obter token FCM');
      return null;
    }
  } catch (error) {
    console.error('❌ Erro ao solicitar permissão de notificação:', error);
    return null;
  }
}

/**
 * Salvar token FCM no Firestore
 */
export async function saveFCMToken(userId: string, token: string): Promise<void> {
  try {
    const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase');

    await setDoc(doc(db, 'fcm_tokens', userId), {
      token,
      userId,
      platform: typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.() 
        ? (window as any).Capacitor.getPlatform() 
        : 'web',
      updatedAt: serverTimestamp(),
    }, { merge: true });

    console.log('✅ Token FCM salvo no Firestore');
  } catch (error) {
    console.error('❌ Erro ao salvar token FCM:', error);
    throw error;
  }
}

/**
 * Remover token FCM
 */
export async function removeFCMToken(userId: string): Promise<void> {
  try {
    const { doc, deleteDoc } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase');

    await deleteDoc(doc(db, 'fcm_tokens', userId));
    console.log('✅ Token FCM removido');
  } catch (error) {
    console.error('❌ Erro ao remover token FCM:', error);
    throw error;
  }
}

/**
 * Ouvir mensagens em foreground (quando app está aberto)
 */
export function onForegroundMessage(
  callback: (payload: PushNotificationPayload) => void
): (() => void) | null {
  try {
    const messaging = getFirebaseMessaging();
    if (!messaging) {
      return null;
    }

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('📨 Mensagem recebida em foreground:', payload);
      
      callback({
        title: payload.notification?.title || 'Nova notificação',
        body: payload.notification?.body || '',
        icon: payload.notification?.icon,
        image: payload.notification?.image,
        data: payload.data as Record<string, any>,
      });
    });

    return unsubscribe;
  } catch (error) {
    console.error('❌ Erro ao configurar listener de mensagens:', error);
    return null;
  }
}

/**
 * Enviar notificação push (via API route)
 */
export async function sendPushNotification(
  userId: string,
  notification: PushNotificationPayload
): Promise<void> {
  try {
    const response = await fetch('/api/notifications/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        notification,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao enviar notificação');
    }
  } catch (error) {
    console.error('❌ Erro ao enviar notificação push:', error);
    throw error;
  }
}

/**
 * Configurar listeners do Capacitor (mobile)
 */
export async function setupCapacitorPushNotifications(
  onTokenReceived: (token: string) => void,
  onNotificationReceived: (notification: any) => void
): Promise<void> {
  try {
    if (typeof window === 'undefined') {
      return;
    }

    const isCapacitor = (window as any).Capacitor?.isNativePlatform?.();
    if (!isCapacitor) {
      return;
    }

    const { PushNotifications } = await import('@capacitor/push-notifications');

    // Listener para registro bem-sucedido
    PushNotifications.addListener('registration', (token) => {
      console.log('✅ Token de push recebido:', token.value);
      onTokenReceived(token.value);
    });

    // Listener para erros de registro
    PushNotifications.addListener('registrationError', (error) => {
      console.error('❌ Erro ao registrar push notifications:', error);
    });

    // Listener para notificações recebidas
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('📨 Notificação recebida:', notification);
      onNotificationReceived(notification);
    });

    // Listener para quando usuário toca na notificação
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('👆 Notificação tocada:', action);
      onNotificationReceived(action.notification);
    });

    console.log('✅ Listeners do Capacitor configurados');
  } catch (error) {
    console.error('❌ Erro ao configurar Capacitor push notifications:', error);
  }
}

