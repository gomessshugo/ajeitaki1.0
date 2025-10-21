'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import {
  BarChart3, Users, DollarSign, Clock, TrendingUp,
  Bell, MessageSquare, Star, MapPin, Calendar,
  Briefcase, CheckCircle, AlertCircle, Home, Settings, LogOut,
  Plus, Search, Filter, Eye, Phone, Mail, MapPin as MapPinIcon,
  Zap, Target, Award, ArrowRight, Heart, User, FileText, ChevronRight,
  Moon, Sun
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

const fadeInVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function ClienteDashboard() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'history'>('overview');

  useEffect(() => {
    if (user) {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-black via-gray-900 to-neutral-black flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-client min-h-screen pb-24 bg-neutral-black">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              {/* Theme Toggle Button */}
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
                title={theme === 'dark' ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </button>

              <Link href="/settings" className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
              }`}>
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              <button
                onClick={async () => {
                  try {
                    await auth.signOut();
                    router.push('/');
                  } catch (error) {
                    console.error('Erro ao fazer logout:', error);
                  }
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

      <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full relative z-10">
        {/* Welcome Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
            Bem-vindo, {user?.displayName?.split(' ')[0] || 'Cliente'}!
          </h1>
          <p className="text-gray-400">
            Gerencie seus serviços e conecte-se com os melhores profissionais
          </p>
        </motion.div>

        {/* Vertical Tabs Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8 flex flex-col sm:flex-row gap-4"
        >
          <div className="flex sm:flex-col gap-2 w-full sm:w-48">
            {[
              { id: 'overview', label: 'Visão Geral' },
              { id: 'services', label: 'Meus Serviços' },
              { id: 'history', label: 'Histórico' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 sm:flex-none px-4 sm:px-6 py-3 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 flex items-center justify-between sm:justify-start group ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white shadow-lg'
                    : 'bg-neutral-black-light/50 text-gray-400 hover:text-white hover:bg-neutral-black-light/80'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && <ChevronRight className="h-4 w-4 sm:hidden" />}
              </button>
            ))}
          </div>

          {/* Content Area */}
          <div className="flex-1">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                variants={fadeInVariants}
                initial="hidden"
                animate="visible"
                className="space-y-6"
              >
                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <Briefcase className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-2xl font-black text-white">0</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Serviços Solicitados</h3>
                    <p className="text-gray-500 text-xs mt-1">Total acumulado</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <Clock className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-2xl font-black text-white">0</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Em Andamento</h3>
                    <p className="text-gray-500 text-xs mt-1">Serviços ativos</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <CheckCircle className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-2xl font-black text-white">0</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Concluídos</h3>
                    <p className="text-gray-500 text-xs mt-1">Finalizados</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <DollarSign className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-lg font-black text-white">R$ 0</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Total Investido</h3>
                    <p className="text-gray-500 text-xs mt-1">Gasto total</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                  <h2 className="text-xl font-bold text-white mb-4">Ações Rápidas</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link
                      href="/request-service"
                      className="flex items-center justify-between p-4 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white rounded-xl transition-all shadow-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Briefcase className="h-5 w-5" />
                        <span className="font-semibold">Solicitar Serviço</span>
                      </div>
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <Link
                      href="/search"
                      className="flex items-center justify-between p-4 bg-neutral-black-light/80 border border-[var(--primary-orange)]/50 text-white rounded-xl hover:border-[var(--primary-orange)] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <Search className="h-5 w-5" />
                        <span className="font-semibold">Buscar Profissionais</span>
                      </div>
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <Link
                      href="/chats"
                      className="flex items-center justify-between p-4 bg-neutral-black-light/80 border border-[var(--primary-orange)]/50 text-white rounded-xl hover:border-[var(--primary-orange)] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <MessageSquare className="h-5 w-5" />
                        <span className="font-semibold">Mensagens</span>
                      </div>
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <Link
                      href="/suporte"
                      className="flex items-center justify-between p-4 bg-neutral-black-light/80 border border-[var(--primary-orange)]/50 text-white rounded-xl hover:border-[var(--primary-orange)] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <AlertCircle className="h-5 w-5" />
                        <span className="font-semibold">Suporte</span>
                      </div>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                {/* Recent Activity & Notifications */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-[var(--primary-orange)]" />
                      Atividade Recente
                    </h3>
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">Nenhuma atividade ainda</p>
                    </div>
                  </div>

                  <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Bell className="h-5 w-5 text-[var(--primary-orange)]" />
                      Notificações
                    </h3>
                    <div className="text-center py-8">
                      <Bell className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">Sem notificações</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Services Tab */}
            {activeTab === 'services' && (
              <motion.div 
                key="services"
                variants={fadeInVariants}
                initial="hidden"
                animate="visible"
                className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6"
              >
                <h2 className="text-xl font-bold text-white mb-6">Seus Serviços</h2>
                <div className="text-center py-12">
                  <Briefcase className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">Nenhum serviço solicitado</h3>
                  <p className="text-gray-400 mb-6">Comece a solicitar serviços agora</p>
                  <Link
                    href="/request-service"
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Solicitar Serviço
                  </Link>
                </div>
              </motion.div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <motion.div 
                key="history"
                variants={fadeInVariants}
                initial="hidden"
                animate="visible"
                className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6"
              >
                <h2 className="text-xl font-bold text-white mb-6">Histórico</h2>
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">Nenhuma atividade registrada</h3>
                  <p className="text-gray-400">Seu histórico aparecerá aqui</p>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}