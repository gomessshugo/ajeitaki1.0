// Script para criar usuário admin no Firebase
// Execute este código no console do navegador na página de admin login

const createAdminUser = async () => {
  try {
    // Import necessário (já deve estar disponível na página)
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const { doc, setDoc } = await import('firebase/firestore');
    const { auth, db } = await import('@/lib/firebase');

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

    console.log('Usuário admin criado com sucesso!');
    console.log('Email: admin@ajeitaki.com');
    console.log('Senha: admin123456');
    
  } catch (error) {
    console.error('Erro ao criar usuário admin:', error);
  }
};

// Executar a função
createAdminUser();
