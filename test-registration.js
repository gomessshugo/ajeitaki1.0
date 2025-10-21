// Script de teste para verificar registro profissional
require('dotenv').config({ path: '.env.local' });
console.log('Testando configuração do Firebase...');

// Verificar se as variáveis de ambiente estão definidas
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

console.log('Configuração Firebase:', config);

Object.keys(config).forEach(key => {
  if (!config[key]) {
    console.error(`❌ Variável ${key} não está definida`);
  } else {
    console.log(`✅ ${key}: ${config[key].substring(0, 10)}...`);
  }
});
