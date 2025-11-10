const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, serverTimestamp } = require('firebase/firestore');

// Configuração do Firebase
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBvQvQvQvQvQvQvQvQvQvQvQvQvQvQvQ",
  authDomain: "ajeki-app.firebaseapp.com",
  projectId: "ajeki-app",
  storageBucket: "ajeki-app.appspot.com",
  messagingSenderId: "719000395762",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:719000395762:web:1234567890abcdef"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function createTestOrder() {
  try {
    console.log('🔨 Criando pedido de teste...');
    
    const testOrder = {
      title: 'Reparo de Torneira',
      description: 'Preciso de um encanador para reparar uma torneira que está vazando na cozinha.',
      category: 'Encanamento',
      budget: 150,
      urgency: 'Média',
      status: 'open',
      clientId: 'test-client-123',
      clientName: 'João Silva',
      clientEmail: 'joao@teste.com',
      clientPhone: '(11) 99999-9999',
      address: {
        street: 'Rua das Flores, 123',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
        cep: '01234-567'
      },
      images: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    const docRef = await addDoc(collection(db, 'service_requests'), testOrder);
    console.log('✅ Pedido de teste criado com ID:', docRef.id);
    console.log('🔗 URL para testar: http://localhost:3000/pedidos/' + docRef.id);
    
  } catch (error) {
    console.error('❌ Erro ao criar pedido de teste:', error);
  }
}

createTestOrder();

