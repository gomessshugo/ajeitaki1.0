'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award, LogOut, Sun, Moon, Eye, ArrowLeft, Save, Globe, Lock, Users
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

export default function VisibilityPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [visibility, setVisibility] = useState({
    profilePublic: true,
    showPhone: false,
    showEmail: false,
    showAddress: false,
    showRating: true,
    showCompletedJobs: true,
    allowMessages: true
  });

  useEffect(() => {
    if (!user) {
      router.push('/professional/dashboard');
      return;
    }

    loadVisibility();
  }, [user, router]);

  const loadVisibility = async () => {
    if (!user) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setVisibility({
          profilePublic: data.visibility?.profilePublic ?? true,
          showPhone: data.visibility?.showPhone ?? false,
          showEmail: data.visibility?.showEmail ?? false,
          showAddress: data.visibility?.showAddress ?? false,
          showRating: data.visibility?.showRating ?? true,
          showCompletedJobs: data.visibility?.showCompletedJobs ?? true,
          allowMessages: data.visibility?.allowMessages ?? true
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações de visibilidade:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        visibility
      });

      alert('✅ Configurações de visibilidade salvas com sucesso!');
      router.push('/professional/perfil');
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      alert('Erro ao salvar configurações. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="layout-professional min-h-screen pb-24 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-professional min-h-screen pb-24">
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/perfil" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="mb-6 sm:mb-8">
          <Link 
            href="/professional/perfil"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--primary-orange)] mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Voltar para Perfil</span>
          </Link>
          
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--primary-orange)]/10 rounded-full -translate-y-12 translate-x-12"></div>
            
            <div className="relative z-10 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                <Eye className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Visibilidade do Perfil
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Controle quem pode ver suas informações
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Profile Public */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Perfil Público</p>
                <p className="text-gray-400 text-xs sm:text-sm">Permitir que clientes vejam seu perfil</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, profilePublic: !visibility.profilePublic})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.profilePublic ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.profilePublic ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show Phone */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Mostrar Telefone</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir número de telefone no perfil</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, showPhone: !visibility.showPhone})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.showPhone ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.showPhone ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show Email */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Mostrar Email</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir email no perfil</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, showEmail: !visibility.showEmail})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.showEmail ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.showEmail ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show Address */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Mostrar Endereço</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir endereço no perfil</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, showAddress: !visibility.showAddress})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.showAddress ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.showAddress ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show Rating */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Eye className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Mostrar Avaliação</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir sua nota e avaliações</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, showRating: !visibility.showRating})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.showRating ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.showRating ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show Completed Jobs */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Eye className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Mostrar Trabalhos Concluídos</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir quantidade de trabalhos realizados</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, showCompletedJobs: !visibility.showCompletedJobs})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.showCompletedJobs ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.showCompletedJobs ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Allow Messages */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Permitir Mensagens</p>
                <p className="text-gray-400 text-xs sm:text-sm">Permitir que clientes enviem mensagens</p>
              </div>
            </div>
            <button
              onClick={() => setVisibility({...visibility, allowMessages: !visibility.allowMessages})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                visibility.allowMessages ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                visibility.allowMessages ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <button
            onClick={() => router.push('/professional/perfil')}
            className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Salvar Configurações</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}


