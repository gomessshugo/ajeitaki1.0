/**
 * 🔥 FIREBASE ADMIN SDK - AJEITAKI
 * 
 * Inicialização do Firebase Admin SDK para operações server-side
 * Usado para enviar notificações push, gerenciar usuários, etc.
 */

import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;
let adminMessaging: Messaging | null = null;
let adminFirestore: Firestore | null = null;

/**
 * Inicializar Firebase Admin SDK
 */
export function getAdminApp(): App {
  if (adminApp) {
    return adminApp;
  }

  // Verificar se já existe uma instância
  const existingApps = getApps();
  if (existingApps.length > 0) {
    adminApp = existingApps[0];
    return adminApp;
  }

  // Tentar inicializar com service account (produção)
  try {
    // Primeiro, tentar ler de arquivo (mais seguro)
    try {
      const fs = require('fs');
      const path = require('path');
      const serviceAccountPath = path.join(process.cwd(), 'firebase-service-account.json');
      
      if (fs.existsSync(serviceAccountPath)) {
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
        adminApp = initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ajeki-app',
        });
        console.log('✅ Firebase Admin inicializado com Service Account (arquivo)');
        return adminApp;
      }
    } catch (fileError) {
      // Ignorar erro de arquivo, tentar variável de ambiente
    }

    // Se não houver arquivo, tentar variável de ambiente
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    
    if (serviceAccountKey) {
      // Se houver chave JSON como string, parsear
      // Pode estar como string JSON ou já como objeto
      let serviceAccount;
      try {
        // Primeiro, tentar parsear direto
        serviceAccount = JSON.parse(serviceAccountKey);
      } catch (parseError) {
        // Se falhar, tentar substituir \\n por \n
        try {
          serviceAccount = JSON.parse(serviceAccountKey.replace(/\\n/g, '\n'));
        } catch (parseError2) {
          throw new Error('Não foi possível parsear FIREBASE_SERVICE_ACCOUNT_KEY');
        }
      }
      
      adminApp = initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ajeki-app',
      });
      console.log('✅ Firebase Admin inicializado com Service Account (variável de ambiente)');
      return adminApp;
    }
  } catch (error) {
    console.warn('⚠️ Não foi possível inicializar com Service Account:', error);
    console.warn('⚠️ Detalhes do erro:', error instanceof Error ? error.message : error);
  }

  // Fallback: inicializar sem credenciais (usando Application Default Credentials)
  // Isso funciona no Firebase Functions, Cloud Run, etc.
  try {
    adminApp = initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ajeki-app',
    });
    console.log('✅ Firebase Admin inicializado (Application Default Credentials)');
    return adminApp;
  } catch (error) {
    console.error('❌ Erro ao inicializar Firebase Admin:', error);
    throw new Error('Não foi possível inicializar Firebase Admin SDK');
  }
}

/**
 * Obter instância do Firebase Admin Messaging
 */
export function getAdminMessaging(): Messaging {
  if (adminMessaging) {
    return adminMessaging;
  }

  const app = getAdminApp();
  adminMessaging = getMessaging(app);
  return adminMessaging;
}

/**
 * Obter instância do Firebase Admin Firestore
 */
export function getAdminFirestore(): Firestore {
  if (adminFirestore) {
    return adminFirestore;
  }

  const app = getAdminApp();
  adminFirestore = getFirestore(app);
  return adminFirestore;
}

