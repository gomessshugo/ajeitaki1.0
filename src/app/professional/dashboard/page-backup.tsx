'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { useLocation, calculateDistance } from '@/hooks/useLocation';
import { 
  Clock, MapPin, DollarSign, Calendar, User, Star, Award, 
  TrendingUp, Bell, Settings, Wallet, CheckCircle, 
  X, Filter, Search, Menu, Home, MessageSquare, 
  Briefcase, BarChart3, Plus, Eye, Zap, LogOut, 
  Activity, Users, Target, AlertTriangle, ThumbsUp,
  Phone, Mail, BadgeCheck, Globe, Shield, Sun, Moon
} from 'lucide-react';
import { LocationRequest } from '@/components/LocationRequest';
import SponsorsSection from '@/components/SponsorsSection';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

// 🔥 IMPORTAR NOVOS SERVICES
import { 
  ServiceRequest,
  listenToAvailableRequests
} from '@/services/serviceRequests';
import { 
  Proposal, 
  createProposal,
  listenToServiceProposals,
  listenToProfessionalProposals
} from '@/services/proposals';
import { listenToUnreadCount } from '@/services/notifications';

interface ProfessionalProfile {
  name: string;
  email: string;
  phone: string;
  cpf?: string;
  address?: string;
  profession: string;
  experience: string;
  description: string;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  verified: boolean;
  available: boolean;
  status: string;
  specialties?: string[];
}

function ProfessionalDashboard() {
  // 🔥 VERSÃO SIMPLES - SEM HOOKS COMPLEXOS
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  };

  // 🔥 LOADING SIMPLES
  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // 🔥 STATES SIMPLES
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);

  // 🔥 PARAR LOADING APÓS 2 SEGUNDOS
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);
  const [filter, setFilter] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(2450.75);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  
  // 🔥 MODAL DE PROPOSTA
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [proposalValue, setProposalValue] = useState('');
  const [proposalMessage, setProposalMessage] = useState('');
  const [proposalDuration, setProposalDuration] = useState('');
  const [creatingProposal, setCreatingProposal] = useState(false);

  useEffect(() => {
    console.log('Dashboard useEffect:', { authLoading, user: !!user });
    
    // Aguarda o AuthContext finalizar a verificação
    if (authLoading) return;
    
    if (!user) {
      console.log('No user, redirecting to login');
      router.push('/professional/login');
      return;
    }

    const checkProfessionalAccess = async () => {
      try {
        console.log('Verificando acesso profissional para UID:', user.uid);
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          console.log('Dados do usuário encontrados:', userData);
        console.log('Nome do usuário:', userData.name);
        console.log('Profissão:', userData.profession);
        console.log('Tipo de usuário:', userData.type);
          
          if (userData.type === 'professional') {
            console.log('Usuário é profissional, carregando perfil...');
            // Garantir que todos os campos sejam formatados corretamente
            const formattedProfile: ProfessionalProfile = {
              name: userData.name || '',
              email: userData.email || '',
              phone: userData.phone || '',
              cpf: userData.cpf || '',
              address: formatAddress(userData.address),
              profession: userData.profession || '',
              experience: userData.experience || '',
              description: userData.description || '',
              rating: userData.rating || 0,
              reviewsCount: userData.reviewsCount || 0,
              completedJobs: userData.completedJobs || 0,
              verified: userData.verified || false,
              available: userData.available !== undefined ? userData.available : true,
              status: userData.status || 'active',
              specialties: userData.specialties || []
            };
            setProfile(formattedProfile);
          } else {
            console.log('Usuário não é profissional, redirecionando...');
            router.push('/professional/login');
            return;
          }
        } else {
          console.log('Documento do usuário não existe, redirecionando...');
          router.push('/professional/login');
          return;
        }
      } catch (error) {
        console.error('Erro ao verificar acesso:', error);
        router.push('/professional/login');
        return;
      }
    };

    checkProfessionalAccess();
  }, [user, router, authLoading]);

  // 🔥 OUVIR PEDIDOS DISPONÍVEIS EM TEMPO REAL
  useEffect(() => {
    if (!user || !profile) return;

    console.log('🔥 Iniciando listener de pedidos disponíveis');

    // Ouvir pedidos da categoria do profissional
    const unsubscribeRequests = listenToAvailableRequests(
      profile.profession, // Categoria do profissional
      location || undefined, // Localização (opcional)
      (requests) => {
        console.log('📥 Novos pedidos recebidos:', requests.length);
        setServiceRequests(requests);
        setLoading(false);
      }
    );

    return () => {
      console.log('🛑 Removendo listener de pedidos');
      unsubscribeRequests();
    };
  }, [user, profile, location]);

  // 🔥 OUVIR MINHAS PROPOSTAS EM TEMPO REAL
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Iniciando listener de propostas');

    const unsubscribeProposals = listenToProfessionalProposals(
      user.uid,
      (proposals) => {
        console.log('📥 Minhas propostas recebidas:', proposals.length);
        setMyProposals(proposals);
      }
    );

    return () => {
      console.log('🛑 Removendo listener de propostas');
      unsubscribeProposals();
    };
  }, [user]);

  // 🔥 OUVIR NOTIFICAÇÕES NÃO LIDAS EM TEMPO REAL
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

    return () => {
      console.log('🛑 Removendo listener de notificações');
      unsubscribeNotifications();
    };
  }, [user]);

  // 🔥 FUNÇÃO PARA ABRIR MODAL DE PROPOSTA
  const openProposalModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    setProposalValue(request.budget.toString());
    setProposalMessage(`Olá! Posso realizar este serviço por R$ ${request.budget}. Tenho experiência na área e posso começar imediatamente.`);
    setProposalDuration('2-4 horas');
    setShowProposalModal(true);
  };

  // 🔥 FUNÇÃO PARA CRIAR PROPOSTA
  const handleCreateProposal = async () => {
    if (!user || !selectedRequest || !proposalValue || !proposalMessage) return;

    setCreatingProposal(true);
    try {
      const proposalId = await createProposal({
        serviceRequestId: selectedRequest.id,
        professionalId: user.uid,
        professionalName: user.displayName || 'Profissional',
        value: parseFloat(proposalValue),
        estimatedDuration: proposalDuration,
        message: proposalMessage
      });

      console.log('✅ Proposta criada com sucesso:', proposalId);
      
      // Fechar modal e limpar campos
      setShowProposalModal(false);
      setSelectedRequest(null);
      setProposalValue('');
      setProposalMessage('');
      setProposalDuration('');
      
      // Mostrar sucesso (você pode adicionar um toast aqui)
      alert('Proposta enviada com sucesso!');
      
    } catch (error) {
      console.error('❌ Erro ao criar proposta:', error);
      alert('Erro ao enviar proposta. Tente novamente.');
    } finally {
      setCreatingProposal(false);
    }
  };

  const acceptJob = async (jobId: string) => {
    try {
      await updateDoc(doc(db, 'service_requests', jobId), {
        status: 'accepted',
        professionalId: user?.uid,
        acceptedAt: new Date()
      });
    } catch (error) {
      console.error('Erro ao aceitar trabalho:', error);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      'eletrica': '⚡',
      'hidraulica': '🔧',
      'pintura': '🎨',
      'marcenaria': '🪚',
      'limpeza': '🧹',
      'jardinagem': '🌱',
      'montagem': '🔩',
      'all': '📋'
    };
    return icons[category] || '🔧';
  };

  const toggleAvailability = async () => {
    if (!user) return;
    
    try {
      const userRef = doc(db, 'users', user.uid);
      const newAvailability = !displayProfile.available;
      
      await updateDoc(userRef, {
        available: newAvailability
      });
      
      // Atualizar o profile state se ele existir
      if (profile) {
        setProfile(prev => prev ? ({
          ...prev,
          available: newAvailability
        }) : null);
      }
    } catch (error) {
      console.error('Erro ao atualizar disponibilidade:', error);
    }
  };  const filteredRequests = serviceRequests.filter(request => {
    const matchesSearch = request.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || request.category === filterCategory;
    
    // Filtrar por distância se a localização estiver disponível
    let withinDistance = true;
    if (location && request.location) {
      const distance = calculateDistance(
        location.latitude,
        location.longitude,
        request.location.latitude,
        request.location.longitude
      );
      withinDistance = distance <= 25; // 25km radius
      
      // Adicionar a distância calculada ao request para display
      (request as any).calculatedDistance = distance;
    }
    
    return matchesSearch && matchesCategory && withinDistance;
  });

  const categories = ['all', 'eletricista', 'encanador', 'pintor', 'pedreiro', 'jardineiro', 'faxineiro'];

  // Helper para formatar endereço
  const formatAddress = (address: any): string => {
    if (!address) return '';
    if (typeof address === 'string') return address;
    if (typeof address === 'object') {
      const { street, number, neighborhood, city, state, cep } = address;
      return `${street || ''} ${number || ''}, ${neighborhood || ''}, ${city || ''} - ${state || ''} ${cep || ''}`.trim();
    }
    return '';
  };

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'jobs', label: 'Trabalhos', icon: Briefcase },
    { id: 'schedule', label: 'Agenda', icon: Calendar },
    { id: 'wallet', label: 'Carteira', icon: Wallet },
    { id: 'messages', label: 'Mensagens', icon: MessageSquare },
    { id: 'profile', label: 'Perfil', icon: User },
    { id: 'analytics', label: 'Relatórios', icon: BarChart3 },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  // Timeout para autenticação
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (authLoading) {
        console.log('Auth timeout, assuming no user');
        setLoading(false);
      }
    }, 5000); // 5 segundos timeout

    return () => clearTimeout(timeout);
  }, [authLoading]);

  // Verifica autenticação com timeout
  if (authLoading && loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  // Dados do perfil com fallback 
  const displayProfile = profile ? {
    ...profile,
    address: formatAddress(profile.address) // Garante que address seja sempre string
  } : {
    name: user?.displayName || 'Carregando...',
    profession: 'Carregando...', 
    rating: 0,
    reviewsCount: 0,
    completedJobs: 0,
    available: true,
    email: user?.email || '',
    phone: '',
    cpf: '',
    address: '',
    experience: '',
    description: '',
    verified: false,
    status: 'loading'
  };

  // Log para debug
  console.log('Estado atual do perfil:', {
    user: !!user,
    userUid: user?.uid,
    profile: !!profile,
    profileData: profile,
    displayProfile
  });

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Mobile Header */}
      <div className="lg:hidden bg-neutral-black/95 backdrop-blur-sm border-b border-[var(--primary-orange)]/30 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-white p-2 hover:bg-neutral-black-light rounded-lg"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-xl font-bold text-white">Dashboard</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <div className="relative cursor-pointer">
              <Bell className="h-6 w-6 text-gray-400 hover:text-[var(--primary-orange)] transition-colors" />
              {unreadNotifications > 0 && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                </div>
              )}
            </div>
            <div className="w-8 h-8 bg-[var(--primary-orange)] rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-white">
                                {displayProfile.name.charAt(0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-50 w-64 h-screen bg-neutral-black/95 backdrop-blur-sm border-r border-[var(--primary-orange)]/30 transition-transform duration-300`}>
          <div className="p-6">
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center">
                <Award className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-white font-bold">AjeitaKi Pro</h2>
                <p className="text-sm text-gray-400">Profissional</p>
              </div>
            </div>

            {/* Profile Card */}
            <div className="bg-gray-800/50 rounded-xl p-4 mb-6">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-12 h-12 bg-[var(--primary-orange)] rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-white">
                    {displayProfile.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="text-white font-semibold">
                    {displayProfile.name === 'Carregando...' ? (
                      <span className="inline-block animate-pulse bg-gray-600 h-4 w-24 rounded"></span>
                    ) : displayProfile.name}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    {displayProfile.profession === 'Carregando...' ? (
                      <span className="inline-block animate-pulse bg-gray-600 h-3 w-16 rounded"></span>
                    ) : displayProfile.profession}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-1">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="text-white font-semibold">{displayProfile.rating || '0.0'}</span>
                  <span className="text-gray-400 text-xs">({displayProfile.reviewsCount || 0})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                    {displayProfile.available ? 'Disponível' : 'Indisponível'}
                  </div>
                  {displayProfile.status === 'loading' && (
                    <button 
                      onClick={() => window.location.reload()}
                      className="p-1 bg-blue-500/20 text-blue-400 rounded-full text-xs hover:bg-blue-500/30 transition-colors"
                      title="Recarregar dados do perfil"
                    >
                      <TrendingUp className="h-3 w-3" />
                    </button>
                  )}
                  <button 
                    onClick={async () => {
                      if (user) {
                        const userDoc = await getDoc(doc(db, 'users', user.uid));
                        console.log('Debug - Dados do documento:', userDoc.exists() ? userDoc.data() : 'Não existe');
                        alert('Verifique o console para dados de debug');
                      }
                    }}
                    className="p-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs hover:bg-yellow-500/30 transition-colors"
                    title="Debug - Ver dados no console"
                  >
                    🐛
                  </button>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="space-y-2">
              {sidebarItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/professional/${item.id === 'dashboard' ? 'dashboard' : item.id === 'jobs' ? 'jobs' : item.id === 'schedule' ? 'agenda' : item.id === 'wallet' ? 'carteira' : item.id === 'messages' ? 'chat' : item.id === 'profile' ? 'perfil' : item.id}`}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all hover:bg-gray-800/50 text-gray-300 hover:text-white`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            {/* Logout */}
            <div className="absolute bottom-6 left-6 right-6">
              <button className="flex items-center space-x-3 px-4 py-3 w-full rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
                <LogOut className="h-5 w-5" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 lg:ml-0">
          <div className="p-4 lg:p-8">
            {/* Header */}
            <div className="hidden lg:flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
                <p className="text-gray-400">
                  Bem-vindo de volta, {displayProfile.name === 'Carregando...' ? (
                    <span className="animate-pulse">carregando perfil...</span>
                  ) : displayProfile.name}!
                </p>
              </div>
              
              <div className="flex items-center space-x-4">
                <Link href="/professional/carteira" className="flex items-center space-x-2 bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-lg px-4 py-2 transition-all">
                  <Wallet className="h-5 w-5 text-[var(--primary-orange)]" />
                  <span className="text-white font-semibold">R$ {walletBalance.toFixed(2)}</span>
                </Link>
                <button 
                  onClick={toggleTheme}
                  className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
                >
                  {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>
                <div className="relative cursor-pointer">
                  <Bell className="h-6 w-6 text-gray-400 hover:text-[var(--primary-orange)] transition-colors" />
                  {unreadNotifications > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                    </div>
                  )}
                </div>
                <Link href="/professional/settings">
                  <Settings className="h-6 w-6 text-gray-400 hover:text-[var(--primary-orange)] cursor-pointer transition-colors" />
                </Link>
              </div>
            </div>

            {/* Status Toggle */}
            <div className="mb-6">
              <div className="bg-gradient-to-r from-green-500/10 to-green-600/10 border border-green-500/30 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      displayProfile.available 
                        ? 'bg-gradient-to-r from-green-500 to-green-600' 
                        : 'bg-gradient-to-r from-gray-500 to-gray-600'
                    }`}>
                      <Activity className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">
                        {displayProfile.available ? 'Disponível para Trabalhar' : 'Indisponível'}
                      </h3>
                      <p className="text-sm text-gray-300">
                        {displayProfile.available 
                          ? 'Você está recebendo novos pedidos' 
                          : 'Você não receberá novos pedidos'
                        }
                      </p>
                    </div>
                  </div>
                  
                  <button
                    onClick={toggleAvailability}
                    className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                      displayProfile.available 
                        ? 'bg-green-500 focus:ring-green-500' 
                        : 'bg-gray-600 focus:ring-gray-500'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                        displayProfile.available ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Enhanced Stats Grid - APENAS LARANJA/PRETO */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {/* Trabalhos Ativos */}
              <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Briefcase className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <span className="text-2xl font-black text-white">{acceptedJobs.length}</span>
                </div>
                <p className="text-white font-semibold text-sm">Trabalhos Ativos</p>
                <p className="text-gray-400 text-xs mt-1">Em andamento</p>
              </div>

              {/* Trabalhos Concluídos */}
              <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <CheckCircle className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <span className="text-2xl font-black text-white">{displayProfile.completedJobs || '0'}</span>
                </div>
                <p className="text-white font-semibold text-sm">Concluídos</p>
                <p className="text-gray-400 text-xs mt-1">Total finalizado</p>
              </div>

              {/* Avaliação */}
              <div className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Star className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <span className="text-2xl font-black text-white">{displayProfile.rating || '0.0'}</span>
                </div>
                <p className="text-white font-semibold text-sm">Avaliação</p>
                <p className="text-gray-400 text-xs mt-1">{displayProfile.reviewsCount || 0} avaliações</p>
              </div>

              {/* Carteira */}
              <Link href="/professional/carteira" className="group bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-2xl p-6 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Wallet className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <span className="text-xl font-black text-white">R$ {walletBalance.toFixed(2)}</span>
                </div>
                <p className="text-white font-semibold text-sm">Saldo</p>
                <p className="text-gray-400 text-xs mt-1">Clique para gerenciar</p>
              </Link>
            </div>

            {/* Location Section */}
            <div className="mb-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                  <LocationRequest compact={false} />
                </div>
                
                <div className="lg:col-span-2">
                  <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6 h-full">
                    <div className="flex items-center gap-3 mb-4">
                      <MapPin className="w-5 h-5 text-[var(--primary-orange)]" />
                      <h3 className="font-medium text-white">Área de Atuação</h3>
                    </div>

                    {!location ? (
                      <div className="text-center py-8">
                        <MapPin className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                        <p className="text-gray-400 text-sm">
                          Defina sua localização para receber trabalhos próximos
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="bg-neutral-black/50 rounded-lg p-4 border border-[var(--primary-orange)]/20">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-4 h-4 text-green-400" />
                            <span className="text-sm font-medium text-green-400">Localização Ativa</span>
                          </div>
                          <p className="text-sm text-gray-300">
                            {location.city}, {location.state}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Raio de atendimento: 25km
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="text-center p-3 bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-lg">
                            <p className="text-lg font-bold text-white">
                              {filteredRequests.length}
                            </p>
                            <p className="text-xs text-gray-400">Trabalhos próximos</p>
                          </div>
                          
                          <div className="text-center p-3 bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-lg">
                            <p className="text-lg font-bold text-[var(--primary-orange)]">
                              25km
                            </p>
                            <p className="text-xs text-gray-400">Raio máximo</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sponsors Section */}
            <SponsorsSection userType="professional" />

            {/* Available Jobs */}
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6 space-y-4 lg:space-y-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center">
                    <Briefcase className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Trabalhos Disponíveis</h2>
                    <p className="text-sm text-gray-400">
                      {filteredRequests.length} oportunidades {location ? 'próximas a você' : 'disponíveis'}
                    </p>
                  </div>
                </div>
                
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Enhanced Search */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar por título, descrição ou localização..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all"
                    />
                  </div>
                  
                  {/* Category Filter */}
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 min-w-[160px]"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>
                        {cat === 'all' ? '📋 Todas' : `${getCategoryIcon(cat)} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`}
                      </option>
                    ))}
                  </select>

                  {/* Status Indicator */}
                  <div className="flex items-center gap-2 px-4 py-3 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                    <span className="text-blue-400 text-sm font-medium whitespace-nowrap">
                      {filteredRequests.length} disponíveis
                    </span>
                  </div>
                </div>
              </div>

              {/* Enhanced Job Cards */}
              <div className="space-y-4 max-h-96 overflow-y-auto custom-scrollbar">
                {filteredRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Search className="h-10 w-10 text-gray-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">Nenhum trabalho encontrado</h3>
                    <p className="text-gray-400 text-sm">Ajuste os filtros ou tente novamente mais tarde</p>
                  </div>
                ) : (
                  filteredRequests.map((request) => (
                    <div key={request.id} className="group relative bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-5 hover:border-[var(--primary-orange)]/60 hover:shadow-xl transition-all duration-300">
                      {/* Priority Badge */}
                      <div className="absolute top-4 right-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                          request.urgency === 'urgent' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                          request.urgency === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                          'bg-green-500/20 text-green-400 border border-green-500/30'
                        }`}>
                          {request.urgency === 'urgent' && <Zap className="h-3 w-3" />}
                          {request.urgency === 'urgent' ? 'URGENTE' : 
                           request.urgency === 'medium' ? 'MÉDIO' : 'NORMAL'}
                        </span>
                      </div>

                      <div className="flex flex-col lg:flex-row lg:items-start justify-between space-y-4 lg:space-y-0 lg:space-x-6">
                        <div className="flex-1 pr-8">
                          {/* Header */}
                          <div className="flex items-start gap-3 mb-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                              <span className="text-white font-bold text-sm">
                                {getCategoryIcon(request.category)}
                              </span>
                            </div>
                            <div className="flex-1">
                              <h3 className="text-white font-bold text-lg leading-tight mb-1 group-hover:text-[var(--primary-orange)] transition-colors">
                                {request.title}
                              </h3>
                              <div className="flex items-center gap-2 text-sm text-gray-400">
                                <User className="h-3 w-3" />
                                <span>{request.clientName}</span>
                              </div>
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-gray-300 text-sm mb-4 leading-relaxed line-clamp-2">
                            {request.description}
                          </p>

                          {/* Job Details */}
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-[var(--primary-orange)]/20 rounded-lg flex items-center justify-center">
                                <DollarSign className="h-4 w-4 text-[var(--primary-orange)]" />
                              </div>
                              <div>
                                <p className="text-gray-400 text-xs">Valor</p>
                                <p className="font-semibold text-white">R$ {request.budget}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-[var(--primary-orange)]/20 rounded-lg flex items-center justify-center">
                                <MapPin className="h-4 w-4 text-[var(--primary-orange)]" />
                              </div>
                              <div>
                                <p className="text-gray-400 text-xs">Distância</p>
                                <p className="font-semibold text-white">
                                  {(request as any).calculatedDistance 
                                    ? `${(request as any).calculatedDistance.toFixed(1)}km` 
                                    : 'Próximo'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-[var(--primary-orange)]/20 rounded-lg flex items-center justify-center">
                                <Clock className="h-4 w-4 text-[var(--primary-orange)]" />
                              </div>
                              <div>
                                <p className="text-gray-400 text-xs">Publicado</p>
                                <p className="font-semibold text-white">Há 2h</p>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="flex flex-col gap-3 lg:flex-shrink-0">
                          <button className="w-full lg:w-auto px-4 py-2 bg-neutral-black-light/50 hover:bg-neutral-black-light/80 text-gray-300 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/50">
                            <Eye className="h-4 w-4" />
                            <span className="lg:hidden">Ver Detalhes</span>
                          </button>
                          <button 
                            onClick={() => openProposalModal(request)}
                            className="w-full lg:w-auto px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-bold transition-all duration-200 shadow-lg hover:shadow-xl hover:shadow-[var(--primary-orange)]/25 hover:scale-105 flex items-center justify-center gap-2"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Enviar Proposta
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🔥 MODAL DE PROPOSTA */}
      {showProposalModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Enviar Proposta</h3>
              <button
                onClick={() => setShowProposalModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Informações do Pedido */}
              <div className="bg-neutral-black/50 rounded-xl p-4">
                <h4 className="font-semibold text-white mb-2">{selectedRequest.title}</h4>
                <p className="text-gray-300 text-sm mb-2">{selectedRequest.description}</p>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>💰 R$ {selectedRequest.budget}</span>
                  <span>⏰ {selectedRequest.urgency}</span>
                </div>
              </div>

              {/* Valor da Proposta */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Valor da Proposta (R$)
                </label>
                <input
                  type="number"
                  value={proposalValue}
                  onChange={(e) => setProposalValue(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:border-[var(--primary-orange)] focus:outline-none"
                  placeholder="Ex: 120"
                />
              </div>

              {/* Duração Estimada */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Duração Estimada
                </label>
                <input
                  type="text"
                  value={proposalDuration}
                  onChange={(e) => setProposalDuration(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:border-[var(--primary-orange)] focus:outline-none"
                  placeholder="Ex: 2-4 horas"
                />
              </div>

              {/* Mensagem */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Mensagem para o Cliente
                </label>
                <textarea
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:border-[var(--primary-orange)] focus:outline-none resize-none"
                  placeholder="Explique sua proposta..."
                />
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowProposalModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateProposal}
                  disabled={creatingProposal || !proposalValue || !proposalMessage}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {creatingProposal ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      Enviar Proposta
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}

export default ProfessionalDashboard;
