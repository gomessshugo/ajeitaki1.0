// Service Worker para cache offline e otimização de performance
const CACHE_NAME = 'ajeitaki-v1';
const STATIC_CACHE = 'ajeitaki-static-v1';
const DYNAMIC_CACHE = 'ajeitaki-dynamic-v1';

// Recursos estáticos para cache
const STATIC_ASSETS = [
  '/',
  '/dashboard',
  '/search',
  '/manifest.json',
  '/offline.html',
  // Adicione outros recursos estáticos importantes
];

// Recursos dinâmicos que devem ser cachados
const DYNAMIC_PATTERNS = [
  /^https:\/\/firestore\.googleapis\.com/,
  /^https:\/\/fonts\.googleapis\.com/,
  /^https:\/\/fonts\.gstatic\.com/,
];

// Instalar Service Worker
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Cache estático aberto');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        return caches.open(DYNAMIC_CACHE);
      })
      .then(() => {
        console.log('[SW] Caches inicializados');
        return self.skipWaiting();
      })
  );
});

// Ativar Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] Ativando Service Worker');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('[SW] Removendo cache antigo:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        return self.clients.claim();
      })
  );
});

// Interceptar requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar requests que não são GET
  if (request.method !== 'GET') {
    return;
  }

  // Ignorar requests para APIs externas que não queremos cachear
  if (url.origin !== self.location.origin && !shouldCacheDynamic(request.url)) {
    return;
  }

  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        // Se encontrou no cache, retornar
        if (cachedResponse) {
          // Para recursos estáticos, usar cache first
          if (STATIC_ASSETS.some(asset => request.url.includes(asset))) {
            return cachedResponse;
          }
          
          // Para recursos dinâmicos, usar stale-while-revalidate
          fetchAndCache(request);
          return cachedResponse;
        }

        // Se não encontrou no cache, buscar na rede
        return fetchAndCache(request);
      })
      .catch(() => {
        // Se falhou, tentar servir página offline para navegação
        if (request.destination === 'document') {
          return caches.match('/offline.html');
        }
        
        // Para outros recursos, retornar erro
        return new Response('Recurso não disponível offline', {
          status: 503,
          statusText: 'Service Unavailable'
        });
      })
  );
});

// Função para buscar e cachear recursos
async function fetchAndCache(request) {
  try {
    const response = await fetch(request);
    
    // Só cachear respostas válidas
    if (response.status === 200) {
      const cache = await caches.open(
        STATIC_ASSETS.some(asset => request.url.includes(asset))
          ? STATIC_CACHE
          : DYNAMIC_CACHE
      );
      
      // Clonar resposta antes de cachear
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.error('[SW] Erro ao buscar recurso:', error);
    throw error;
  }
}

// Verificar se deve cachear recurso dinâmico
function shouldCacheDynamic(url) {
  return DYNAMIC_PATTERNS.some(pattern => pattern.test(url));
}

// Lidar com atualizações do app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Sincronização em background (para quando voltar online)
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  // Implementar sincronização de dados pendentes
  console.log('[SW] Executando sincronização em background');
  
  try {
    // Exemplo: sincronizar dados pendentes quando voltar online
    const pendingData = await getPendingData();
    
    for (const data of pendingData) {
      await syncData(data);
    }
    
    await clearPendingData();
  } catch (error) {
    console.error('[SW] Erro na sincronização:', error);
  }
}

// Funções auxiliares para sincronização (implementar conforme necessário)
async function getPendingData() {
  // Recuperar dados pendentes do IndexedDB ou localStorage
  return [];
}

async function syncData(data) {
  // Sincronizar dados com o servidor
  return fetch('/api/sync', {
    method: 'POST',
    body: JSON.stringify(data),
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

async function clearPendingData() {
  // Limpar dados sincronizados
  console.log('[SW] Dados sincronizados e limpos');
}

// Gerenciar notificações push
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    
    const options = {
      body: data.body,
      icon: '/icon-192x192.png',
      badge: '/icon-96x96.png',
      data: data.data,
      actions: data.actions || [],
      tag: data.tag || 'default',
      requireInteraction: data.requireInteraction || false,
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Lidar com cliques em notificações
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const action = event.action;
  const data = event.notification.data || {};

  event.waitUntil(
    clients.openWindow(data.url || '/')
      .then((client) => {
        if (client && action) {
          // Enviar ação para o cliente
          client.postMessage({
            type: 'NOTIFICATION_ACTION',
            action,
            data
          });
        }
      })
  );
});
