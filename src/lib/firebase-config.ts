// Configuração do Firebase
// IMPORTANTE: O Next.js substitui process.env.NEXT_PUBLIC_* em build time
// Use process.env diretamente para que o Next.js faça a substituição corretamente
// Valores hardcoded como fallback (valores reais do Firebase)

const FALLBACK_CONFIG = {
  apiKey: 'AIzaSyA5TyyGQ5WXIlvDzECAHoqB3DPB-EGuXgY',
  authDomain: 'ajeki-app.firebaseapp.com',
  projectId: 'ajeki-app',
  storageBucket: 'ajeki-app.firebasestorage.app', // Bucket correto do Firebase Storage
  messagingSenderId: '719000395762',
  appId: '1:719000395762:web:b5a141d687469a764d556b'
} as const;

const sanitizeEnvValue = (value: string | undefined | null, fallback: string) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();

    if (trimmed.length > 0 && trimmed !== 'undefined' && trimmed !== 'null') {
      return trimmed;
    }
  }

  return fallback;
};

// Log para debug - verificar qual valor está sendo usado
const envStorageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
console.log('🔍 Debug Storage Bucket:', {
  envValue: envStorageBucket,
  fallback: FALLBACK_CONFIG.storageBucket,
  willUse: envStorageBucket && envStorageBucket.trim() && envStorageBucket !== 'undefined' && envStorageBucket !== 'null' 
    ? envStorageBucket.trim() 
    : FALLBACK_CONFIG.storageBucket
});

export const firebaseConfig = {
  apiKey: sanitizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY, FALLBACK_CONFIG.apiKey),
  authDomain: sanitizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, FALLBACK_CONFIG.authDomain),
  projectId: sanitizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, FALLBACK_CONFIG.projectId),
  // Forçar o uso do bucket correto - sempre usar firebasestorage.app
  storageBucket: 'ajeki-app.firebasestorage.app', // Forçado para garantir que use o bucket correto
  messagingSenderId: sanitizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, FALLBACK_CONFIG.messagingSenderId),
  appId: sanitizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, FALLBACK_CONFIG.appId)
};

export const fallbackFirebaseConfig = FALLBACK_CONFIG;

