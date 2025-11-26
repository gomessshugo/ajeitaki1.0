'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Settings as SettingsIcon, Award, LogOut, Sun, Moon,
  Bell, Lock, Globe, Eye, HelpCircle, Shield, ChevronRight,
  User, Mail, CreditCard, Database, Trash2, Star, BadgeCheck,
  Calendar, Clock, Image
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

export default function ProfessionalSettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const settingsSections = [
    {
      title: 'Conta Profissional',
      items: [
        { icon: User, label: 'Perfil', href: '/professional/perfil', description: 'Dados pessoais e profissionais' },
        { icon: BadgeCheck, label: 'Verificação', href: '#', description: 'Documentos e certificações' },
        { icon: Lock, label: 'Senha e Segurança', href: '#', description: 'Alterar senha' },
        { icon: CreditCard, label: 'Carteira', href: '/professional/carteira', description: 'Saldo e pagamentos' }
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
        { icon: Bell, label: 'Notificações', href: '/professional/notifications', description: 'Ver notificações' }
      ]
    },
    {
      title: 'Serviços',
      items: [
        { icon: Calendar, label: 'Agenda', href: '/professional/agenda', description: 'Ver agendamentos' },
        { icon: Clock, label: 'Disponibilidade', href: '/professional/settings/availability', description: 'Configurar horários de atendimento' },
        { icon: Image, label: 'Portfólio', href: '/professional/portfolio', description: 'Gerenciar trabalhos anteriores' },
        { icon: Star, label: 'Categorias', href: '#', description: 'Especialidades e serviços' },
        { icon: Eye, label: 'Visibilidade', href: '#', description: 'Controle de perfil público' }
      ]
    },
    {
      title: 'Privacidade',
      items: [
        { icon: Shield, label: 'Privacidade e Dados', href: '#', description: 'Controle seus dados' },
        { icon: Database, label: 'Baixar Dados', href: '#', description: 'Exportar informações' }
      ]
    },
    {
      title: 'Suporte',
      items: [
        { icon: HelpCircle, label: 'Central de Ajuda', href: '#', description: 'FAQs e suporte' },
        { icon: Mail, label: 'Contato', href: '#', description: 'Fale conosco' }
      ]
    }
  ];

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <SettingsIcon className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white">
                  Configurações
                </h1>
              </div>
              <p className="text-sm sm:text-base text-gray-400">
                Gerencie sua conta profissional
              </p>
            </div>
          </div>
        </div>

        {/* Settings Sections */}
        <div className="space-y-6">
          {settingsSections.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              <h2 className="text-lg font-bold mb-3 px-2 text-white">
                {section.title}
              </h2>
              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl overflow-hidden">
                {section.items.map((item, itemIndex) => {
                  const Icon = item.icon;
                  const isLast = itemIndex === section.items.length - 1;
                  
                  if (item.action) {
                    return (
                      <button
                        key={itemIndex}
                        onClick={item.action}
                        className={`w-full flex items-center justify-between p-4 transition-all hover:bg-neutral-black/50 ${
                          !isLast ? 'border-b border-neutral-black-lighter' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                            <Icon className="h-5 w-5 text-[var(--primary-orange)]" />
                          </div>
                          <div className="text-left">
                            <p className="font-semibold text-white">{item.label}</p>
                            <p className="text-sm text-gray-400">{item.description}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-600" />
                      </button>
                    );
                  }
                  
                  return (
                    <Link
                      key={itemIndex}
                      href={item.href || '#'}
                      className={`flex items-center justify-between p-4 transition-all hover:bg-neutral-black/50 ${
                        !isLast ? 'border-b border-neutral-black-lighter' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                          <Icon className="h-5 w-5 text-[var(--primary-orange)]" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">{item.label}</p>
                          <p className="text-sm text-gray-400">{item.description}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-600" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Danger Zone */}
          <div>
            <h2 className="text-lg font-bold mb-3 px-2 text-red-500">
              Zona de Perigo
            </h2>
            <div className="bg-neutral-black-light/50 border border-red-500/30 rounded-xl overflow-hidden">
              <button
                onClick={() => {
                  if (confirm('Tem certeza que deseja desativar sua conta profissional?')) {
                    alert('Funcionalidade será implementada');
                  }
                }}
                className="w-full flex items-center justify-between p-4 transition-all hover:bg-red-500/10"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-red-500/20 rounded-lg">
                    <Trash2 className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-red-500">
                      Desativar Conta
                    </p>
                    <p className="text-sm text-gray-400">
                      Pausar atividades profissionais
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-red-500" />
              </button>
            </div>
          </div>

          {/* App Info */}
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Award className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-bold text-white mb-1">AjeitaKi Pro</h3>
            <p className="text-sm text-gray-400">Versão 1.0.0</p>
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
      <ProfessionalBottomNav />
    </div>
  );
}
