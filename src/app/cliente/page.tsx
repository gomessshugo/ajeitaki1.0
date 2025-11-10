'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import {
  BarChart3, Users, DollarSign, Clock, TrendingUp,
  Bell, MessageSquare, Star, MapPin, Calendar,
  Briefcase, CheckCircle, AlertCircle, Home, Settings, LogOut, LogIn,
  Plus, Search, Filter, Eye, Phone, Mail, MapPin as MapPinIcon,
  Zap, Target, Award, ArrowRight, Heart, User, FileText, ChevronRight,
  Moon, Sun, X, ThumbsUp, ThumbsDown
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

// 🔥 IMPORTAR NOVOS SERVICES
import { 
  ServiceRequest,
  listenToUserServiceRequests,
  createServiceRequest
} from '@/services/serviceRequests';
import { 
  Proposal, 
  listenToServiceProposals,
  acceptProposal,
  rejectProposal
} from '@/services/proposals';
import { listenToUnreadCount } from '@/services/notifications';
import { createChat } from '@/services/chat';

const fadeInVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function ClienteDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'history'>('overview');
  
  // 🔥 STATES PARA INTEGRAÇÃO
  const [myServiceRequests, setMyServiceRequests] = useState<ServiceRequest[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [processingProposal, setProcessingProposal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'Todos' | 'Abertos' | 'Em Andamento' | 'Concluídos'>('Todos');


  // 🔥 FUNÇÃO AUXILIAR PARA FORMATAR BUDGET
  const formatBudget = (budget: any): string => {
    if (!budget) return 'R$ 0,00';
    if (typeof budget === 'number') {
      return `R$ ${budget.toFixed(2).replace('.', ',')}`;
    }
    if (typeof budget === 'object' && budget.min !== undefined && budget.max !== undefined) {
      return `R$ ${budget.min.toFixed(2).replace('.', ',')} - R$ ${budget.max.toFixed(2).replace('.', ',')}`;
    }
    return 'R$ 0,00';
  };

  // 🔥 FUNÇÃO AUXILIAR PARA FORMATAR URGENCY
  const formatUrgency = (request: any): string => {
    if (request.scheduling?.urgency) {
      const urgency = request.scheduling.urgency;
      const labels: Record<string, string> = {
        low: 'Baixa',
        baixa: 'Baixa',
        medium: 'Média',
        media: 'Média',
        normal: 'Normal',
        high: 'Alta',
        alta: 'Alta',
        urgent: 'Urgente',
        urgente: 'Urgente'
      };
      return labels[urgency] || urgency;
    }
    if (request.urgency) {
      const labels: Record<string, string> = {
        low: 'Baixa',
        baixa: 'Baixa',
        medium: 'Média',
        media: 'Média',
        normal: 'Normal',
        high: 'Alta',
        alta: 'Alta',
        urgent: 'Urgente',
        urgente: 'Urgente'
      };
      return labels[request.urgency] || request.urgency;
    }
    return 'Normal';
  };

  // 🔥 FUNÇÃO AUXILIAR PARA FORMATAR DATA
  const formatDate = (date: any): string => {
    if (!date) return 'N/A';
    if (date.toDate) {
      return date.toDate().toLocaleDateString('pt-BR');
    }
    if (date instanceof Date) {
      return date.toLocaleDateString('pt-BR');
    }
    if (typeof date === 'string' || typeof date === 'number') {
      return new Date(date).toLocaleDateString('pt-BR');
    }
    return 'N/A';
  };

  // 🔥 OUVIR MEUS PEDIDOS EM TEMPO REAL
  useEffect(() => {
    if (!user) {
      console.log('❌ Usuário não autenticado');
      return;
    }

    console.log('🔥 Iniciando listener de pedidos do cliente para UID:', user.uid);

    const unsubscribeRequests = listenToUserServiceRequests(
      user.uid,
      (requests) => {
        console.log('📥 Meus pedidos recebidos:', requests.length);
        // Processar e formatar os dados
        const processedRequests = requests.map(request => ({
          ...request,
          // Garantir que createdAt seja processado corretamente
          createdAt: request.createdAt?.toDate ? request.createdAt.toDate() : 
                     (request.createdAt instanceof Date ? request.createdAt : 
                      (request.createdAt ? new Date(request.createdAt) : new Date()))
        }));
        setMyServiceRequests(processedRequests);
      }
    );

    return () => {
      console.log('🛑 Removendo listener de pedidos');
      unsubscribeRequests();
    };
  }, [user]);

  // 🔥 OUVIR PROPOSTAS DOS MEUS PEDIDOS EM TEMPO REAL
  useEffect(() => {
    if (!user || myServiceRequests.length === 0) return;

    console.log('🔥 Iniciando listener de propostas');

    // Ouvir propostas de todos os meus pedidos
    const unsubscribes = myServiceRequests.map(request => 
      listenToServiceProposals(request.id, (proposals) => {
        console.log('📥 Propostas recebidas para pedido', request.id, ':', proposals.length);
        setProposals(prev => {
          // Remover propostas antigas deste pedido
          const filtered = prev.filter(p => p.serviceRequestId !== request.id);
          // Adicionar novas propostas
          return [...filtered, ...proposals];
        });
      })
    );

    return () => {
      console.log('🛑 Removendo listeners de propostas');
      unsubscribes.forEach(unsubscribe => unsubscribe());
    };
  }, [user, myServiceRequests]);

  // 🔥 OUVIR NOTIFICAÇÕES EM TEMPO REAL
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Iniciando listener de notificações');

    const unsubscribeNotifications = listenToUnreadCount(
      user.uid,
      (count) => {
        console.log('🔔 Notificações não lidas:', count);
        setUnreadNotifications(count);
      }
    );

    // 🔥 CRIAR NOTIFICAÇÃO DE BOAS-VINDAS (apenas uma vez)
    const createWelcomeNotification = async () => {
      try {
        // Verificar se já existe notificação de boas-vindas
        const { getUserNotifications } = await import('@/services/notifications');
        const existingNotifications = await getUserNotifications(user.uid, 10);
        const hasWelcomeNotification = existingNotifications.some(
          n => n.title.includes('Bem-vindo') || n.type === 'system_update'
        );

        if (hasWelcomeNotification) {
          console.log('✅ Notificação de boas-vindas já existe');
          return;
        }

        // Criar notificação de boas-vindas
        const { createNotification } = await import('@/services/notifications');
        await createNotification({
          userId: user.uid,
          userType: 'client', // ✅ Adicionado userType
          type: 'system_update', // ✅ Tipo válido
          title: 'Bem-vindo ao AjeitaKi! 🎉',
          message: 'Seu perfil foi criado com sucesso. Agora você pode solicitar serviços e encontrar profissionais qualificados.',
          priority: 'medium'
        });

        console.log('✅ Notificação de boas-vindas criada');
      } catch (error) {
        console.error('❌ Erro ao criar notificação:', error);
      }
    };

    // Criar notificação apenas uma vez
    createWelcomeNotification();

    return () => {
      console.log('🛑 Removendo listener de notificações');
      unsubscribeNotifications();
    };
  }, [user]);

  // 🔥 FUNÇÃO PARA ABRIR MODAL DE PROPOSTA
  const openProposalModal = (proposal: Proposal) => {
    setSelectedProposal(proposal);
    setShowProposalModal(true);
  };

  // 🔥 FUNÇÃO PARA ACEITAR PROPOSTA
  const handleAcceptProposal = async () => {
    if (!user || !selectedProposal) return;

    setProcessingProposal(true);
    try {
      // 🔥 VERIFICAR SALDO ANTES DE ACEITAR
      const { walletService } = await import('@/services/wallet');
      const wallet = await walletService.getWallet(user.uid);
      const proposalAmount = selectedProposal.value || selectedProposal.price || 0;

      if (wallet.balance < proposalAmount) {
        alert(`Saldo insuficiente! Você precisa de R$ ${proposalAmount.toFixed(2)} mas tem apenas R$ ${wallet.balance.toFixed(2)}. Adicione fundos à sua carteira.`);
        setProcessingProposal(false);
        router.push('/carteira');
        return;
      }

      // 🔥 ACEITAR PROPOSTA (já cria e processa o pagamento automaticamente)
      await acceptProposal(selectedProposal.id);
      console.log('✅ Proposta aceita e pagamento processado automaticamente');

      // Criar chat automaticamente
      const chatId = await createChat({
        serviceRequestId: selectedProposal.serviceRequestId,
        clientId: user.uid,
        clientName: user.displayName || 'Cliente',
        professionalId: selectedProposal.professionalId,
        professionalName: selectedProposal.professionalName
      });

      console.log('✅ Proposta aceita e chat criado:', chatId);
      
      // Fechar modal
      setShowProposalModal(false);
      setSelectedProposal(null);
      
      // Redirecionar para o chat
      router.push(`/chat/${chatId}`);
      
    } catch (error: any) {
      console.error('❌ Erro ao aceitar proposta:', error);
      alert(error.message || 'Erro ao aceitar proposta. Tente novamente.');
    } finally {
      setProcessingProposal(false);
    }
  };

  // 🔥 FUNÇÃO PARA REJEITAR PROPOSTA
  const handleRejectProposal = async () => {
    if (!selectedProposal) return;

    setProcessingProposal(true);
    try {
      await rejectProposal(selectedProposal.id);
      
      console.log('✅ Proposta rejeitada');
      
      // Fechar modal
      setShowProposalModal(false);
      setSelectedProposal(null);
      
    } catch (error) {
      console.error('❌ Erro ao rejeitar proposta:', error);
      alert('Erro ao rejeitar proposta. Tente novamente.');
    } finally {
      setProcessingProposal(false);
    }
  };


  // Se não há usuário autenticado, mostrar mensagem
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-black via-gray-900 to-neutral-black flex items-center justify-center">
        <div className="text-center space-y-6">
          <div className="w-20 h-20 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center mx-auto">
            <User className="h-10 w-10 text-[var(--primary-orange)]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Acesso Restrito</h1>
            <p className="text-gray-400 mb-6">Você precisa fazer login para acessar esta área</p>
            <Link
              href="/auth/login"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
            >
              <LogIn className="h-5 w-5 mr-2" />
              Fazer Login
            </Link>
          </div>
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
                      <span className="text-2xl font-black text-white">{myServiceRequests.length}</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Serviços Solicitados</h3>
                    <p className="text-gray-500 text-xs mt-1">Total acumulado</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <Clock className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-2xl font-black text-white">{myServiceRequests.filter(r => r.status === 'accepted').length}</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Em Andamento</h3>
                    <p className="text-gray-500 text-xs mt-1">Serviços ativos</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <CheckCircle className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-2xl font-black text-white">{myServiceRequests.filter(r => r.status === 'completed').length}</span>
                    </div>
                    <h3 className="text-white/90 font-semibold text-sm">Concluídos</h3>
                    <p className="text-gray-500 text-xs mt-1">Finalizados</p>
                  </div>

                  <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all hover:bg-neutral-black-light/80">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-[var(--primary-orange)]/20 rounded-lg group-hover:bg-[var(--primary-orange)]/30 transition-colors">
                        <DollarSign className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <span className="text-lg font-black text-white">
                        {(() => {
                          const total = myServiceRequests.reduce((sum, r) => {
                            if (typeof r.budget === 'number') return sum + r.budget;
                            if (r.budget && typeof r.budget === 'object' && r.budget.max) return sum + r.budget.max;
                            return sum;
                          }, 0);
                          return `R$ ${total.toFixed(0)}`;
                        })()}
                      </span>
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
                    {myServiceRequests.length === 0 ? (
                      <div className="text-center py-8">
                        <FileText className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                        <p className="text-gray-400">Nenhuma atividade ainda</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {myServiceRequests.slice(0, 3).map((request) => (
                          <div key={request.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-white text-sm">{request.title}</h4>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                request.status === 'open' ? 'bg-green-500/20 text-green-400' :
                                request.status === 'accepted' ? 'bg-blue-500/20 text-blue-400' :
                                'bg-gray-500/20 text-gray-400'
                              }`}>
                                {request.status === 'open' ? 'Aberto' :
                                 request.status === 'accepted' ? 'Aceito' : request.status}
                              </span>
                            </div>
                            <p className="text-gray-400 text-xs mb-2">
                              {request.description ? (request.description.length > 60 ? request.description.substring(0, 60) + '...' : request.description) : 'Sem descrição'}
                            </p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <span>💰 {formatBudget(request.budget)}</span>
                              <span>⏰ {formatUrgency(request)}</span>
                            </div>
                          </div>
                        ))}
                        {myServiceRequests.length > 3 && (
                          <div className="text-center pt-2">
                            <Link 
                              href="/pedidos" 
                              className="text-[var(--primary-orange)] text-sm hover:text-orange-400 transition-colors"
                            >
                              Ver todos os pedidos ({myServiceRequests.length})
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <div className="relative">
                        <Bell className="h-5 w-5 text-[var(--primary-orange)]" />
                        {unreadNotifications > 0 && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                          </div>
                        )}
                      </div>
                      Notificações
                    </h3>
                    {proposals.length === 0 && unreadNotifications === 0 ? (
                      <div className="text-center py-8">
                        <Bell className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                        <p className="text-gray-400">Sem notificações</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {proposals.slice(0, 3).map((proposal) => (
                          <div key={proposal.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-6 h-6 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                                <User className="h-3 w-3 text-[var(--primary-orange)]" />
                              </div>
                              <h4 className="font-semibold text-white text-sm">Nova Proposta</h4>
                              <span className="text-green-400 text-xs font-bold">R$ {proposal.value}</span>
                            </div>
                            <p className="text-gray-400 text-xs mb-2">{proposal.professionalName} enviou uma proposta</p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <span>⏱️ {proposal.estimatedDuration}</span>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                proposal.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'
                              }`}>
                                {proposal.status === 'pending' ? 'Pendente' : 'Aceita'}
                              </span>
                            </div>
                          </div>
                        ))}
                        {proposals.length > 3 && (
                          <div className="text-center pt-2">
                            <Link 
                              href="/pedidos" 
                              className="text-[var(--primary-orange)] text-sm hover:text-orange-400 transition-colors"
                            >
                              Ver todas as propostas ({proposals.length})
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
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
                className="space-y-6"
              >
                {/* 🔥 MEUS PEDIDOS */}
                <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                  <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <Briefcase className="h-6 w-6 text-[var(--primary-orange)]" />
                    Meus Pedidos
                  </h2>
                  
                  {myServiceRequests.length === 0 ? (
                    <div className="text-center py-12">
                      <Briefcase className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                      <h3 className="text-lg font-bold text-white mb-2">Nenhum pedido solicitado</h3>
                      <p className="text-gray-400 mb-6">Comece a solicitar serviços agora</p>
                      <Link
                        href="/request-service"
                        className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
                      >
                        <Plus className="h-5 w-5 mr-2" />
                        Solicitar Serviço
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myServiceRequests.map((request) => (
                        <Link
                          key={request.id}
                          href={`/pedidos/${request.id}`}
                          className="block bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4 hover:border-[var(--primary-orange)]/50 transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-bold text-white mb-2">{request.title}</h3>
                              <p className="text-gray-300 text-sm mb-3 line-clamp-2">{request.description}</p>
                              <div className="flex items-center gap-4 text-sm text-gray-400 flex-wrap">
                                <span>💰 {formatBudget(request.budget)}</span>
                                <span>⏰ {formatUrgency(request)}</span>
                                <span>📅 {formatDate(request.createdAt)}</span>
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  request.status === 'open' ? 'bg-green-500/20 text-green-400' :
                                  request.status === 'accepted' ? 'bg-blue-500/20 text-blue-400' :
                                  request.status === 'completed' ? 'bg-purple-500/20 text-purple-400' :
                                  'bg-gray-500/20 text-gray-400'
                                }`}>
                                  {request.status === 'open' ? 'Aberto' :
                                   request.status === 'accepted' ? 'Em Andamento' :
                                   request.status === 'completed' ? 'Concluído' : request.status}
                                </span>
                                {proposals.filter(p => p.serviceRequestId === request.id).length > 0 && (
                                  <span className="px-2 py-1 rounded-full text-xs bg-[var(--primary-orange)]/20 text-[var(--primary-orange)]">
                                    {proposals.filter(p => p.serviceRequestId === request.id).length} proposta(s)
                                  </span>
                                )}
                              </div>
                            </div>
                            <Eye className="h-5 w-5 text-[var(--primary-orange)] ml-4 flex-shrink-0" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* 🔥 PROPOSTAS RECEBIDAS */}
                {proposals.length > 0 && (
                  <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                    <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                      <MessageSquare className="h-6 w-6 text-[var(--primary-orange)]" />
                      Propostas Recebidas ({proposals.length})
                    </h2>
                    
                    <div className="space-y-4">
                      {proposals.map((proposal) => (
                        <div key={proposal.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                                  <User className="h-5 w-5 text-[var(--primary-orange)]" />
                                </div>
                                <div>
                                  <h3 className="font-bold text-white">{proposal.professionalName}</h3>
                                  <p className="text-gray-400 text-sm">Profissional</p>
                                </div>
                              </div>
                              <p className="text-gray-300 text-sm mb-3">{proposal.message}</p>
                              <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                                <span className="text-green-400 font-bold">💰 R$ {proposal.value}</span>
                                <span>⏱️ {proposal.estimatedDuration}</span>
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  proposal.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                  proposal.status === 'accepted' ? 'bg-green-500/20 text-green-400' :
                                  'bg-red-500/20 text-red-400'
                                }`}>
                                  {proposal.status === 'pending' ? 'Pendente' :
                                   proposal.status === 'accepted' ? 'Aceita' : 'Rejeitada'}
                                </span>
                              </div>
                              {proposal.status === 'pending' && (
                                <div className="flex gap-3">
                                  <button
                                    onClick={() => openProposalModal(proposal)}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                                  >
                                    <ThumbsUp className="h-4 w-4" />
                                    Ver Detalhes
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <motion.div 
                key="history"
                variants={fadeInVariants}
                initial="hidden"
                animate="visible"
                className="space-y-6"
              >
                <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                  <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <Calendar className="h-6 w-6 text-[var(--primary-orange)]" />
                    Histórico de Serviços
                  </h2>
                  
                  {myServiceRequests.length === 0 ? (
                    <div className="text-center py-12">
                      <Calendar className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                      <h3 className="text-lg font-bold text-white mb-2">Nenhuma atividade registrada</h3>
                      <p className="text-gray-400">Seu histórico aparecerá aqui</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Filtros */}
                      <div className="flex flex-wrap gap-2 mb-6">
                        {(['Todos', 'Abertos', 'Em Andamento', 'Concluídos'] as const).map((filter) => (
                          <button
                            key={filter}
                            onClick={() => setHistoryFilter(filter)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              historyFilter === filter
                                ? 'bg-[var(--primary-orange)] text-white'
                                : 'bg-neutral-black/50 text-gray-400 hover:text-white hover:bg-neutral-black/80'
                            }`}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>

                      {/* Lista de Serviços */}
                      <div className="space-y-4">
                        {myServiceRequests
                          .filter((request) => {
                            if (historyFilter === 'Todos') return true;
                            if (historyFilter === 'Abertos') return request.status === 'open';
                            if (historyFilter === 'Em Andamento') return request.status === 'accepted';
                            if (historyFilter === 'Concluídos') return request.status === 'completed';
                            return true;
                          })
                          .map((request) => (
                          <Link
                            key={request.id}
                            href={`/pedidos/${request.id}`}
                            className="block bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4 hover:border-[var(--primary-orange)]/50 transition-all"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <h3 className="font-bold text-white mb-2">{request.title}</h3>
                                <p className="text-gray-300 text-sm mb-3 line-clamp-2">{request.description}</p>
                                <div className="flex items-center gap-4 text-sm text-gray-400 mb-3 flex-wrap">
                                  <span>💰 {formatBudget(request.budget)}</span>
                                  <span>⏰ {formatUrgency(request)}</span>
                                  <span>📅 {formatDate(request.createdAt)}</span>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                    request.status === 'open' ? 'bg-green-500/20 text-green-400' :
                                    request.status === 'accepted' ? 'bg-blue-500/20 text-blue-400' :
                                    request.status === 'completed' ? 'bg-purple-500/20 text-purple-400' :
                                    'bg-gray-500/20 text-gray-400'
                                  }`}>
                                    {request.status === 'open' ? 'Aberto' :
                                     request.status === 'accepted' ? 'Em Andamento' :
                                     request.status === 'completed' ? 'Concluído' : request.status}
                                  </span>
                                  {proposals.filter(p => p.serviceRequestId === request.id).length > 0 && (
                                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--primary-orange)]/20 text-[var(--primary-orange)]">
                                      {proposals.filter(p => p.serviceRequestId === request.id).length} proposta(s)
                                    </span>
                                  )}
                                </div>
                              </div>
                              <Eye className="h-5 w-5 text-[var(--primary-orange)] ml-4 flex-shrink-0" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>

      {/* 🔥 MODAL DE PROPOSTA */}
      {showProposalModal && selectedProposal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Proposta Recebida</h3>
              <button
                onClick={() => setShowProposalModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Informações do Profissional */}
              <div className="bg-neutral-black/50 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">{selectedProposal.professionalName}</h4>
                    <p className="text-gray-400 text-sm">Profissional</p>
                  </div>
                </div>
                <p className="text-gray-300 text-sm">{selectedProposal.message}</p>
              </div>

              {/* Detalhes da Proposta */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Valor:</span>
                  <span className="text-green-400 font-bold text-lg">R$ {selectedProposal.value}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Duração:</span>
                  <span className="text-white">{selectedProposal.estimatedDuration}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Status:</span>
                  <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs">
                    Pendente
                  </span>
                </div>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleRejectProposal}
                  disabled={processingProposal}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {processingProposal ? (
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <ThumbsDown className="h-4 w-4" />
                      Rejeitar
                    </>
                  )}
                </button>
                <button
                  onClick={handleAcceptProposal}
                  disabled={processingProposal}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {processingProposal ? (
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <ThumbsUp className="h-4 w-4" />
                      Aceitar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}