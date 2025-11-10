const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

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

async function checkOrder() {
  const orderId = 'yXE7mHxCTQFjrO24SUgo';
  
  try {
    console.log('🔍 Verificando pedido:', orderId);
    
    const orderRef = doc(db, 'service_requests', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (orderSnap.exists()) {
      console.log('✅ Pedido encontrado!');
      console.log('📋 Dados do pedido:', orderSnap.data());
    } else {
      console.log('❌ Pedido não encontrado no Firestore');
    }
    
    // Verificar se existem pedidos na coleção
    console.log('\n🔍 Verificando todos os pedidos...');
    const { collection, getDocs } = require('firebase/firestore');
    const ordersRef = collection(db, 'service_requests');
    const ordersSnap = await getDocs(ordersRef);
    
    console.log(`📊 Total de pedidos na coleção: ${ordersSnap.size}`);
    
    if (ordersSnap.size > 0) {
      console.log('\n📋 Lista de pedidos:');
      ordersSnap.forEach((doc) => {
        const data = doc.data();
        console.log(`- ID: ${doc.id}`);
        console.log(`  Título: ${data.title || 'N/A'}`);
        console.log(`  Status: ${data.status || 'N/A'}`);
        console.log(`  Cliente: ${data.clientId || 'N/A'}`);
        console.log('---');
      });
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar pedido:', error);
  }
}

checkOrder();

