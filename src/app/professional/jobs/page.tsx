'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase, Award, Settings, Sun, Moon, Clock, DollarSign,
  MapPin, CheckCircle, XCircle, Eye, User, Bell, Wallet, MessageSquare
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { formatDistance } from '@/services/location';

interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  clientName: string;
  clientId: string;
  client?: {
    id: string;
    name: string;
    email?: string;
    photoURL?: string;
    avatar?: string;
  };
  status: string;
  budget: number;
  createdAt: any;
  category: string;
  urgency: string;
  location: any;
  professionalId?: string;
}

interface Proposal {
  id: string;
  serviceRequestId: string;
  professionalId: string;
  professionalName: string;
  value: number;
  estimatedDuration: string;
  message: string;
  status: string;
  createdAt: any;
}

export default function ProfessionalJobsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');

  // 🔥 CARREGAR TEMA DO LOCALSTORAGE
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  };

  // 🔥 CARREGAR SERVIÇOS REAIS DO FIRESTORE
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Carregando TODOS os pedidos disponíveis para profissional:', user.uid);

    // Buscar TODOS os pedidos (não apenas os atribuídos)
    const q = query(
      collection(db, 'service_requests'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const requests: ServiceRequest[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        requests.push({ id: doc.id, ...data } as ServiceRequest);
      });
      console.log('📥 TODOS os pedidos carregados:', requests.length);
      console.log('📋 Pedidos encontrados:', requests.map(r => ({ id: r.id, title: r.title, status: r.status, professionalId: r.professionalId })));
      setServiceRequests(requests);
      setLoading(false);
    }, (error) => {
      console.error('❌ Erro ao carregar serviços:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 🔥 CARREGAR PROPOSTAS REAIS DO FIRESTORE
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Carregando propostas reais do profissional:', user.uid);

    const q = query(
      collection(db, 'proposals'),
      where('professionalId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const proposals: Proposal[] = [];
      querySnapshot.forEach((doc) => {
        proposals.push({ id: doc.id, ...doc.data() } as Proposal);
      });
      console.log('📥 Propostas reais carregadas:', proposals.length);
      setMyProposals(proposals);
    }, (error) => {
      console.error('❌ Erro ao carregar propostas:', error);
    });

    return () => unsubscribe();
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'accepted':
        return 'bg-green-500/20 text-green-400';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400';
      case 'rejected':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'accepted':
        return 'Aceito';
      case 'completed':
        return 'Concluído';
      case 'rejected':
        return 'Rejeitado';
      default:
        return status;
    }
  };

  const formatAddress = (address: any): string => {
    if (!address) return '';
    if (typeof address === 'string') return address;
    if (typeof address === 'object') {
      const { street, number, neighborhood, city, state, cep } = address;
      return `${street || ''} ${number || ''}, ${neighborhood || ''}, ${city || ''} - ${state || ''} ${cep || ''}`.trim();
    }
    return '';
  };

  const filteredRequests = serviceRequests.filter(request => {
    if (filter === 'all') return true;
    if (filter === 'pending') return request.status === 'pending';
    if (filter === 'accepted') return request.status === 'accepted';
    if (filter === 'completed') return request.status === 'completed';
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-white">Carregando trabalhos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-professional min-h-screen pb-24" data-theme={theme}>
      {/* Header */}
      <div className="bg-neutral-black/95 backdrop-blur-sm border-b border-[var(--primary-orange)]/30 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-white">Pedidos Disponíveis</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleTheme}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            
            <Link href="/professional/settings">
              <Settings className="h-5 w-5 text-gray-400 hover:text-white transition-colors" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 lg:p-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total de Trabalhos</p>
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
                <p className="text-gray-400 text-sm">Pendentes</p>
                <p className="text-2xl font-bold text-white">{serviceRequests.filter(r => r.status === 'pending').length}</p>
              </div>
              <div className="p-3 bg-yellow-500/20 rounded-xl">
                <Clock className="h-6 w-6 text-yellow-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Aceitos</p>
                <p className="text-2xl font-bold text-white">{serviceRequests.filter(r => r.status === 'accepted').length}</p>
              </div>
              <div className="p-3 bg-green-500/20 rounded-xl">
                <CheckCircle className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Concluídos</p>
                <p className="text-2xl font-bold text-white">{serviceRequests.filter(r => r.status === 'completed').length}</p>
              </div>
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <Award className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-1 bg-neutral-black-light/50 rounded-xl p-1 mb-6">
          {[
            { key: 'all', label: 'Todos' },
            { key: 'pending', label: 'Pendentes' },
            { key: 'accepted', label: 'Aceitos' },
            { key: 'completed', label: 'Concluídos' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as any)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === tab.key
                  ? 'bg-[var(--primary-orange)] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Jobs List */}
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">
                {filter === 'all' ? 'Nenhum pedido encontrado' : 
                 filter === 'pending' ? 'Nenhum pedido pendente' :
                 filter === 'accepted' ? 'Nenhum pedido aceito' :
                 'Nenhum pedido concluído'}
              </h3>
              <p className="text-gray-400">
                {filter === 'all' ? 'Nenhum pedido foi criado pelos clientes ainda' : 
                 'Pedidos aparecerão aqui quando estiverem disponíveis'}
              </p>
            </div>
          ) : (
            filteredRequests.map((request) => (
              <div key={request.id} className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/20 rounded-xl p-6 hover:border-[var(--primary-orange)]/40 transition-all">
                    <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Briefcase className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-bold text-lg leading-tight mb-1">
                          {request.title}
                        </h3>
                        <p className="text-gray-300 text-sm mb-2">{request.description}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <span className="flex items-center gap-2">
                            {/* Foto de perfil do cliente */}
                            {(() => {
                              const clientPhoto = request.client?.photoURL || request.client?.avatar;
                              const clientName = request.client?.name || request.clientName || 'Cliente';
                              
                              if (clientPhoto) {
                                return (
                                  <>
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
                                  </>
                                );
                              } else {
                                return (
                                  <>
                                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-xs font-bold">
                                      {clientName.charAt(0).toUpperCase()}
                                    </div>
                                    <span>{clientName}</span>
                                  </>
                                );
                              }
                            })()}
                          </span>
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
                    
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                          {getStatusText(request.status)}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(request.createdAt?.toDate?.() || request.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1">
                          <Eye className="h-4 w-4" />
                          Ver Detalhes
                        </button>
                        {request.status === 'accepted' && (
                          <button className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" />
                            Marcar Concluído
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* My Proposals Section */}
        {myProposals.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-white mb-6">Minhas Propostas</h2>
            <div className="space-y-4">
              {myProposals.map((proposal) => (
                <div key={proposal.id} className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/20 rounded-xl p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-white font-bold text-lg mb-2">
                        Proposta para: {proposal.serviceRequestId}
                      </h3>
                      <p className="text-gray-300 text-sm mb-3">{proposal.message}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          R$ {proposal.value}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {proposal.estimatedDuration}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(proposal.status)}`}>
                          {getStatusText(proposal.status)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}