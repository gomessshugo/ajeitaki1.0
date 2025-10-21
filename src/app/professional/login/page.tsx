'use client';

import { useState, useEffect } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Wrench } from 'lucide-react';

export default function ProfessionalLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      checkProfessionalAccess(user.uid);
    }
  }, [user]);

  const checkProfessionalAccess = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists() && userDoc.data().type === 'professional') {
        router.push('/professional/dashboard');
      } else {
        setError('Acesso negado. Esta área é apenas para profissionais cadastrados.');
      }
    } catch (error) {
      console.error('Erro ao verificar acesso:', error);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await checkProfessionalAccess(result.user.uid);
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        setError('Usuário não encontrado. Verifique seu email ou cadastre-se.');
      } else if (error.code === 'auth/wrong-password') {
        setError('Senha incorreta. Tente novamente.');
      } else if (error.code === 'auth/invalid-email') {
        setError('Email inválido. Verifique o formato.');
      } else {
        setError('Erro ao fazer login. Verifique suas credenciais.');
      }
    }
    setIsLoading(false);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError('');

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      
      if (!userDoc.exists()) {
        setError('Conta não encontrada. Faça seu cadastro como profissional primeiro.');
        setIsLoading(false);
        return;
      }
      
      if (userDoc.data().type !== 'professional') {
        setError('Esta conta não está registrada como profissional.');
        setIsLoading(false);
        return;
      }
      
      router.push('/professional/dashboard');
    } catch (error: any) {
      setError('Erro ao fazer login com Google. Tente novamente.');
    }
    setIsLoading(false);
  };

  const handleAppleLogin = async () => {
    setIsLoading(true);
    setError('');

    try {
      const provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
      const result = await signInWithPopup(auth, provider);

      const userDoc = await getDoc(doc(db, 'users', result.user.uid));

      if (!userDoc.exists()) {
        setError('Conta não encontrada. Faça seu cadastro como profissional primeiro.');
        setIsLoading(false);
        return;
      }

      if (userDoc.data().type !== 'professional') {
        setError('Esta conta não está registrada como profissional.');
        setIsLoading(false);
        return;
      }

      router.push('/professional/dashboard');
    } catch (error: any) {
      setError('Erro ao fazer login com Apple. Tente novamente.');
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center p-4 text-white">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--primary-orange)]/5 via-transparent to-[var(--primary-orange)]/10"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--primary-orange)]/10 rounded-full blur-3xl"></div>

      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link
            href="/"
            className="inline-flex items-center text-gray-400 hover:text-white mb-6 transition-all"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao início
          </Link>
          
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/25">
              <Wrench className="h-8 w-8 text-white" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            AjeitaKi Pro
          </h1>
          <p className="text-neutral-black-lighter">
            Área exclusiva para profissionais
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-neutral-black/60 backdrop-blur-sm rounded-2xl border border-neutral-black-lighter p-8 shadow-2xl">
          {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
              <p className="text-red-400 text-sm text-center">{error}</p>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleEmailLogin}>
            <div>
              <label className="block text-sm font-medium text-neutral-black-lighter mb-2">
                Email Profissional
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-neutral-black/50 border border-neutral-black-lighter rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/40"
                  placeholder="profissional@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-black-lighter mb-2">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-neutral-black/50 border border-neutral-black-lighter rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/40"
                  placeholder="Sua senha"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white font-semibold py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar na Área Pro</span>
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-black-lighter"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-neutral-black text-neutral-black-lighter">ou</span>
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full bg-white hover:bg-gray-100 text-gray-900 font-semibold py-3 rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Continuar com Google</span>
          </button>

          <button
            onClick={handleAppleLogin}
            disabled={isLoading}
            className="w-full mt-3 bg-black hover:bg-gray-800 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
            </svg>
            <span>Continuar com Apple</span>
          </button>

          <div className="mt-8 text-center space-y-3">
            <p className="text-neutral-black-lighter text-sm">
              Ainda não tem conta?{' '}
              <Link href="/auth/register?type=professional" className="text-[var(--primary-orange)] hover:text-orange-400 font-medium">
                Cadastrar como profissional
              </Link>
            </p>
            <div className="w-full h-px bg-neutral-black-lighter"></div>
            <p className="text-neutral-black-lighter text-sm">
              É cliente?{' '}
              <Link href="/auth/login" className="text-orange-400 hover:text-orange-300 font-medium">
                Área do cliente
              </Link>
            </p>
          </div>
        </div>

        {/* Benefits */}
        <div className="mt-6 text-center">
          <p className="text-neutral-black-lighter text-xs mb-3">Benefícios exclusivos para profissionais</p>
          <div className="flex justify-center space-x-6 text-xs text-neutral-black-lighter">
            <span>✓ Clientes verificados</span>
            <span>✓ Pagamento garantido</span>
            <span>✓ Sem mensalidade</span>
          </div>
        </div>
      </div>
    </div>
  );
}
