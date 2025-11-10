'use client';

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard } from '@capacitor/keyboard';
import { App } from '@capacitor/app';

export function CapacitorProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Verificar se está rodando no Capacitor
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    const initCapacitor = async () => {
      try {
        console.log('🚀 Inicializando Capacitor...');
        
        // Configurar Status Bar
        if (Capacitor.getPlatform() === 'ios') {
          await StatusBar.setStyle({ style: Style.Dark });
          await StatusBar.setBackgroundColor({ color: '#000000' });
          console.log('✅ Status Bar configurada (iOS)');
        } else if (Capacitor.getPlatform() === 'android') {
          await StatusBar.setStyle({ style: Style.Dark });
          await StatusBar.setBackgroundColor({ color: '#000000' });
          console.log('✅ Status Bar configurada (Android)');
        }

        // Esconder Splash Screen após o app carregar completamente
        // Aguardar um pouco mais para garantir que tudo carregou
        const hideSplash = async () => {
          try {
            // Aguardar o DOM estar pronto
            if (document.readyState === 'complete') {
              await SplashScreen.hide();
              console.log('✅ Splash screen escondido');
            } else {
              window.addEventListener('load', async () => {
                await new Promise(resolve => setTimeout(resolve, 1000));
                await SplashScreen.hide();
                console.log('✅ Splash screen escondido (após load)');
              });
            }
          } catch (error) {
            console.log('⚠️ Erro ao esconder splash screen:', error);
          }
        };

        // Esconder após 2 segundos ou quando a página carregar
        setTimeout(hideSplash, 2000);

        // Configurar Keyboard
        Keyboard.setAccessoryBarVisible({ isVisible: true });
        Keyboard.setScroll({ isDisabled: false });
        Keyboard.setResizeMode({ mode: 'body' });

        // Listener para botão voltar do Android
        App.addListener('backButton', ({ canGoBack }) => {
          if (!canGoBack) {
            App.exitApp();
          } else {
            window.history.back();
          }
        });

        // Listener para quando o app volta para foreground
        App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            console.log('App está ativo');
          }
        });

        console.log('✅ Capacitor inicializado com sucesso');
      } catch (error) {
        console.error('❌ Erro ao inicializar Capacitor:', error);
      }
    };

    initCapacitor();

    // Cleanup
    return () => {
      App.removeAllListeners();
    };
  }, []);

  return <>{children}</>;
}

