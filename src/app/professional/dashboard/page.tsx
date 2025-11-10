'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { useLocation } from '@/hooks/useLocation';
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
import { formatDistance } from '@/services/location';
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
  photos?: string[];
  id?: string;
  userId?: string;
  bio?: string;
  avatar?: string;
  serviceAreas?: any[];
  specialties?: string[];
}

function ProfessionalDashboard() {
  // 🔥 TODOS OS HOOKS NO TOPO - ORDEM CORRETA
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { location } = useLocation();
  
  // 🔥 STATES PRINCIPAIS
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [loading, setLoading] = useState(true);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [acceptedJobs, setAcceptedJobs] = useState<any[]>([]);
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [filter, setFilter] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [walletBalance, setWalletBalance] = useState(2450.75);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  
  // 🔥 MODAL DE PROPOSTA
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [proposalValue, setProposalValue] = useState('');
  const [proposalMessage, setProposalMessage] = useState('');
  const [proposalDuration, setProposalDuration] = useState('');
  const [creatingProposal, setCreatingProposal] = useState(false);

  // 🔥 LOADING SIMPLES - PARAR APÓS 2 SEGUNDOS
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // 🔥 CARREGAR TEMA DO LOCALSTORAGE
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  // 🔥 VERIFICAÇÃO DE AUTENTICAÇÃO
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
              id: userDoc.id,
              userId: user.uid,
              name: userData.name || user.displayName || 'Profissional',
              email: userData.email || user.email || '',
              phone: userData.phone || '',
              profession: userData.profession || '',
              bio: userData.bio || '',
              avatar: userData.avatar || user.photoURL || '/default-avatar.png',
              address: userData.address || {},
              serviceAreas: userData.serviceAreas || [],
              rating: userData.rating || 0,
              reviewCount: userData.reviewCount || 0,
              available: userData.available ?? true,
              status: userData.status || 'active',
              specialties: userData.specialties || [],
            };
            setProfile(formattedProfile);
            setLoading(false); // Parar loading após carregar perfil
          } else {
            console.log('Usuário não é profissional, redirecionando para /cliente');
            router.push('/cliente');
          }
        } else {
          console.log('Documento de usuário não encontrado, redirecionando para /professional/onboarding');
          router.push('/professional/onboarding');
        }
      } catch (error) {
        console.error('Erro ao verificar acesso profissional:', error);
        // Em caso de erro, redirecionar para login ou mostrar mensagem de erro
        router.push('/professional/login');
      }
    };

    checkProfessionalAccess();
  }, [user, router, authLoading]);

  // 🔥 OUVIR PEDIDOS DISPONÍVEIS EM TEMPO REAL
  useEffect(() => {
    if (!user || !profile || authLoading) return;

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
  }, [user, profile, location, authLoading]);

  // 🔥 OUVIR MINHAS PROPOSTAS EM TEMPO REAL
  useEffect(() => {
    if (!user || authLoading) return;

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
  }, [user, authLoading]);

  // 🔥 OUVIR NOTIFICAÇÕES NÃO LIDAS EM TEMPO REAL
  useEffect(() => {
    if (!user || authLoading) return;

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
  }, [user, authLoading]);

  // 🔥 TIMEOUT PARA AUTENTICAÇÃO
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (authLoading) {
        console.log('Auth timeout, assuming no user');
        setLoading(false);
      }
    }, 5000); // 5 segundos timeout

    return () => clearTimeout(timeout);
  }, [authLoading]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    // Aplicar o tema ao documento
    document.documentElement.setAttribute('data-theme', newTheme);
    // Salvar no localStorage
    localStorage.setItem('theme', newTheme);
  };

  // 🔥 FUNÇÃO PARA FORMATAR ENDEREÇO
  const formatAddress = (address: any): string => {
    if (!address) return '';
    if (typeof address === 'string') return address;
    if (typeof address === 'object') {
      const { street, number, neighborhood, city, state, cep } = address;
      return `${street || ''} ${number || ''}, ${neighborhood || ''}, ${city || ''} - ${state || ''} ${cep || ''}`.trim();
    }
    return '';
  };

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

  // 🔥 RENDERIZAÇÃO CONDICIONAL APÓS TODOS OS HOOKS
  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // 🔥 DADOS DO PERFIL PARA EXIBIÇÃO
  const displayProfile = profile || {
    name: user?.displayName || 'Profissional',
    profession: 'Serviços',
    rating: 0,
    reviewsCount: 0,
    completedJobs: 0,
    available: true,
    email: user?.email || '',
    phone: '',
    bio: '',
    avatar: user?.photoURL || '/default-avatar.png'
  };

  const categories = ['all', 'eletricista', 'encanador', 'pintor', 'pedreiro', 'jardineiro', 'faxineiro'];

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: any } = {
      'eletricista': Zap,
      'encanador': Globe,
      'pintor': Target,
      'pedreiro': Shield,
      'jardineiro': Globe,
      'faxineiro': Target,
      'outros': Briefcase
    };
    const IconComponent = icons[category] || Briefcase;
    return <IconComponent className="h-5 w-5" />;
  };

  return (
    <div className="layout-professional min-h-screen pb-24" data-theme={theme}>
      {/* Mobile Header */}
      <div className="lg:hidden bg-neutral-black/95 backdrop-blur-sm border-b border-[var(--primary-orange)]/30 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-white">Dashboard</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleTheme}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            
            <Link href="/professional/notifications" className="relative">
              <Bell className="h-5 w-5 text-[var(--primary-orange)] hover:text-orange-400 transition-colors" />
              {unreadNotifications > 0 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                </div>
              )}
            </Link>
            
            <Link href="/professional/settings">
              <Settings className="h-5 w-5 text-gray-400 hover:text-white transition-colors" />
            </Link>
          </div>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between p-6 bg-neutral-black/95 backdrop-blur-sm border-b border-[var(--primary-orange)]/30">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-white">Dashboard Profissional</h1>
        </div>
        
        <div className="flex items-center space-x-4">
          <button 
            onClick={toggleTheme}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          
          <Link href="/professional/notifications" className="relative">
            <Bell className="h-5 w-5 text-[var(--primary-orange)] hover:text-orange-400 transition-colors" />
            {unreadNotifications > 0 && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
              </div>
            )}
          </Link>
          
          <Link href="/professional/settings">
            <Settings className="h-5 w-5 text-gray-400 hover:text-white transition-colors" />
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 lg:p-8">
        {/* Profile Section */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-full flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity">
                  {displayProfile.avatar && displayProfile.avatar !== '/default-avatar.png' ? (
                    <img 
                      src={displayProfile.avatar} 
                      alt={displayProfile.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-bold text-white">
                      {displayProfile.name.charAt(0)}
                    </span>
                  )}
                </div>
                <button 
                  onClick={() => {
                    // Simular upload de foto
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) {
                        // Aqui você pode implementar o upload real
                        console.log('Arquivo selecionado:', file.name);
                        alert('Funcionalidade de upload será implementada em breve!');
                      }
                    };
                    input.click();
                  }}
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-[var(--primary-orange)] rounded-full flex items-center justify-center hover:bg-orange-600 transition-colors"
                >
                  <Plus className="h-3 w-3 text-white" />
                </button>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{displayProfile.name}</h2>
                <p className="text-gray-400">{displayProfile.profession}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <div className="flex items-center space-x-1">
                    <Star className="h-4 w-4 text-yellow-400 fill-current" />
                    <span className="text-sm text-gray-300">{displayProfile.rating}</span>
                    <span className="text-xs text-gray-500">({displayProfile.reviewsCount})</span>
                  </div>
                  <div className="text-sm text-gray-400">
                    {displayProfile.completedJobs} trabalhos concluídos
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => {
                  // Toggle disponibilidade
                  const newAvailable = !displayProfile.available;
                  setProfile(prev => prev ? { ...prev, available: newAvailable } : null);
                  // Aqui você pode adicionar uma chamada para atualizar no Firebase
                  console.log('Disponibilidade alterada para:', newAvailable);
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  displayProfile.available 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-gray-600 hover:bg-gray-700 text-white'
                }`}
              >
                {displayProfile.available ? 'Disponível' : 'Indisponível'}
              </button>
              <Link 
                href="/professional/perfil"
                className="px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
              >
                Editar Perfil
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Pedidos Disponíveis</p>
                <p className="text-2xl font-bold text-white">{serviceRequests.length}</p>
              </div>
              <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                <Briefcase className="h-6 w-6 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Minhas Propostas</p>
                <p className="text-2xl font-bold text-white">{myProposals.length}</p>
              </div>
              <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                <MessageSquare className="h-6 w-6 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Trabalhos Ativos</p>
                <p className="text-2xl font-bold text-white">{acceptedJobs.length}</p>
              </div>
              <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                <Briefcase className="h-6 w-6 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <Link href="/professional/carteira" className="flex-1">
                <div>
                  <p className="text-gray-400 text-sm">Saldo Carteira</p>
                  <p className="text-2xl font-bold text-white">R$ {walletBalance.toFixed(2)}</p>
                </div>
              </Link>
              <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                <Wallet className="h-6 w-6 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>
        </div>


        {/* Service Requests */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">Pedidos Disponíveis</h2>
            <div className="flex items-center space-x-3">
              <select 
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white text-sm"
              >
                <option value="all">Todas as categorias</option>
                <option value="eletricista">Eletricista</option>
                <option value="encanador">Encanador</option>
                <option value="pintor">Pintor</option>
                <option value="pedreiro">Pedreiro</option>
                <option value="jardineiro">Jardineiro</option>
                <option value="faxineiro">Faxineiro</option>
              </select>
            </div>
          </div>

          {serviceRequests.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Nenhum pedido disponível</h3>
              <p className="text-gray-400">Novos pedidos aparecerão aqui quando estiverem disponíveis</p>
            </div>
          ) : (
            <div className="space-y-4">
              {serviceRequests.map((request) => (
                <div key={request.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-6 hover:border-[var(--primary-orange)]/40 transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                          <span className="text-white">
                            {getCategoryIcon(request.category)}
                          </span>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-white font-bold text-lg leading-tight mb-1">
                            {request.title}
                          </h3>
                          <p className="text-gray-300 text-sm mb-2">{request.description}</p>
                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            {/* Foto de perfil do cliente */}
                            {(() => {
                              const clientPhoto = request.client?.photoURL || request.client?.avatar;
                              const clientName = request.client?.name || 'Cliente';
                              
                              if (clientPhoto) {
                                return (
                                  <span className="flex items-center gap-2">
                                    <img 
                                      src={clientPhoto} 
                                      alt={clientName}
                                      className="w-6 h-6 rounded-full object-cover border border-[var(--primary-orange)]/30"
                                      onError={(e) => {
                                        // Se a imagem falhar, mostrar inicial
                                        const target = e.target as HTMLImageElement;
                                        target.style.display = 'none';
                                        const parent = target.parentElement;
                                        if (parent) {
                                          const fallback = document.createElement('div');
                                          fallback.className = 'w-6 h-6 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-xs font-bold';
                                          fallback.textContent = clientName.charAt(0).toUpperCase();
                                          parent.insertBefore(fallback, target);
                                        }
                                      }}
                                    />
                                    <span>{clientName}</span>
                                  </span>
                                );
                              } else {
                                return (
                                  <span className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-xs font-bold">
                                      {clientName.charAt(0).toUpperCase()}
                                    </div>
                                    <span>{clientName}</span>
                                  </span>
                                );
                              }
                            })()}
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              R$ {request.budget}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {request.urgency}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {formatAddress(request.location)}
                            </span>
                            {/* Exibir distância se disponível */}
                            {'distance' in request && typeof (request as any).distance === 'number' && (
                              <span className="flex items-center gap-1 text-[var(--primary-orange)]">
                                📍 {formatDistance((request as any).distance)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2 ml-4">
                      <button 
                        onClick={() => openProposalModal(request)}
                        className="px-4 py-2 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg font-medium transition-all flex items-center gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Enviar Proposta
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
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