import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  initializeAuth, 
  indexedDBLocalPersistence, 
  browserLocalPersistence, 
  setPersistence 
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { firebaseConfig } from './firebase-config';

// Verificar se já existe uma instância do app
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Log sempre para debug (especialmente importante no mobile)
console.log('🔥 Firebase Config Check:', {
  apiKey: firebaseConfig.apiKey ? (firebaseConfig.apiKey.substring(0, 10) + '...') : '❌ Ausente',
  authDomain: firebaseConfig.authDomain || '❌ Ausente',
  projectId: firebaseConfig.projectId || '❌ Ausente',
  storageBucket: firebaseConfig.storageBucket || '❌ Ausente',
  messagingSenderId: firebaseConfig.messagingSenderId || '❌ Ausente',
  appId: firebaseConfig.appId ? (firebaseConfig.appId.substring(0, 20) + '...') : '❌ Ausente',
  nodeEnv: process.env.NODE_ENV,
  hasApiKey: !!firebaseConfig.apiKey,
  apiKeyLength: firebaseConfig.apiKey?.length || 0
});

// Verificar se todas as variáveis estão configuradas
const missingVars = [];
if (!firebaseConfig.apiKey) missingVars.push('NEXT_PUBLIC_FIREBASE_API_KEY');
if (!firebaseConfig.authDomain) missingVars.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
if (!firebaseConfig.projectId) missingVars.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
if (!firebaseConfig.storageBucket) missingVars.push('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET');
if (!firebaseConfig.messagingSenderId) missingVars.push('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID');
if (!firebaseConfig.appId) missingVars.push('NEXT_PUBLIC_FIREBASE_APP_ID');

if (missingVars.length > 0) {
  console.error('❌ Variáveis de ambiente do Firebase faltando:', missingVars);
  console.error('⚠️ Certifique-se de que o arquivo .env.local existe e tem todas as variáveis NEXT_PUBLIC_FIREBASE_*');
}

let authInstance;

const isBrowser = typeof window !== 'undefined';
const isCapacitor = isBrowser ? ((window as any).Capacitor?.isNativePlatform?.() ?? false) : false;

if (isBrowser && isCapacitor) {
  try {
    authInstance = initializeAuth(app, {
      persistence: indexedDBLocalPersistence
    });
    console.log('📱 Firebase Auth inicializado com IndexedDB (Capacitor)');
  } catch (error) {
    console.warn('⚠️ Falha ao inicializar Auth com IndexedDB, aplicando fallback.', error);
    authInstance = getAuth(app);
  }
} else {
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db = getFirestore(app);
// Forçar o uso do bucket correto (ajeki-app.firebasestorage.app)
// O Firebase pode estar usando o bucket padrão se não especificarmos explicitamente
export const storage = getStorage(app, firebaseConfig.storageBucket);

// Configurar Auth para funcionar no mobile
if (isBrowser) {
  if (isCapacitor) {
    console.log('📱 Configurando Firebase Auth para Capacitor...');
    auth.settings.appVerificationDisabledForTesting = false;
  } else {
    setPersistence(auth, browserLocalPersistence).catch((error) => {
      console.warn('⚠️ Não foi possível definir browserLocalPersistence:', error);
    });
  }
}

export default app;
