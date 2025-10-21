// Script simples para criar usuário admin
const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

const config = {
  apiKey: "AIzaSyBvQvQvQvQvQvQvQvQvQvQvQvQvQvQvQvQ",
  authDomain: "ajeki-app.firebaseapp.com",
  projectId: "ajeki-app",
  storageBucket: "ajeki-app.appspot.com",
  messagingSenderId: "719000395762",
  appId: "1:719000395762:web:ajeki-app"
};

const createAdminUser = async () => {
  try {
    const app = initializeApp(config);
    const auth = getAuth(app);
    const db = getFirestore(app);

    // Criar usuário admin
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      'admin@ajeitaki.com', 
      'admin123456'
    );
    
    const user = userCredential.user;

    // Adicionar dados admin no Firestore
    await setDoc(doc(db, 'users', user.uid), {
      name: 'Administrador AjeitaKi',
      email: 'admin@ajeitaki.com',
      type: 'admin',
      role: 'admin',
      createdAt: new Date(),
      verified: true,
      status: 'active'
    });

    console.log('✅ Usuário admin criado com sucesso!');
    console.log('📧 Email: admin@ajeitaki.com');
    console.log('🔑 Senha: admin123456');
    
  } catch (error) {
    console.error('❌ Erro ao criar usuário admin:', error.message);
  }
};

createAdminUser();
