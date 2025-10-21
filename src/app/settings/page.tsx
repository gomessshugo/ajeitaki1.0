'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Settings as SettingsIcon, Zap, LogOut, Sun, Moon,
  Bell, Lock, Globe, Eye, HelpCircle, Shield, ChevronRight,
  User, Mail, Phone, CreditCard, Database, Trash2
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [settings, setSettings] = useState({
    notifications: {
      email: true,
      push: true,
      sms: false
    },
    privacy: {
      profileVisible: true,
      showEmail: false,
      showPhone: false
    },
    language: 'pt-BR'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    try {
      const settingsDoc = await getDoc(doc(db, 'user_settings', user.uid));
      if (settingsDoc.exists()) {
        setSettings(settingsDoc.data() as any);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (newSettings: any) => {
    if (!user) return;
    
    try {
      await updateDoc(doc(db, 'user_settings', user.uid), newSettings);
      setSettings(newSettings);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  };

  const settingsSections = [
    {
      title: 'Conta',
      items: [
        { icon: User, label: 'Informações Pessoais', href: '/perfil', description: 'Nome, email e telefone' },
        { icon: Lock, label: 'Senha e Segurança', href: '#', description: 'Alterar senha' },
        { icon: CreditCard, label: 'Métodos de Pagamento', href: '/carteira', description: 'Gerenciar pagamentos' }
      ]
    },
    {
      title: 'Preferências',
      items: [
        { 
          icon: theme === 'dark' ? Sun : Moon, 
          label: 'Tema', 
          description: theme === 'dark' ? 'Mudar para claro' : 'Mudar para escuro',
          action: toggleTheme,
          toggle: true
        },
        { icon: Globe, label: 'Idioma', href: '#', description: 'Português (Brasil)' },
        { icon: Bell, label: 'Notificações', href: '#', description: 'Gerenciar alertas' }
      ]
    },
    {
      title: 'Privacidade',
      items: [
        { icon: Shield, label: 'Privacidade e Dados', href: '#', description: 'Controle seus dados' },
        { icon: Eye, label: 'Visibilidade do Perfil', href: '#', description: 'Quem pode ver você' },
        { icon: Database, label: 'Baixar Dados', href: '#', description: 'Exportar informações' }
      ]
    },
    {
      title: 'Suporte',
      items: [
        { icon: HelpCircle, label: 'Central de Ajuda', href: '/suporte', description: 'FAQs e suporte' },
        { icon: Mail, label: 'Contato', href: '/suporte', description: 'Fale conosco' }
      ]
    }
  ];

  if (loading) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className={`border-b sticky top-0 z-40 shadow-lg ${
        theme === 'dark' 
          ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' 
          : 'border-[var(--primary-orange)]/30 bg-white/98'
      } backdrop-blur-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className={`rounded-2xl p-6 sm:p-8 relative overflow-hidden border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-[var(--primary-orange)]/20'
          }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <SettingsIcon className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className={`text-2xl sm:text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  Configurações
                </h1>
              </div>
              <p className={`text-sm sm:text-base ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Personalize sua experiência
              </p>
            </div>
          </div>
        </div>

        {/* Settings Sections */}
        <div className="space-y-6">
          {settingsSections.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              <h2 className={`text-lg font-bold mb-3 px-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                {section.title}
              </h2>
              <div className={`rounded-xl border overflow-hidden ${
                theme === 'dark'
                  ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
                  : 'bg-white border-gray-200'
              }`}>
                {section.items.map((item, itemIndex) => {
                  const Icon = item.icon;
                  const isLast = itemIndex === section.items.length - 1;
                  
                  if (item.action) {
                    return (
                      <button
                        key={itemIndex}
                        onClick={item.action}
                        className={`w-full flex items-center justify-between p-4 transition-all ${
                          !isLast ? theme === 'dark' ? 'border-b border-neutral-black-lighter' : 'border-b border-gray-200' : ''
                        } ${
                          theme === 'dark' ? 'hover:bg-neutral-black/50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                            <Icon className="h-5 w-5 text-[var(--primary-orange)]" />
                          </div>
                          <div className="text-left">
                            <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                              {item.label}
                            </p>
                            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              {item.description}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className={`h-5 w-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                      </button>
                    );
                  }
                  
                  return (
                    <Link
                      key={itemIndex}
                      href={item.href || '#'}
                      className={`flex items-center justify-between p-4 transition-all ${
                        !isLast ? theme === 'dark' ? 'border-b border-neutral-black-lighter' : 'border-b border-gray-200' : ''
                      } ${
                        theme === 'dark' ? 'hover:bg-neutral-black/50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                          <Icon className="h-5 w-5 text-[var(--primary-orange)]" />
                        </div>
                        <div>
                          <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                            {item.label}
                          </p>
                          <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className={`h-5 w-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Danger Zone */}
          <div>
            <h2 className={`text-lg font-bold mb-3 px-2 text-red-500`}>
              Zona de Perigo
            </h2>
            <div className={`rounded-xl border overflow-hidden ${
              theme === 'dark'
                ? 'bg-neutral-black-light/50 border-red-500/30'
                : 'bg-white border-red-200'
            }`}>
              <button
                onClick={() => {
                  if (confirm('Tem certeza que deseja excluir sua conta? Esta ação não pode ser desfeita.')) {
                    // Implementar exclusão
                    alert('Funcionalidade de exclusão será implementada');
                  }
                }}
                className={`w-full flex items-center justify-between p-4 transition-all ${
                  theme === 'dark' ? 'hover:bg-red-500/10' : 'hover:bg-red-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-red-500/20 rounded-lg">
                    <Trash2 className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-red-500">
                      Excluir Conta
                    </p>
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Permanentemente deletar sua conta
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-red-500" />
              </button>
            </div>
          </div>

          {/* App Info */}
          <div className={`rounded-xl p-6 text-center border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <div className="w-16 h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Zap className="h-8 w-8 text-white" />
            </div>
            <h3 className={`font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              AjeitaKi
            </h3>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Versão 1.0.0
            </p>
            <div className="mt-4 flex justify-center gap-4 text-xs">
              <Link href="#" className="text-[var(--primary-orange)] hover:underline">
                Termos de Uso
              </Link>
              <Link href="#" className="text-[var(--primary-orange)] hover:underline">
                Privacidade
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
