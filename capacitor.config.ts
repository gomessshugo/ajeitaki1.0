import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ajeitaki.app',
  appName: 'AjeitaKi',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    // Remover hostname para desenvolvimento local
    // hostname: 'app.ajeitaki.com',
    allowNavigation: [
      'https://firestore.googleapis.com',
      'https://firebase.googleapis.com',
      'https://*.googleapis.com',
      'https://*.firebaseapp.com',
      'https://*.firebaseio.com',
      'https://identitytoolkit.googleapis.com',
      'https://securetoken.googleapis.com',
      'https://www.googleapis.com',
      'https://*.google.com',
      'http://localhost:*',
      'http://127.0.0.1:*'
    ]
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0, // Não esconder automaticamente
      launchAutoHide: false, // Controlar manualmente
      backgroundColor: '#000000',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: true,
      iosSpinnerStyle: 'small',
      spinnerColor: '#FF6B35',
      splashFullScreen: true,
      splashImmersive: true
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#000000'
    },
        Keyboard: {
          resize: 'body' as any,
          style: 'dark' as any,
          resizeOnFullScreen: true
        },
    Camera: {
      permissions: {
        camera: 'AjeitaKi precisa de acesso à câmera para tirar fotos dos serviços.',
        photos: 'AjeitaKi precisa de acesso às fotos para anexar imagens aos pedidos.'
      }
    },
    Geolocation: {
      permissions: {
        location: 'AjeitaKi precisa de acesso à localização para encontrar profissionais próximos.'
      }
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert']
    }
  }
};

export default config;
