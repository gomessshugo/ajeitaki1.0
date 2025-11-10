'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Capacitor } from '@capacitor/core';
import {
  requestNotificationPermission,
  saveFCMToken,
  removeFCMToken,
  onForegroundMessage,
  setupCapacitorPushNotifications,
} from '@/services/pushNotifications';

export function PushNotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const initializePushNotifications = async () => {
      try {
        // Verificar se está no Capacitor (mobile)
        const isCapacitor = Capacitor.isNativePlatform();

        if (isCapacitor) {
          // Configurar Capacitor Push Notifications
          await setupCapacitorPushNotifications(
            async (token) => {
              // Salvar token quando recebido
              await saveFCMToken(user.uid, token);
            },
            (notification) => {
              // Mostrar notificação quando recebida
              console.log('📨 Notificação recebida no mobile:', notification);
              // Aqui você pode mostrar um toast ou atualizar UI
            }
          );
        } else {
          // No browser, usar Firebase Messaging
          const token = await requestNotificationPermission();
          
          if (token && token !== 'capacitor_token') {
            // Salvar token no Firestore
            await saveFCMToken(user.uid, token);
          }

          // Configurar listener para mensagens em foreground
          const unsubscribe = onForegroundMessage((payload) => {
            console.log('📨 Notificação recebida em foreground:', payload);
            
            // Mostrar notificação do navegador
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(payload.title, {
                body: payload.body,
                icon: payload.icon || '/icon-144x144.png',
                image: payload.image,
                data: payload.data,
              });
            }
          });

          return () => {
            if (unsubscribe) {
              unsubscribe();
            }
          };
        }
      } catch (error) {
        console.error('❌ Erro ao inicializar push notifications:', error);
      }
    };

    initializePushNotifications();

    // Cleanup: remover token quando usuário fizer logout
    return () => {
      if (user) {
        removeFCMToken(user.uid).catch(console.error);
      }
    };
  }, [user]);

  return <>{children}</>;
}

