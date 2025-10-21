'use client';

import { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, OAuthProvider, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserPlus } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  // Redirect to unified register
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    const target = type === 'professional' ? '/auth/register?type=professional' : '/auth/register';
    if (window.location.pathname === '/register') {
      window.location.replace(target);
      return null;
    }
  }

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLoading) return;
    
    setIsLoading(true);
    setError('');
    setSuccess('');

    console.log('Iniciando processo de registro...');

    // Validações básicas
    if (!name.trim() || name.trim().length < 2) {
      setError('Nome deve ter pelo menos 2 caracteres.');
      setIsLoading(false);
      return;
    }

    if (!email.trim()) {
      setError('Email é obrigatório.');
      setIsLoading(false);
      return;
    }

    if (!password || password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      setIsLoading(false);
      return;
    }

    try {
      console.log('Criando usuário no Firebase Auth...');
      
      // Criar usuário com email e senha
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      console.log('Usuário criado no Auth:', result.user.uid);
      
      // Atualizar o perfil do usuário com o nome
      await updateProfile(result.user, {
        displayName: name.trim()
      });
      console.log('Perfil atualizado com nome');

      // Salvar dados do usuário no Firestore
      console.log('Salvando dados no Firestore...');
      const userData = {
        name: name.trim(),
        email: result.user.email,
        type: 'client',
        createdAt: new Date(),
        updatedAt: new Date(),
        status: 'active',
        verified: false
      };

      await setDoc(doc(db, 'users', result.user.uid), userData);
      console.log('Dados salvos com sucesso no Firestore');

      setSuccess('Conta criada com sucesso! Redirecionando...');
      
      // Redirecionar após 2 segundos
      setTimeout(() => {
        router.push('/cliente');
      }, 2000);

    } catch (error: any) {
      console.error('Erro no cadastro:', error);
      
      let errorMessage = 'Erro desconhecido ao criar conta.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'Este email já está em uso.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Email inválido.';
          break;
        case 'auth/weak-password':
          errorMessage = 'A senha deve ter pelo menos 6 caracteres.';
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'Cadastro não está habilitado. Entre em contato com o suporte.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Erro de conexão. Verifique sua internet.';
          break;
        default:
          errorMessage = `Erro: ${error.message}`;
      }
      
      setError(errorMessage);
    }
    
    setIsLoading(false);
  };

  const handleGoogleRegister = async () => {
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const provider = new GoogleAuthProvider();
      // Configurações adicionais do provider
      provider.addScope('email');
      provider.addScope('profile');
      
      const result = await signInWithPopup(auth, provider);
      
      if (!result.user.email) {
        setError('Não foi possível obter o email da conta Google.');
        setIsLoading(false);
        return;
      }

      // Salvar dados do usuário no Firestore
      await setDoc(doc(db, 'users', result.user.uid), {
        name: result.user.displayName || 'Usuário Google',
        email: result.user.email,
        type: 'client',
        provider: 'google',
        photoURL: result.user.photoURL || '',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setSuccess('Cadastro realizado com sucesso! Redirecionando...');
      
      // Pequeno delay para mostrar a mensagem de sucesso
      setTimeout(() => {
        router.push('/cliente');
      }, 1500);

    } catch (error: any) {
      console.error('Erro no cadastro com Google:', error);
      
      switch (error.code) {
        case 'auth/popup-closed-by-user':
          setError('Cadastro cancelado pelo usuário.');
          break;
        case 'auth/popup-blocked':
          setError('Pop-up bloqueado. Permita pop-ups e tente novamente.');
          break;
        case 'auth/account-exists-with-different-credential':
          setError('Já existe uma conta com este email usando outro método de login.');
          break;
        default:
          setError('Erro ao cadastrar com Google. Tente novamente.');
      }
    }
    setIsLoading(false);
  };

  const handleAppleRegister = async () => {
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
      
      const result = await signInWithPopup(auth, provider);
      
      if (!result.user.email) {
        setError('Não foi possível obter o email da conta Apple.');
        setIsLoading(false);
        return;
      }

      // Salvar dados do usuário no Firestore
      await setDoc(doc(db, 'users', result.user.uid), {
        name: result.user.displayName || 'Usuário Apple',
        email: result.user.email,
        type: 'client',
        provider: 'apple',
        photoURL: result.user.photoURL || '',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setSuccess('Cadastro realizado com sucesso! Redirecionando...');
      
      // Pequeno delay para mostrar a mensagem de sucesso
      setTimeout(() => {
        router.push('/cliente');
      }, 1500);

    } catch (error: any) {
      console.error('Erro no cadastro com Apple:', error);
      
      switch (error.code) {
        case 'auth/popup-closed-by-user':
          setError('Cadastro cancelado pelo usuário.');
          break;
        case 'auth/popup-blocked':
          setError('Pop-up bloqueado. Permita pop-ups e tente novamente.');
          break;
        case 'auth/account-exists-with-different-credential':
          setError('Já existe uma conta com este email usando outro método de login.');
          break;
        default:
          setError('Erro ao cadastrar com Apple. Tente novamente.');
      }
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl mb-4 shadow-lg">
            <UserPlus className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-4xl font-bold text-gray-900">
            Bem-vindo ao{' '}
            <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
              AjeitaKi
            </span>
          </h2>
          <p className="mt-4 text-base text-gray-600 leading-relaxed">
            Conecte-se com os melhores profissionais da sua região e transforme suas ideias em realidade
          </p>
        </div>
        
        {user && (
          <div className="mt-4 p-4 bg-blue-100 rounded-lg text-center border border-blue-200">
            <p className="text-sm text-blue-800">
              Você já está logado como <strong>{user.email}</strong>
            </p>
            <Link 
              href="/dashboard" 
              className="inline-block mt-2 text-blue-600 hover:text-blue-500 text-sm font-medium underline"
            >
              Ir para Dashboard
            </Link>
          </div>
        )}
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-gray-100 backdrop-blur-sm">
          {/* Mensagens de feedback */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md flex items-center">
              <svg className="h-4 w-4 mr-2 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-md flex items-center">
              <svg className="h-4 w-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {success}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleEmailRegister}>
            {/* Nome Completo */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nome Completo *
              </label>
              <div className="relative">
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Digite seu nome completo"
                  className="appearance-none block w-full px-3 py-3 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
              {name.trim().length > 0 && name.trim().length < 2 && (
                <p className="mt-1 text-xs text-red-600">Nome deve ter pelo menos 2 caracteres</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="appearance-none block w-full px-3 py-3 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Senha */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Senha *
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  className="appearance-none block w-full px-3 py-3 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>
              {password.length > 0 && password.length < 6 && (
                <p className="mt-1 text-xs text-red-600">A senha deve ter pelo menos 6 caracteres</p>
              )}
            </div>

            {/* Botão de Cadastro */}
            <div>
              <button
                type="submit"
                disabled={isLoading || !!success}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Criando conta...
                  </>
                ) : success ? (
                  'Conta criada!'
                ) : (
                  'Criar Conta'
                )}
              </button>
            </div>
          </form>

          {/* Divisor */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500 font-medium">Ou continue com</span>
              </div>
            </div>

            {/* Botões de login social */}
            <div className="mt-6 space-y-3">
              {/* Botão Google */}
              <button
                onClick={handleGoogleRegister}
                disabled={isLoading || !!success}
                className="group relative w-full flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--primary-orange)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Conectando...
                  </>
                ) : (
                  <>
                    <svg className="h-5 w-5 text-red-500 mr-3" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Cadastrar com Google
                  </>
                )}
              </button>

              {/* Botão Apple */}
              <button
                onClick={handleAppleRegister}
                disabled={isLoading || !!success}
                className="group relative w-full flex justify-center py-3 px-4 bg-black text-white rounded-lg shadow-sm text-sm font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Conectando...
                  </>
                ) : (
                  <>
                    <svg className="h-5 w-5 mr-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
                    </svg>
                    Cadastrar com Apple
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Links de navegação */}
          <div className="mt-8 space-y-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Já tem uma conta?{' '}
                <Link 
                  href="/login" 
                  className="font-medium text-[var(--primary-orange)] hover:text-[var(--primary-orange)]/80 transition-colors"
                >
                  Faça login
                </Link>
              </p>
            </div>
            
            <div className="text-center">
              <Link 
                href="/" 
                className="text-sm text-gray-500 hover:text-[var(--primary-orange)] transition-colors"
              >
                ← Voltar para início
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
