// Firebase Messaging Service Worker
// Este arquivo é necessário para receber notificações push em background

importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Configuração do Firebase (mesma do cliente)
const firebaseConfig = {
  apiKey: "AIzaSyA5TyyGQ5WXIlvDzECAHoqB3DPB-EGuXgY",
  authDomain: "ajeki-app.firebaseapp.com",
  projectId: "ajeki-app",
  storageBucket: "ajeki-app.firebasestorage.app",
  messagingSenderId: "719000395762",
  appId: "1:719000395762:web:b5a141d687469a764d556b"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);

// Obter instância do Messaging
const messaging = firebase.messaging();

// Handler para mensagens em background
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Mensagem recebida em background:', payload);
  
  const notificationTitle = payload.notification?.title || 'Nova notificação';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: payload.notification?.icon || '/icon-192x192.png',
    badge: '/icon-96x96.png',
    data: payload.data || {},
    tag: payload.data?.notificationId || 'default',
    requireInteraction: payload.data?.priority === 'high',
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handler para cliques em notificações
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notificação clicada:', event);
  
  event.notification.close();

  const data = event.notification.data || {};
  const urlToOpen = data.click_action || data.link || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Verificar se já existe uma janela aberta
        for (const client of clientList) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Abrir nova janela
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});



