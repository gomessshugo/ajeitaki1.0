'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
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
import OnboardingTour, { useTourCompleted } from '@/components/OnboardingTour';

// 🔥 IMPORTAR NOVOS SERVICES
import { 
  ServiceRequest,
  listenToAvailableRequests,
  listenToProfessionalActiveJobs,
  startService,
  completeService
} from '@/services/serviceRequests';
import { formatDistance } from '@/services/location';
import { 
  Proposal, 
  createProposal,
  listenToServiceProposals,
  listenToProfessionalProposals
} from '@/services/proposals';
import { listenToUnreadCount } from '@/services/notifications';
import { getProfessionalMonthlyEarnings } from '@/services/payments';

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
}

function ProfessionalDashboard() {
  // 🔥 TODOS OS HOOKS NO TOPO - ORDEM CORRETA
  const router = useRouter();
  const { user } = useAuth();
  const [authLoading, setAuthLoading] = useState(false);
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
  const [walletBalance, setWalletBalance] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [categories, setCategories] = useState<Array<{id: string; name: string; icon?: string}>>([]);
  const [startingJobId, setStartingJobId] = useState<string | null>(null);
  const [monthlyEarnings, setMonthlyEarnings] = useState<{
    received: number;
    pending: number;
    total: number;
    previousMonth: {
      received: number;
      pending: number;
      total: number;
    };
  } | null>(null);
  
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
              experience: userData.experience || '',
              description: userData.description || userData.bio || '',
              bio: userData.bio || '',
              avatar: userData.avatar || user.photoURL || '/default-avatar.png',
              address: userData.address || {},
              serviceAreas: userData.serviceAreas || [],
              rating: userData.rating || 0,
              reviewsCount: userData.reviewsCount || userData.reviewCount || 0,
              completedJobs: userData.completedJobs || 0,
              verified: userData.verified || false,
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
  }, [user, router]);

  // 🔥 LISTENER EM TEMPO REAL PARA ATUALIZAÇÕES DO PERFIL (incluindo disponibilidade)
  useEffect(() => {
    if (!user || authLoading) return;

    console.log('🔥 Iniciando listener de perfil em tempo real');

    const userDocRef = doc(db, 'users', user.uid);
    
    const unsubscribe = onSnapshot(userDocRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const userData = docSnapshot.data();
        
        // Atualizar apenas o campo 'available' se o perfil já existir
        // Isso evita sobrescrever o estado quando o usuário atualiza a disponibilidade
        setProfile(prev => {
          if (prev) {
            return {
              ...prev,
              available: userData.available ?? prev.available,
              // Atualizar outros campos também se necessário
              rating: userData.rating ?? prev.rating,
              reviewsCount: userData.reviewsCount ?? userData.reviewCount ?? prev.reviewsCount,
            };
          }
          return prev;
        });
        
        console.log('📥 Perfil atualizado em tempo real. Disponibilidade:', userData.available);
      }
    }, (error) => {
      console.error('❌ Erro no listener de perfil:', error);
    });

    return () => {
      console.log('🛑 Removendo listener de perfil');
      unsubscribe();
    };
  }, [user, authLoading]);

  // 🔥 OUVIR PEDIDOS DISPONÍVEIS EM TEMPO REAL
  useEffect(() => {
    if (!user || authLoading) return;

    console.log('🔥 Iniciando listener de pedidos disponíveis');

    // Ouvir TODOS os pedidos abertos (sem filtrar por categoria)
    // Passar localização com cidade para filtrar por cidade
    const locationData = location ? {
      lat: location.latitude,
      lng: location.longitude,
      city: location.city // Incluir cidade para filtro por cidade
    } : undefined;
    
    const unsubscribeRequests = listenToAvailableRequests(
      undefined, // Sem categoria específica - buscar todos
      locationData, // Localização com cidade (opcional)
      (requests) => {
        console.log('📥 Novos pedidos recebidos:', requests.length);
        // Filtrar apenas pedidos com status 'open' ou 'in_negotiation'
        const openRequests = requests.filter(r => r.status === 'open' || r.status === 'in_negotiation');
        setServiceRequests(openRequests);
        setLoading(false);
      }
    );

    return () => {
      console.log('🛑 Removendo listener de pedidos');
      unsubscribeRequests();
    };
  }, [user, location, authLoading]);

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

  // 🔥 OUVIR TRABALHOS ATIVOS DO PROFISSIONAL
  useEffect(() => {
    if (!user || authLoading) return;

    console.log('🔥 Iniciando listener de trabalhos ativos');

    const unsubscribeActiveJobs = listenToProfessionalActiveJobs(
      user.uid,
      (jobs) => {
        console.log('📥 Trabalhos ativos recebidos:', jobs.length);
        setAcceptedJobs(jobs);
      }
    );

    return () => {
      console.log('🛑 Removendo listener de trabalhos ativos');
      unsubscribeActiveJobs();
    };
  }, [user, authLoading]);

  // 🔥 BUSCAR GANHOS DO MÊS
  useEffect(() => {
    if (!user || authLoading) return;

    const loadMonthlyEarnings = async () => {
      try {
        const earnings = await getProfessionalMonthlyEarnings(user.uid);
        setMonthlyEarnings(earnings);
      } catch (error) {
        console.error('❌ Erro ao buscar ganhos mensais:', error);
      }
    };

    loadMonthlyEarnings();
    
    // Atualizar a cada minuto
    const interval = setInterval(loadMonthlyEarnings, 60000);
    
    return () => clearInterval(interval);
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

  // 🔥 FUNÇÃO PARA FORMATAR BUDGET
  const formatBudget = (budget: any): string => {
    if (!budget) return 'R$ 0,00';
    if (typeof budget === 'number') {
      return `R$ ${budget.toFixed(2).replace('.', ',')}`;
    }
    if (typeof budget === 'object' && budget.min !== undefined && budget.max !== undefined) {
      return `R$ ${budget.min.toFixed(2).replace('.', ',')} - R$ ${budget.max.toFixed(2).replace('.', ',')}`;
    }
    if (typeof budget === 'object' && budget.min !== undefined) {
      return `R$ ${budget.min.toFixed(2).replace('.', ',')}+`;
    }
    return 'R$ 0,00';
  };

  // 🔥 FUNÇÃO PARA OBTER VALOR NUMÉRICO DO BUDGET
  const getBudgetValue = (budget: any): number => {
    if (typeof budget === 'number') return budget;
    if (typeof budget === 'object' && budget.min !== undefined) return budget.min;
    return 0;
  };

  // 🔥 FUNÇÃO PARA ABRIR MODAL DE PROPOSTA
  const openProposalModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    const budgetValue = getBudgetValue(request.budget);
    setProposalValue(budgetValue.toString());
    setProposalMessage(`Olá! Posso realizar este serviço por ${formatBudget(request.budget)}. Tenho experiência na área e posso começar imediatamente.`);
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
        professionalEmail: user.email || '',
        price: parseFloat(proposalValue),
        estimatedTime: proposalDuration,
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
      
      } catch (error: any) {
        console.error('❌ Erro ao criar proposta:', error);
        alert(error.message || 'Erro ao enviar proposta. Tente novamente.');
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
        {/* Profile Section - Compacto */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-full flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity">
                  {displayProfile.avatar && displayProfile.avatar !== '/default-avatar.png' ? (
                    <img 
                      src={displayProfile.avatar} 
                      alt={displayProfile.name}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-lg sm:text-xl font-bold text-white">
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
                  className="absolute -bottom-0.5 -right-0.5 w-5 h-5 sm:w-6 sm:h-6 bg-[var(--primary-orange)] rounded-full flex items-center justify-center hover:bg-orange-600 transition-colors"
                >
                  <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg font-bold text-white truncate">{displayProfile.name}</h2>
                <p className="text-xs sm:text-sm text-gray-400 truncate">{displayProfile.profession}</p>
                <div className="flex items-center space-x-3 sm:space-x-4 mt-1">
                  <div className="flex items-center space-x-1">
                    <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-400 fill-current" />
                    <span className="text-xs sm:text-sm text-gray-300">{displayProfile.rating}</span>
                    <span className="text-xs text-gray-500">({displayProfile.reviewsCount})</span>
                  </div>
                  <div className="text-xs sm:text-sm text-gray-400">
                    {displayProfile.completedJobs} concluídos
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 sm:space-x-3">
              <button 
                id="tour-availability-toggle"
                onClick={async () => {
                  if (!user || !profile) return;
                  
                  const newAvailable = !displayProfile.available;
                  
                  try {
                    // Atualizar estado local IMEDIATAMENTE para feedback visual
                    setProfile(prev => prev ? { ...prev, available: newAvailable } : null);
                    
                    // Atualizar no Firestore
                    await updateDoc(doc(db, 'users', user.uid), {
                      available: newAvailable,
                      updatedAt: serverTimestamp()
                    });
                    
                    console.log('✅ Disponibilidade atualizada para:', newAvailable);
                    
                    // Verificar se foi salvo corretamente após 1 segundo
                    setTimeout(async () => {
                      try {
                        const userDoc = await getDoc(doc(db, 'users', user.uid));
                        if (userDoc.exists()) {
                          const savedAvailable = userDoc.data().available;
                          if (savedAvailable !== newAvailable) {
                            console.warn('⚠️ Disponibilidade não foi salva corretamente. Tentando novamente...');
                            await updateDoc(doc(db, 'users', user.uid), {
                              available: newAvailable,
                              updatedAt: serverTimestamp()
                            });
                          }
                        }
                      } catch (verifyError) {
                        console.error('❌ Erro ao verificar disponibilidade:', verifyError);
                      }
                    }, 1000);
                  } catch (error: any) {
                    console.error('❌ Erro ao atualizar disponibilidade:', error);
                    // Reverter estado local em caso de erro
                    setProfile(prev => prev ? { ...prev, available: !newAvailable } : null);
                    alert('Erro ao atualizar disponibilidade. Tente novamente.');
                  }
                }}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  displayProfile.available 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-gray-600 hover:bg-gray-700 text-white'
                }`}
              >
                {displayProfile.available ? 'Disponível' : 'Indisponível'}
              </button>
              <Link 
                href="/professional/perfil"
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg text-xs sm:text-sm font-medium transition-colors"
              >
                Editar Perfil
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Cards - Layout Compacto */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Pedidos</p>
                <p className="text-lg sm:text-xl font-bold text-white">{serviceRequests.length}</p>
              </div>
              <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0 ml-2">
                <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Propostas</p>
                <p className="text-lg sm:text-xl font-bold text-white">{myProposals.length}</p>
              </div>
              <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0 ml-2">
                <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Ativos</p>
                <p className="text-lg sm:text-xl font-bold text-white">{acceptedJobs.length}</p>
              </div>
              <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0 ml-2">
                <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <Link href="/professional/carteira" className="flex items-center justify-between w-full">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Carteira</p>
                <p className="text-lg sm:text-xl font-bold text-white truncate">R$ {walletBalance.toFixed(2)}</p>
              </div>
              <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0 ml-2">
                <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              </div>
            </Link>
          </div>
        </div>

        {/* 🔥 Widget de Trabalho Ativo */}
        {acceptedJobs.length > 0 && (
          <div id="tour-active-jobs" className="bg-gradient-to-r from-[var(--primary-orange)]/20 to-orange-600/20 border-2 border-[var(--primary-orange)]/50 rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-[var(--primary-orange)]/30 rounded-xl flex-shrink-0">
                <Briefcase className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                  {acceptedJobs.length === 1 ? 'Trabalho Ativo' : `${acceptedJobs.length} Trabalhos Ativos`}
                </h3>
                {acceptedJobs.slice(0, 1).map((job) => {
                  const isInProgress = job.status === 'in_progress';
                  const isStarting = startingJobId === job.id;
                  
                  return (
                    <div key={job.id} className="space-y-4">
                      <div className="bg-neutral-black/50 rounded-xl p-4 border border-[var(--primary-orange)]/30">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-white font-semibold mb-1 truncate">{job.title}</h4>
                            <p className="text-gray-300 text-sm line-clamp-2">{job.description}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs sm:text-sm text-gray-400">
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3 sm:h-4 sm:w-4" />
                                {job.clientName || 'Cliente'}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                                {job.location?.city || 'Localização'}
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4" />
                                {formatBudget(job.budget)}
                              </span>
                            </div>
                          </div>
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${
                            job.status === 'accepted' 
                              ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}>
                            {job.status === 'accepted' ? 'Aceito' : 'Em Andamento'}
                          </span>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4">
                          {job.status === 'accepted' && (
                            <button
                              onClick={async () => {
                                if (!confirm('Tem certeza que deseja iniciar este trabalho? O cliente será notificado.')) {
                                  return;
                                }
                                
                                setStartingJobId(job.id);
                                try {
                                  await startService(job.id, user?.uid, user?.displayName || 'Profissional');
                                  alert('✅ Trabalho iniciado com sucesso! O cliente foi notificado.');
                                } catch (error: any) {
                                  console.error('❌ Erro ao iniciar serviço:', error);
                                  alert(error.message || 'Erro ao iniciar trabalho. Tente novamente.');
                                } finally {
                                  setStartingJobId(null);
                                }
                              }}
                              disabled={isStarting}
                              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isStarting ? (
                                <>
                                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                                  <span>Iniciando...</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="h-4 w-4 flex-shrink-0" />
                                  <span>Iniciar Trabalho</span>
                                </>
                              )}
                            </button>
                          )}
                          
                          {isInProgress && (
                            <button
                              onClick={async () => {
                                router.push(`/professional/jobs?action=complete&id=${job.id}`);
                              }}
                              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
                            >
                              <CheckCircle className="h-4 w-4 flex-shrink-0" />
                              <span>Marcar Concluído</span>
                            </button>
                          )}
                          
                          <Link
                            href={`/professional/chat?service=${job.id}`}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-neutral-black-light hover:bg-neutral-black border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/50 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
                          >
                            <MessageSquare className="h-4 w-4 flex-shrink-0" />
                            <span>Chat</span>
                          </Link>
                          
                          <Link
                            href={`/professional/jobs`}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-neutral-black-light hover:bg-neutral-black border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/50 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
                          >
                            <Eye className="h-4 w-4 flex-shrink-0" />
                            <span>Ver Detalhes</span>
                          </Link>
                        </div>
                      </div>
                      
                      {acceptedJobs.length > 1 && (
                        <div className="text-center">
                          <Link
                            href="/professional/jobs"
                            className="text-[var(--primary-orange)] hover:text-orange-400 text-sm font-semibold transition-colors"
                          >
                            Ver mais {acceptedJobs.length - 1} trabalho{acceptedJobs.length - 1 > 1 ? 's' : ''}...
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 🔥 Widget de Ganhos do Mês */}
        {monthlyEarnings && (
          <div id="tour-monthly-earnings" className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
                Ganhos do Mês
              </h3>
              <span className="text-xs sm:text-sm text-gray-400">
                {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {/* Total Recebido */}
              <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs sm:text-sm text-gray-300">Recebido</span>
                  <CheckCircle className="h-4 w-4 text-green-400" />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-white">
                  R$ {monthlyEarnings.received.toFixed(2).replace('.', ',')}
                </p>
                {monthlyEarnings.previousMonth.received > 0 && (
                  <p className={`text-xs mt-1 ${
                    monthlyEarnings.received >= monthlyEarnings.previousMonth.received
                      ? 'text-green-400'
                      : 'text-red-400'
                  }`}>
                    {monthlyEarnings.received >= monthlyEarnings.previousMonth.received ? '↑' : '↓'} 
                    {Math.abs(
                      ((monthlyEarnings.received - monthlyEarnings.previousMonth.received) / monthlyEarnings.previousMonth.received) * 100
                    ).toFixed(1)}% vs mês anterior
                  </p>
                )}
              </div>

              {/* Pendente */}
              <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs sm:text-sm text-gray-300">Pendente</span>
                  <Clock className="h-4 w-4 text-yellow-400" />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-white">
                  R$ {monthlyEarnings.pending.toFixed(2).replace('.', ',')}
                </p>
                <p className="text-xs text-gray-400 mt-1">Aguardando liberação</p>
              </div>

              {/* Total */}
              <div className="bg-gradient-to-br from-[var(--primary-orange)]/20 to-orange-600/20 border border-[var(--primary-orange)]/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs sm:text-sm text-gray-300">Total</span>
                  <TrendingUp className="h-4 w-4 text-[var(--primary-orange)]" />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-white">
                  R$ {monthlyEarnings.total.toFixed(2).replace('.', ',')}
                </p>
                {monthlyEarnings.previousMonth.total > 0 && (
                  <p className={`text-xs mt-1 ${
                    monthlyEarnings.total >= monthlyEarnings.previousMonth.total
                      ? 'text-green-400'
                      : 'text-red-400'
                  }`}>
                    {monthlyEarnings.total >= monthlyEarnings.previousMonth.total ? '↑' : '↓'} 
                    {Math.abs(
                      ((monthlyEarnings.total - monthlyEarnings.previousMonth.total) / monthlyEarnings.previousMonth.total) * 100
                    ).toFixed(1)}% vs mês anterior
                  </p>
                )}
              </div>
            </div>

            {/* Gráfico Simples de Barras */}
            {monthlyEarnings.total > 0 && (
              <div className="mt-4">
                <div className="flex items-end gap-2 h-24">
                  {/* Barra Recebido */}
                  <div className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-gradient-to-t from-green-600 to-green-500 rounded-t-lg transition-all"
                      style={{ 
                        height: `${Math.min((monthlyEarnings.received / monthlyEarnings.total) * 100, 100)}%`,
                        minHeight: monthlyEarnings.received > 0 ? '8px' : '0'
                      }}
                    />
                    <span className="text-xs text-gray-400 mt-1">Recebido</span>
                  </div>
                  
                  {/* Barra Pendente */}
                  <div className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-gradient-to-t from-yellow-600 to-yellow-500 rounded-t-lg transition-all"
                      style={{ 
                        height: `${Math.min((monthlyEarnings.pending / monthlyEarnings.total) * 100, 100)}%`,
                        minHeight: monthlyEarnings.pending > 0 ? '8px' : '0'
                      }}
                    />
                    <span className="text-xs text-gray-400 mt-1">Pendente</span>
                  </div>
                </div>
              </div>
            )}

            {/* Comparação com Mês Anterior */}
            {monthlyEarnings.previousMonth.total > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--primary-orange)]/20">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Comparado ao mês anterior:</span>
                  <span className={`font-semibold ${
                    monthlyEarnings.total >= monthlyEarnings.previousMonth.total
                      ? 'text-green-400'
                      : 'text-red-400'
                  }`}>
                    {monthlyEarnings.total >= monthlyEarnings.previousMonth.total ? '+' : ''}
                    R$ {Math.abs(monthlyEarnings.total - monthlyEarnings.previousMonth.total).toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 🔥 Minhas Propostas Enviadas */}
        {myProposals.length > 0 && (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <MessageSquare className="h-6 w-6 text-[var(--primary-orange)]" />
                Minhas Propostas ({myProposals.length})
              </h2>
              <Link
                href="/professional/jobs"
                className="text-sm text-[var(--primary-orange)] hover:text-orange-400 transition-colors"
              >
                Ver todas
              </Link>
            </div>
            
            <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
              {myProposals.slice(0, 5).map((proposal) => {
                const statusColors = {
                  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
                  accepted: 'bg-green-500/20 text-green-300 border-green-500/30',
                  rejected: 'bg-red-500/20 text-red-300 border-red-500/30',
                  cancelled: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                };
                
                const statusLabels = {
                  pending: 'Pendente',
                  accepted: 'Aceita',
                  rejected: 'Recusada',
                  cancelled: 'Cancelada'
                };
                
                return (
                  <div
                    key={proposal.id}
                    className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4 hover:border-[var(--primary-orange)]/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${
                            statusColors[proposal.status as keyof typeof statusColors] || statusColors.pending
                          }`}>
                            {statusLabels[proposal.status as keyof typeof statusLabels] || 'Pendente'}
                          </span>
                          <span className="text-sm text-gray-400">
                            {proposal.createdAt?.toDate ? 
                              proposal.createdAt.toDate().toLocaleDateString('pt-BR') : 
                              'Data não disponível'
                            }
                          </span>
                        </div>
                        <p className="text-gray-300 text-sm mb-2 line-clamp-2">{proposal.message}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4" />
                            R$ {typeof proposal.price === 'number' ? proposal.price.toFixed(2) : '0,00'}
                          </span>
                          {proposal.estimatedTime && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {proposal.estimatedTime}
                            </span>
                          )}
                        </div>
                      </div>
                      <Link
                        href={`/professional/jobs/${proposal.serviceRequestId}`}
                        className="px-3 py-1.5 bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 text-[var(--primary-orange)] rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        Ver Pedido
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {myProposals.length > 5 && (
              <div className="mt-4 text-center">
                <Link
                  href="/professional/jobs"
                  className="text-[var(--primary-orange)] hover:text-orange-400 text-sm font-semibold transition-colors"
                >
                  Ver mais {myProposals.length - 5} proposta{myProposals.length - 5 > 1 ? 's' : ''}...
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Service Requests */}
        <div id="tour-available-requests" className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-white">Pedidos Disponíveis</h2>
            <div className="relative">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <Filter className="h-4 w-4 text-[var(--primary-orange)]" />
              </div>
              <select 
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full sm:w-auto pl-10 pr-10 py-2.5 bg-neutral-black border border-[var(--primary-orange)]/30 rounded-xl text-white text-sm appearance-none cursor-pointer hover:border-[var(--primary-orange)]/50 focus:border-[var(--primary-orange)] focus:outline-none transition-colors"
              >
                <option value="all" className="bg-neutral-black">Todas as categorias</option>
                <option value="eletricista" className="bg-neutral-black">Eletricista</option>
                <option value="encanador" className="bg-neutral-black">Encanador</option>
                <option value="pintor" className="bg-neutral-black">Pintor</option>
                <option value="pedreiro" className="bg-neutral-black">Pedreiro</option>
                <option value="jardineiro" className="bg-neutral-black">Jardineiro</option>
                <option value="faxineiro" className="bg-neutral-black">Faxineiro</option>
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
                <div key={request.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4 sm:p-6 hover:border-[var(--primary-orange)]/40 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                          <span className="text-white">
                            {getCategoryIcon(request.category)}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-bold text-lg leading-tight mb-1">
                            {request.title}
                          </h3>
                          <p className="text-gray-300 text-sm mb-2 line-clamp-2">{request.description}</p>
                          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-gray-400">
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
                              {(() => {
                                if (typeof request.budget === 'number') {
                                  return `R$ ${request.budget.toFixed(2).replace('.', ',')}`;
                                }
                                if (typeof request.budget === 'object' && request.budget !== null) {
                                  const budgetObj = request.budget as { min?: number; max?: number };
                                  if (budgetObj.min !== undefined && budgetObj.max !== undefined) {
                                    return `R$ ${budgetObj.min.toFixed(2).replace('.', ',')} - R$ ${budgetObj.max.toFixed(2).replace('.', ',')}`;
                                  }
                                  if (budgetObj.min !== undefined) {
                                    return `R$ ${budgetObj.min.toFixed(2).replace('.', ',')}+`;
                                  }
                                }
                                return 'R$ 0,00';
                              })()}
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
                    
                    <div className="flex sm:flex-col gap-2 sm:ml-4 w-full sm:w-auto">
                      <button 
                        onClick={() => openProposalModal(request)}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary-orange)]/20"
                      >
                        <CheckCircle className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm sm:text-base">Enviar Proposta</span>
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
                  <span>💰 {formatBudget(selectedRequest.budget)}</span>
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

      {/* 🔥 Tour de Onboarding */}
      <OnboardingTour
        tourId="professional-dashboard"
        theme={theme}
        steps={[
          {
            id: 'welcome',
            target: 'body',
            title: 'Bem-vindo ao AjeitaKi! 👋',
            description: 'Vamos fazer um tour rápido pelo seu dashboard profissional. Você pode pular a qualquer momento.',
            position: 'center'
          },
          {
            id: 'availability',
            target: '#tour-availability-toggle',
            title: '1. Fique Disponível',
            description: 'Ative este botão para aparecer nos resultados de busca. Quando estiver indisponível, você não receberá novos pedidos.',
            position: 'auto'
          },
          {
            id: 'active-jobs',
            target: '#tour-active-jobs',
            title: '2. Seus Trabalhos Ativos',
            description: 'Aqui você vê os trabalhos que foram aceitos. Você pode iniciar, concluir e conversar com o cliente diretamente.',
            position: 'auto'
          },
          {
            id: 'earnings',
            target: '#tour-monthly-earnings',
            title: '3. Seus Ganhos',
            description: 'Acompanhe quanto você ganhou este mês, o que está pendente e compare com o mês anterior.',
            position: 'auto'
          },
          {
            id: 'requests',
            target: '#tour-available-requests',
            title: '4. Pedidos Disponíveis',
            description: 'Aqui aparecem todos os pedidos de clientes na sua cidade. Você pode enviar propostas para os que interessarem.',
            position: 'auto'
          },
          {
            id: 'navigation',
            target: 'nav',
            title: '5. Navegação',
            description: 'Use o menu inferior para acessar Trabalhos, Agenda, Carteira, Chat e Perfil. Tudo ao alcance dos seus dedos!',
            position: 'auto'
          }
        ]}
        onComplete={() => {
          console.log('✅ Tour completado!');
        }}
        onSkip={() => {
          console.log('⏭️ Tour pulado');
        }}
      />
    </div>
  );
}

export default ProfessionalDashboard;