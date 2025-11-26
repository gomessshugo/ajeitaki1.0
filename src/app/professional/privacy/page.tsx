'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award, LogOut, Sun, Moon, Shield, ArrowLeft, Save, Eye, Lock, Database
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

export default function PrivacyPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [privacy, setPrivacy] = useState({
    dataSharing: false,
    analytics: true,
    marketing: false,
    profileSearchable: true,
    showInDirectory: true
  });

  useEffect(() => {
    if (!user) {
      router.push('/professional/dashboard');
      return;
    }

    loadPrivacy();
  }, [user, router]);

  const loadPrivacy = async () => {
    if (!user) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setPrivacy({
          dataSharing: data.privacy?.dataSharing ?? false,
          analytics: data.privacy?.analytics ?? true,
          marketing: data.privacy?.marketing ?? false,
          profileSearchable: data.privacy?.profileSearchable ?? true,
          showInDirectory: data.privacy?.showInDirectory ?? true
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações de privacidade:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        privacy
      });

      alert('✅ Configurações de privacidade salvas com sucesso!');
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
                <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Privacidade e Dados
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Controle seus dados e privacidade
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Profile Searchable */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Eye className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Perfil Pesquisável</p>
                <p className="text-gray-400 text-xs sm:text-sm">Permitir que seu perfil apareça em buscas</p>
              </div>
            </div>
            <button
              onClick={() => setPrivacy({...privacy, profileSearchable: !privacy.profileSearchable})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                privacy.profileSearchable ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                privacy.profileSearchable ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Show in Directory */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Aparecer no Diretório</p>
                <p className="text-gray-400 text-xs sm:text-sm">Exibir seu perfil no diretório de profissionais</p>
              </div>
            </div>
            <button
              onClick={() => setPrivacy({...privacy, showInDirectory: !privacy.showInDirectory})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                privacy.showInDirectory ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                privacy.showInDirectory ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Analytics */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Análise de Dados</p>
                <p className="text-gray-400 text-xs sm:text-sm">Permitir análise de uso para melhorias</p>
              </div>
            </div>
            <button
              onClick={() => setPrivacy({...privacy, analytics: !privacy.analytics})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                privacy.analytics ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                privacy.analytics ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Data Sharing */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Compartilhamento de Dados</p>
                <p className="text-gray-400 text-xs sm:text-sm">Permitir compartilhamento com parceiros</p>
              </div>
            </div>
            <button
              onClick={() => setPrivacy({...privacy, dataSharing: !privacy.dataSharing})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                privacy.dataSharing ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                privacy.dataSharing ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Marketing */}
          <div className="flex items-center justify-between p-4 bg-neutral-black/30 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-white font-medium">Comunicações de Marketing</p>
                <p className="text-gray-400 text-xs sm:text-sm">Receber emails promocionais e novidades</p>
              </div>
            </div>
            <button
              onClick={() => setPrivacy({...privacy, marketing: !privacy.marketing})}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                privacy.marketing ? 'bg-[var(--primary-orange)]' : 'bg-gray-600'
              }`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                privacy.marketing ? 'translate-x-6' : 'translate-x-0'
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


