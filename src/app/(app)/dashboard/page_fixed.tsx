'use client';

import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ServiceRequest } from '@/types/service';
import Link from 'next/link';
import { 
  Plus, 
  Clock, 
  CheckCircle, 
  BarChart3,
  Zap, 
  Users, 
  MapPin,
  Home,
  Paintbrush,
  Car,
  Laptop,
  Scissors,
  Search,
  Bell
} from 'lucide-react';
import { LocationRequest } from '@/components/LocationRequest';
import { useLocation } from '@/hooks/useLocation';
import { Logo } from '@/components/Logo';
import { SupportModal } from '@/components/SupportModal';
import { SponsorsSection } from '@/components/SponsorsSection';

interface Professional {
  id: string;
  name: string;
  profession: string;
  rating: number;
  location: {
    latitude: number;
    longitude: number;
  };
}

export default function Dashboard() {
  const { user } = useAuth();
  const { location } = useLocation();
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('todos');
  const [nearbyProfessionals, setNearbyProfessionals] = useState<Professional[]>([]);

  useEffect(() => {
    const fetchServiceRequests = async () => {
      if (!user?.uid) return;

      try {
        const q = query(
          collection(db, 'serviceRequests'),
          where('clientId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );

        const querySnapshot = await getDocs(q);
        const requests = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as ServiceRequest[];

        setServiceRequests(requests);
      } catch (error) {
        console.error('Error fetching service requests:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchServiceRequests();
  }, [user?.uid]);

  useEffect(() => {
    const fetchNearbyProfessionals = async () => {
      if (!location) return;

      try {
        const professionalsQuery = query(collection(db, 'professionals'));
        const snapshot = await getDocs(professionalsQuery);
        const professionals = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Professional[];

        setNearbyProfessionals(professionals.slice(0, 5));
      } catch (error) {
        console.error('Error fetching professionals:', error);
      }
    };

    fetchNearbyProfessionals();
  }, [location]);

  const filteredRequests = serviceRequests.filter(request => {
    if (filter === 'todos') return true;
    return request.status === filter;
  });

  const stats = {
    totalRequests: serviceRequests.length,
    completedRequests: serviceRequests.filter(r => r.status === 'concluido').length,
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'aguardando_propostas': { label: 'Aguardando', class: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
      'em_negociacao': { label: 'Negociação', class: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
      'aceito': { label: 'Aceito', class: 'bg-green-500/20 text-green-400 border-green-500/30' },
      'concluido': { label: 'Concluído', class: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
      'cancelado': { label: 'Cancelado', class: 'bg-red-500/20 text-red-400 border-red-500/30' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['aguardando_propostas'];
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold border ${config.class}`}>
        {config.label}
      </span>
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'concluido':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'aceito':
        return <Zap className="h-5 w-5 text-orange-400" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  const statsCards = [
    {
      id: 'pending',
      title: '⏰ Aguardando',
      value: serviceRequests.filter(r => r.status === 'aguardando_propostas').length,
      subtitle: 'propostas',
      icon: Clock,
      color: 'blue' as const
    },
    {
      id: 'active',
      title: '🔥 Em Andamento', 
      value: serviceRequests.filter(r => r.status === 'aceito' || r.status === 'em_negociacao').length,
      subtitle: 'serviços ativos',
      icon: Zap,
      color: 'orange' as const
    },
    {
      id: 'completed',
      title: '✅ Concluídos',
      value: serviceRequests.filter(r => r.status === 'concluido').length,
      subtitle: 'finalizados',
      icon: CheckCircle,
      color: 'green' as const
    },
    {
      id: 'total',
      title: '👥 Total Geral',
      value: serviceRequests.length,
      subtitle: 'pedidos criados',
      icon: Users,
      color: 'purple' as const
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-orange-600/20 via-transparent to-transparent"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-orange-500/10 to-red-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-blue-500/10 to-purple-500/10 rounded-full blur-3xl"></div>
      
      {/* App-like Header */}
      <div className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-gray-800/50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Logo size="sm" variant="white" />
              <div className="hidden md:block">
                <p className="text-gray-400 text-sm">Bem-vindo de volta</p>
                <p className="text-white font-semibold">{user?.displayName?.split(' ')[0] || 'Cliente'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button className="relative p-3 rounded-2xl bg-gray-800/50 hover:bg-gray-700/50 transition-all">
                <Search className="w-5 h-5 text-gray-300" />
              </button>
              <button className="relative p-3 rounded-2xl bg-gray-800/50 hover:bg-gray-700/50 transition-all">
                <Bell className="w-5 h-5 text-gray-300" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              </button>
              <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-white text-sm font-bold">
                  {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 px-6 py-8 space-y-8">
        {/* Hero Section - App Style */}
        <div className="text-center space-y-6">
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 to-red-500/20 rounded-full blur-xl"></div>
            <div className="relative w-24 h-24 bg-gradient-to-br from-[var(--primary-orange)] via-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto shadow-2xl">
              <span className="text-white text-3xl font-black">
                {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </span>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-gray-900 flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
          
          <div>
            <h1 className="text-3xl font-black text-white mb-2">
              Olá, {user?.displayName?.split(' ')[0] || user?.email?.split('@')[0]}! 🚀
            </h1>
            <p className="text-gray-400 text-lg">
              Transforme sua casa com profissionais qualificados
            </p>
          </div>
        </div>

        {/* Main CTA - Premium Design */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 rounded-3xl blur-lg opacity-50 group-hover:opacity-100 transition-opacity animate-pulse"></div>
          <Link
            href="/pedidos/novo"
            className="relative block bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-600 p-8 rounded-3xl shadow-2xl transform hover:scale-[1.02] transition-all duration-500"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-sm">
                  <Plus className="h-8 w-8 text-white" />
                </div>
                <div className="text-left">
                  <h2 className="text-2xl font-black text-white mb-1">Solicitar Serviço</h2>
                  <p className="text-orange-100 font-medium">Conecte-se com experts locais</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </div>
            </div>
          </Link>
        </div>

        {/* Stats Cards - Premium App Design */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">📊 Dashboard</h2>
            <div className="w-3 h-3 bg-gradient-to-r from-orange-500 to-red-500 rounded-full animate-pulse"></div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {statsCards.map((card, index) => (
              <div key={card.id} className="relative group">
                <div className={`absolute -inset-0.5 bg-gradient-to-r ${
                  card.color === 'orange' 
                    ? 'from-orange-500 to-red-500' 
                    : card.color === 'blue'
                    ? 'from-blue-500 to-cyan-500'
                    : card.color === 'green'
                    ? 'from-green-500 to-emerald-500'
                    : 'from-purple-500 to-pink-500'
                } rounded-2xl opacity-30 group-hover:opacity-60 transition-opacity blur-sm`}></div>
                
                <div className="relative bg-gray-800/90 backdrop-blur-xl p-5 rounded-2xl border border-gray-700/50 hover:border-gray-600/50 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 bg-gradient-to-br ${
                      card.color === 'orange' 
                        ? 'from-orange-500 to-red-500' 
                        : card.color === 'blue'
                        ? 'from-blue-500 to-cyan-500'
                        : card.color === 'green'
                        ? 'from-green-500 to-emerald-500'
                        : 'from-purple-500 to-pink-500'
                    } rounded-xl flex items-center justify-center shadow-lg`}>
                      <card.icon className="h-5 w-5 text-white" />
                    </div>
                    <div className={`w-2 h-2 ${
                      card.color === 'orange' 
                        ? 'bg-orange-400' 
                        : card.color === 'blue'
                        ? 'bg-blue-400'
                        : card.color === 'green'
                        ? 'bg-green-400'
                        : 'bg-purple-400'
                    } rounded-full animate-pulse`}></div>
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-gray-400 text-xs font-medium uppercase tracking-wide">{card.subtitle}</p>
                    <p className="text-2xl font-black text-white">{card.value}</p>
                    <p className="text-gray-300 text-sm font-medium">{card.title.replace(/[📊🔥✅⏰👥]/g, '').trim()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location & Nearby Professionals - Premium */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">📍 Localização</h2>
            <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-pulse"></div>
          </div>
          
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl opacity-30 group-hover:opacity-50 transition-opacity blur-sm"></div>
            <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-6">
              <LocationRequest compact={true} />
            </div>
          </div>
          
          {/* Nearby Professionals - Premium Mobile Version */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl opacity-30 group-hover:opacity-50 transition-opacity blur-sm"></div>
            <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-white">👥 Profissionais</h3>
                <Link 
                  href="/profissionais"
                  className="text-sm font-bold text-purple-400 hover:text-purple-300 transition-colors bg-purple-500/10 px-4 py-2 rounded-xl border border-purple-500/20 hover:border-purple-400/30"
                >
                  Ver todos
                </Link>
              </div>

              {!location ? (
                <div className="text-center py-8">
                  <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-300 text-lg font-medium">Ative localização</p>
                  <p className="text-gray-500 text-sm">Para encontrar profissionais próximos</p>
                </div>
              ) : nearbyProfessionals.length === 0 ? (
                <div className="text-center py-8">
                  <div className="animate-spin w-6 h-6 border-3 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-300 text-lg font-medium">Buscando profissionais...</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <div className="flex space-x-4 pb-2">
                    {nearbyProfessionals.slice(0, 5).map((professional) => (
                      <div key={professional.id} className="flex-shrink-0 bg-gray-700/50 backdrop-blur-sm rounded-2xl p-4 border border-gray-600/30 min-w-[160px] hover:bg-gray-600/50 transition-all">
                        <div className="text-center">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                            <span className="text-lg font-black text-white">
                              {professional.name.charAt(0)}
                            </span>
                          </div>
                          <h4 className="font-bold text-white text-sm truncate mb-1">{professional.name}</h4>
                          <p className="text-xs text-gray-300 truncate mb-2">{professional.profession}</p>
                          <div className="flex items-center justify-center gap-1 text-xs text-yellow-400">
                            <span>★</span>
                            <span className="font-medium">{professional.rating}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Categories - Premium App Style */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">🔧 Categorias</h2>
            <Link 
              href="/categorias" 
              className="text-sm font-bold text-orange-400 hover:text-orange-300 transition-colors bg-orange-500/10 px-4 py-2 rounded-xl border border-orange-500/20 hover:border-orange-400/30"
            >
              Ver todas
            </Link>
          </div>
          
          <div className="overflow-x-auto">
            <div className="flex space-x-4 pb-2">
              {[
                { icon: Home, name: 'Reformas', category: 'reformas', gradient: 'from-blue-500 to-cyan-500' },
                { icon: Zap, name: 'Elétrica', category: 'eletrica', gradient: 'from-yellow-500 to-orange-500' },
                { icon: Paintbrush, name: 'Design', category: 'design', gradient: 'from-purple-500 to-pink-500' },
                { icon: Car, name: 'Automotivo', category: 'automotivo', gradient: 'from-red-500 to-rose-500' },
                { icon: Laptop, name: 'Tecnologia', category: 'tecnologia', gradient: 'from-green-500 to-emerald-500' },
                { icon: Scissors, name: 'Beleza', category: 'beleza', gradient: 'from-pink-500 to-rose-500' }
              ].map(({ icon: Icon, name, category, gradient }) => (
                <div key={category} className="flex-shrink-0 relative group">
                  <div className={`absolute -inset-0.5 bg-gradient-to-r ${gradient} rounded-2xl opacity-40 group-hover:opacity-70 transition-opacity blur-sm`}></div>
                  <Link
                    href={`/pedidos/novo?categoria=${category}`}
                    className="relative block bg-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-5 min-w-[120px] text-center hover:scale-105 transition-all duration-300"
                  >
                    <div className={`w-12 h-12 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg group-hover:scale-110 transition-transform`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-sm font-bold text-white group-hover:text-gray-200 transition-colors">{name}</p>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sponsors Section - Premium */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">🎁 Ofertas Especiais</h2>
            <div className="w-3 h-3 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full animate-pulse"></div>
          </div>
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-2xl opacity-30 group-hover:opacity-50 transition-opacity blur-sm"></div>
            <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-6">
              <SponsorsSection userType="client" />
            </div>
          </div>
        </div>

        {/* Filter Section - Premium */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">📝 Filtros</h2>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-xl px-4 py-3 text-sm font-bold text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all shadow-lg"
            >
              <option value="todos">Todos</option>
              <option value="aguardando_propostas">Aguardando</option>
              <option value="em_negociacao">Negociação</option>
              <option value="aceito">Aceito</option>
              <option value="concluido">Concluído</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
        </div>

        {/* Service Requests - Premium App Style */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">📋 Seus Pedidos</h2>
            <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full animate-pulse"></div>
          </div>
          
          {loading ? (
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl opacity-30 blur-sm animate-pulse"></div>
              <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-8">
                <div className="text-center">
                  <div className="inline-flex items-center space-x-4">
                    <div className="animate-spin w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full"></div>
                    <div className="text-xl font-black text-white">⏳ Carregando...</div>
                  </div>
                </div>
              </div>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl opacity-30 blur-sm"></div>
              <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-8">
                <div className="text-center space-y-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
                    <Plus className="h-10 w-10 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white mb-2">
                      {filter === 'todos' ? '📋 Nenhum pedido ainda' : `🔍 Sem pedidos "${filter}"`}
                    </h3>
                    <p className="text-gray-300 text-lg leading-relaxed">
                      {filter === 'todos' 
                        ? 'Comece criando seu primeiro pedido de serviço'
                        : 'Tente alterar o filtro para ver outros pedidos'
                      }
                    </p>
                  </div>
                  {filter === 'todos' && (
                    <div className="relative group">
                      <div className="absolute -inset-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl blur opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      <Link
                        href="/pedidos/novo"
                        className="relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-[var(--primary-orange)] to-red-600 text-white font-black rounded-2xl shadow-2xl hover:scale-105 transition-all duration-300"
                      >
                        <Plus className="h-6 w-6 mr-3" />
                        🚀 Criar pedido
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div key={request.id} className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-gray-600 to-gray-700 rounded-2xl opacity-20 group-hover:opacity-40 transition-opacity blur-sm"></div>
                  <div className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl border border-gray-700/50 p-6 hover:border-gray-600/50 transition-all duration-300">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-xl font-black text-white mb-3 line-clamp-2">
                            {request.title}
                          </h3>
                          {getStatusBadge(request.status)}
                        </div>
                        <div className="w-12 h-12 bg-gradient-to-br from-gray-600 to-gray-700 rounded-2xl flex items-center justify-center ml-4 shadow-lg">
                          {getStatusIcon(request.status)}
                        </div>
                      </div>
                  
                      {/* Description */}
                      <p className="text-gray-300 text-base leading-relaxed line-clamp-3">
                        {request.description}
                      </p>
                      
                      {/* Info Grid */}
                      <div className="grid grid-cols-2 gap-4 p-5 bg-gray-700/30 backdrop-blur-sm rounded-2xl border border-gray-600/20">
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Categoria</p>
                          <p className="text-sm font-black text-white">
                            {request.category}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Orçamento</p>
                          <p className="text-sm font-black text-green-400">
                            R$ {request.budget?.toFixed(2) || '0,00'}
                          </p>
                        </div>
                        {request.proposalsCount && (
                          <div>
                            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Propostas</p>
                            <p className="text-sm font-black text-blue-400">
                              {request.proposalsCount}
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Criado em</p>
                          <p className="text-sm font-black text-white">
                            {request.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') || 'N/A'}
                          </p>
                        </div>
                      </div>
                      
                      {/* Action Button */}
                      <div className="relative group">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl opacity-30 group-hover:opacity-60 transition-opacity blur-sm"></div>
                        <Link
                          href={`/pedidos/${request.id}`}
                          className="relative block w-full text-center px-6 py-4 bg-gradient-to-r from-[var(--primary-orange)] to-red-600 text-white font-black rounded-2xl shadow-lg hover:scale-[1.02] transition-all duration-300"
                        >
                          Ver detalhes →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Support Modal */}
        <SupportModal 
          userType="client" 
          userInfo={{
            name: user?.displayName || user?.email?.split('@')[0] || 'Cliente',
            email: user?.email || ''
          }}
        />
      </div>
    </div>
  );
}
