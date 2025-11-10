"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, GoogleAuthProvider, OAuthProvider, signInWithPopup } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import { 
  Eye, EyeOff, Mail, Lock, User, ArrowRight, 
  Star, Shield, Zap, Users, Home 
} from 'lucide-react';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();

    useEffect(() => {
        if (!authLoading && user) {
            // No Capacitor, usar window.location.href é mais confiável
            if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform()) {
                console.log('📱 Redirecionando para dashboard (Capacitor)...');
                window.location.href = '/cliente';
            } else {
                router.push('/cliente');
            }
        }
    }, [user, authLoading, router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        
        try {
            console.log('🔐 Tentando fazer login com:', email);
            console.log('🔐 Auth object:', auth ? '✅ Existe' : '❌ Não existe');
            console.log('🔐 Auth app:', auth?.app?.name || 'N/A');
            
            console.log('⏳ Aguardando resposta do Firebase...');
            const result = await signInWithEmailAndPassword(auth, email, password);
            
            console.log('✅ Login bem-sucedido:', result.user.uid);
            console.log('✅ User email:', result.user.email);
            
            // Redirecionar após login bem-sucedido
            // No Capacitor, usar window.location.href é mais confiável
            if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform()) {
                console.log('📱 Redirecionando para dashboard após login (Capacitor)...');
                setTimeout(() => {
                    window.location.href = '/cliente';
                }, 500);
            } else {
                // No web, o useEffect vai redirecionar automaticamente
                console.log('🌐 Login bem-sucedido, aguardando redirecionamento...');
            }
        } catch (err: any) {
            console.error('❌ Erro no login:', err);
            console.error('❌ Tipo do erro:', typeof err);
            console.error('❌ Código do erro:', err.code);
            console.error('❌ Mensagem do erro:', err.message);
            console.error('❌ Stack do erro:', err.stack);
            
            // Mensagens de erro mais específicas
            let errorMessage = "Email ou senha inválidos. Tente novamente.";
            
            if (err.code === 'auth/invalid-email') {
                errorMessage = "Email inválido. Verifique o formato.";
            } else if (err.code === 'auth/user-disabled') {
                errorMessage = "Esta conta foi desabilitada.";
            } else if (err.code === 'auth/user-not-found') {
                errorMessage = "Usuário não encontrado. Verifique o email.";
            } else if (err.code === 'auth/wrong-password') {
                errorMessage = "Senha incorreta. Tente novamente.";
            } else if (err.code === 'auth/network-request-failed') {
                errorMessage = "Erro de conexão. Verifique sua internet.";
            } else if (err.code === 'auth/invalid-credential') {
                errorMessage = "Credenciais inválidas. Verifique email e senha.";
            } else if (err.code === 'auth/api-key-not-valid') {
                errorMessage = "Erro de configuração do Firebase. API Key inválida.";
            } else if (err.message?.includes('Timeout')) {
                errorMessage = "Login demorou muito. Verifique sua conexão.";
            } else if (err.message) {
                errorMessage = err.message;
            }
            
            console.error('❌ Mensagem de erro final:', errorMessage);
            setError(errorMessage);
        } finally {
            console.log('🏁 Finalizando processo de login...');
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setError(null);
        setIsLoading(true);
        
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
        } catch (err) {
            setError("Não foi possível logar com o Google.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleAppleLogin = async () => {
        setError(null);
        setIsLoading(true);
        
        const provider = new OAuthProvider('apple.com');
        provider.addScope('email');
        provider.addScope('name');
        
        try {
            await signInWithPopup(auth, provider);
        } catch (err) {
            setError("Não foi possível logar com a Apple.");
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
                <div className="flex flex-col items-center space-y-4">
                    <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
                    <p className="text-white">Carregando...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-orange-50 text-gray-900">
            {/* Header */}
            <header className="border-b border-gray-200 bg-white/95 backdrop-blur-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        <Link href="/" className="flex items-center space-x-3">
                            <div className="bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 p-2 rounded-xl shadow-lg shadow-orange-500/20">
                                <Home className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">AjeitaKi</h1>
                                <p className="text-sm text-[var(--primary-orange)]">Clientes</p>
                            </div>
                        </Link>
                        
                        <Link 
                            href="/professional"
                            className="text-gray-700 hover:text-orange-600 transition-colors"
                        >
                            Área do Profissional
                        </Link>
                    </div>
                </div>
            </header>

            <div className="flex-1 flex items-center justify-center p-6">
                <div className="max-w-md w-full">
                    {/* Card */}
                    <div className="bg-white border border-gray-200 rounded-2xl shadow-xl p-8">
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="w-16 h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
                                <User className="h-8 w-8 text-white" />
                            </div>
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">Bem-vindo de volta!</h1>
                            <p className="text-gray-600">Entre na sua conta para acessar nossos serviços</p>
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
                                <p className="text-red-700 text-sm text-center">{error}</p>
                            </div>
                        )}

                        {/* Social Login Buttons */}
                        <div className="space-y-4 mb-8">
                            <button 
                                onClick={handleGoogleLogin}
                                disabled={isLoading}
                                className="w-full bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <svg className="w-5 h-5" viewBox="0 0 48 48">
                                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.42-4.55H24v8.51h12.8c-.57 3.02-2.31 5.58-4.9 7.33l7.98 6.19C45.33 36.33 48 30.77 48 24c0-.66-.05-1.32-.15-1.95z"/>
                                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.98-6.19c-2.11 1.42-4.78 2.27-7.91 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                                </svg>
                                <span>Continuar com Google</span>
                            </button>

                            <button 
                                onClick={handleAppleLogin}
                                disabled={isLoading}
                                className="w-full bg-black hover:bg-gray-800 text-white font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                                </svg>
                                <span>Continuar com Apple</span>
                            </button>
                        </div>
                        
                        <div className="relative my-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="bg-white px-4 text-gray-600 font-medium">ou continue com email</span>
                            </div>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                                    <input 
                                        type="email" 
                                        value={email} 
                                        onChange={(e) => setEmail(e.target.value)} 
                                        required 
                                        className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/30 focus:border-[var(--primary-orange)]/30 transition-all"
                                        placeholder="seu@email.com"
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Senha</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                                    <input 
                                        type={showPassword ? "text" : "password"}
                                        value={password} 
                                        onChange={(e) => setPassword(e.target.value)} 
                                        required 
                                        className="w-full pl-10 pr-12 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/30 focus:border-[var(--primary-orange)]/30 transition-all"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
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
                                    <>
                                        <span>Entrar</span>
                                        <ArrowRight className="h-5 w-5" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="text-center mt-6 space-y-4">
                        <p className="text-sm text-gray-600">
                            Não tem uma conta?{' '}
                            <Link href="/auth/register" className="text-[var(--primary-orange)] hover:text-orange-600 font-semibold transition-colors">
                                Criar conta
                            </Link>
                        </p>
                        
                        <div className="flex items-center justify-center space-x-6 text-sm">
                            <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors flex items-center space-x-1">
                                <Home className="h-4 w-4" />
                                <span>Início</span>
                            </Link>
                            <Link href="/professional" className="text-gray-600 hover:text-orange-600 transition-colors">
                                Sou Profissional
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
