'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export default function AdminLoginDebug() {
  const [email, setEmail] = useState('admin@ajeitaki.com');
  const [password, setPassword] = useState('admin123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  const createAdminUser = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      // Criar usuário admin
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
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

      setSuccess('Usuário admin criado com sucesso!');
      
    } catch (error: any) {
      console.error('Erro ao criar admin:', error);
      setError(`Erro ao criar admin: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      setSuccess(`Login realizado! UID: ${user.uid}`);
      
      // Aguardar um pouco e redirecionar
      setTimeout(() => {
        router.push('/admin');
      }, 2000);
      
    } catch (error: any) {
      console.error('Erro no login:', error);
      setError(`Erro no login: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-xl p-8 w-full max-w-md border border-gray-700">
        <h1 className="text-2xl font-bold text-white mb-6 text-center">
          Admin Login - Debug
        </h1>

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 mb-4">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-500/20 border border-green-500 rounded-lg p-3 mb-4">
            <p className="text-green-300 text-sm">{success}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-gray-300 text-sm mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 text-sm mb-2">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white font-medium py-3 rounded-lg transition-colors"
          >
            {loading ? 'Fazendo Login...' : 'Fazer Login'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-700">
          <button
            onClick={createAdminUser}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-medium py-3 rounded-lg transition-colors"
          >
            {loading ? 'Criando...' : 'Criar Usuário Admin'}
          </button>
        </div>

        <div className="mt-4 text-center">
          <p className="text-gray-400 text-sm">
            Email padrão: admin@ajeitaki.com<br/>
            Senha padrão: admin123456
          </p>
        </div>
      </div>
    </div>
  );
}
