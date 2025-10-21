'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { serviceRequestsService, proposalsService } from '@/services/firebase';
import { ServiceRequest } from '@/types/firebase';
import {
  MapPin, Clock, DollarSign, User, Calendar, Star,
  Send, Eye, Filter, Search, AlertCircle, CheckCircle,
  Briefcase, TrendingUp, Award, Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, AnimatedList, ScaleOnHover } from '@/components/ui/Animations';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { LoadingSpinner, FullPageLoader } from '@/components/ui/LoadingSpinner';
import Link from 'next/link';

export default function ProfessionalOpportunities() {
  const { user } = useAuth();
  const { toasts, addToast, removeToast, success, error } = useToast();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [proposalForm, setProposalForm] = useState({
    price: 0,
    description: '',
    estimatedDuration: '',
    startDate: '',
    endDate: '',
    flexible: true
  });
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [filters, setFilters] = useState({
    category: '',
    city: '',
    urgency: '',
    budget: ''
  });
  const [sortBy, setSortBy] = useState<'newest' | 'budget_high' | 'budget_low' | 'closest'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadOpenRequests();
  }, []);

  const loadOpenRequests = async () => {
    try {
      setLoading(true);
      const openRequests = await serviceRequestsService.getOpen({
        limit: 50
      });
      setRequests(openRequests);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedRequest) return;

    setSubmittingProposal(true);
    try {
      const proposal = {
        serviceRequestId: selectedRequest.id,
        professional: {
          id: user.uid,
          name: user.displayName || 'Profissional',
          email: user.email || '',
          phone: '', // TODO: Buscar do perfil
          rating: 4.5, // TODO: Buscar rating real
          specialties: ['limpeza'] // TODO: Buscar especialidades
        },
        price: proposalForm.price,
        description: proposalForm.description,
        estimatedDuration: proposalForm.estimatedDuration,
        availability: {
          startDate: new Date(proposalForm.startDate),
          endDate: proposalForm.endDate ? new Date(proposalForm.endDate) : undefined,
          flexible: proposalForm.flexible
        },
        status: 'pending' as const
      };

      await proposalsService.create(proposal);
      
      // Atualizar a lista removendo a solicitação
      setRequests(prev => prev.filter(req => req.id !== selectedRequest.id));
      setSelectedRequest(null);
      setProposalForm({
        price: 0,
        description: '',
        estimatedDuration: '',
        startDate: '',
        endDate: '',
        flexible: true
      });

      success('Proposta Enviada!', 'Sua proposta foi enviada com sucesso e o cliente será notificado.');
    } catch (error) {
      console.error('Erro ao enviar proposta:', error);
      console.error('Erro ao Enviar', 'Não foi possível enviar sua proposta. Tente novamente.', error);
    } finally {
      setSubmittingProposal(false);
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'low': return 'text-green-400 bg-green-400/20';
      case 'medium': return 'text-blue-400 bg-blue-400/20';
      case 'high': return 'text-orange-400 bg-orange-400/20';
      case 'urgent': return 'text-red-400 bg-red-400/20';
      default: return 'text-gray-400 bg-gray-400/20';
    }
  };

  const getUrgencyText = (urgency: string) => {
    switch (urgency) {
      case 'low': return 'Sem Pressa';
      case 'medium': return 'Normal';
      case 'high': return 'Urgente';
      case 'urgent': return 'Emergência';
      default: return urgency;
    }
  };

  const filteredRequests = requests.filter(request => {
    if (filters.category && request.category !== filters.category) return false;
    if (filters.city && request.location.city.toLowerCase() !== filters.city.toLowerCase()) return false;
    if (filters.urgency && request.scheduling.urgency !== filters.urgency) return false;
    return true;
  });

  if (loading) {
    return <FullPageLoader message="Carregando oportunidades de trabalho..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        <ToastContainer toasts={toasts} onClose={removeToast} />
        
        {/* Header */}
        <FadeIn>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">💼 Oportunidades de Trabalho</h1>
            <p className="text-gray-400">Encontre serviços que combinam com seu perfil</p>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
              <ScaleOnHover>
                <div className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border border-blue-500/30 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg">
                      <Briefcase className="h-5 w-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-blue-400 font-medium">{filteredRequests.length}</p>
                      <p className="text-gray-400 text-sm">Oportunidades</p>
                    </div>
                  </div>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-green-600/20 to-green-800/20 border border-green-500/30 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-500/20 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-green-400" />
                    </div>
                    <div>
                      <p className="text-green-400 font-medium">
                        {filteredRequests.filter(r => r.scheduling.urgency === 'urgent').length}
                      </p>
                      <p className="text-gray-400 text-sm">Urgentes</p>
                    </div>
                  </div>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border border-purple-500/30 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-purple-500/20 rounded-lg">
                      <DollarSign className="h-5 w-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-purple-400 font-medium">
                        R$ {Math.round(filteredRequests.reduce((sum, r) => sum + r.budget.max, 0) / (filteredRequests.length || 1))}
                      </p>
                      <p className="text-gray-400 text-sm">Orçamento Médio</p>
                    </div>
                  </div>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-orange-600/20 to-orange-800/20 border border-orange-500/30 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-500/20 rounded-lg">
                      <Award className="h-5 w-5 text-orange-400" />
                    </div>
                    <div>
                      <p className="text-orange-400 font-medium">4.8</p>
                      <p className="text-gray-400 text-sm">Sua Avaliação</p>
                    </div>
                  </div>
                </div>
              </ScaleOnHover>
            </div>
          </div>
        </FadeIn>

        {/* Enhanced Filters */}
        <FadeIn delay={0.1}>
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold flex items-center space-x-2">
                <Filter className="h-5 w-5" />
                <span>Filtros & Busca</span>
              </h3>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                {showFilters ? 'Ocultar' : 'Mostrar'} Filtros
              </button>
            </div>

            <AnimatePresence>
              {(showFilters || window.innerWidth >= 768) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4"
                >
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <input
                      type="text"
                      placeholder="Buscar por palavra-chave, descrição..."
                      className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <select
                      value={filters.category}
                      onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                      className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                    >
                      <option value="">📂 Todas as categorias</option>
                      <option value="limpeza">🧹 Limpeza</option>
                      <option value="eletrica">⚡ Elétrica</option>
                      <option value="encanamento">🔧 Encanamento</option>
                      <option value="pintura">🎨 Pintura</option>
                    </select>

                    <input
                      type="text"
                      placeholder="🏙️ Cidade"
                      value={filters.city}
                      onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                      className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                    />

                    <select
                      value={filters.urgency}
                      onChange={(e) => setFilters(prev => ({ ...prev, urgency: e.target.value }))}
                      className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                    >
                      <option value="">⏰ Todas as urgências</option>
                      <option value="low">🟢 Sem Pressa</option>
                      <option value="medium">🟡 Normal</option>
                      <option value="high">🟠 Urgente</option>
                      <option value="urgent">🔴 Emergência</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                    >
                      <option value="newest">📅 Mais Recentes</option>
                      <option value="budget_high">💰 Maior Orçamento</option>
                      <option value="budget_low">💸 Menor Orçamento</option>
                      <option value="closest">📍 Mais Próximos</option>
                    </select>

                    <div className="flex items-center justify-between space-x-2">
                      <span className="text-white font-medium text-sm">
                        {filteredRequests.length} oportunidade{filteredRequests.length !== 1 ? 's' : ''}
                      </span>
                      <button
                        onClick={loadOpenRequests}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors text-sm"
                      >
                        🔄 Atualizar
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </FadeIn>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Lista de Solicitações */}
          <div className="lg:col-span-2">
            <AnimatedList className="space-y-4">
              {filteredRequests.map((request) => (
                <ScaleOnHover key={request.id}>
                  <motion.div
                    className={`bg-gray-800/50 border rounded-xl p-6 cursor-pointer transition-all hover:border-orange-500/50 ${
                      selectedRequest?.id === request.id ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'
                    }`}
                    onClick={() => setSelectedRequest(request)}
                    whileHover={{ y: -2 }}
                    layout
                  >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">{request.title}</h3>
                    <p className="text-gray-400 text-sm line-clamp-2">{request.description}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${getUrgencyColor(request.scheduling.urgency)}`}>
                    {getUrgencyText(request.scheduling.urgency)}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <DollarSign className="h-4 w-4" />
                    <span>R$ {request.budget.min} - R$ {request.budget.max}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <MapPin className="h-4 w-4" />
                    <span>{request.location.city}, {request.location.state}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <User className="h-4 w-4" />
                    <span>{request.client.name}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <Clock className="h-4 w-4" />
                    <span>{new Date(request.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-xs text-gray-400">
                    <span>Categoria: {request.category}</span>
                    <span>Propostas: {request.proposals.length}</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRequest(request);
                    }}
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm transition-colors"
                  >
                    Ver Detalhes
                  </button>
                </div>
                  </motion.div>
                </ScaleOnHover>
              ))}
            </AnimatedList>

            {filteredRequests.length === 0 && (
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-12 text-center">
                <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Nenhuma oportunidade encontrada</h3>
                <p className="text-gray-400">Tente ajustar os filtros ou aguarde novas solicitações</p>
              </div>
            )}
          </div>

          {/* Detalhes e Formulário de Proposta */}
          <div className="space-y-6">
            {selectedRequest ? (
              <>
                {/* Detalhes da Solicitação */}
                <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Detalhes do Serviço</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-white font-medium mb-1">{selectedRequest.title}</h4>
                      <p className="text-gray-300 text-sm">{selectedRequest.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Orçamento:</span>
                        <p className="text-green-400 font-medium">R$ {selectedRequest.budget.min} - R$ {selectedRequest.budget.max}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Localização:</span>
                        <p className="text-white">{selectedRequest.location.city}, {selectedRequest.location.state}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Cliente:</span>
                        <p className="text-white">{selectedRequest.client.name}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Data Preferida:</span>
                        <p className="text-white">
                          {selectedRequest.scheduling.preferredDate 
                            ? new Date(selectedRequest.scheduling.preferredDate).toLocaleDateString('pt-BR')
                            : 'Flexível'
                          }
                        </p>
                      </div>
                    </div>

                    <div>
                      <span className="text-gray-400 text-sm">Endereço completo:</span>
                      <p className="text-white text-sm">{selectedRequest.location.address}</p>
                    </div>
                  </div>
                </div>

                {/* Formulário de Proposta */}
                <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Enviar Proposta</h3>
                  
                  <form onSubmit={handleSubmitProposal} className="space-y-4">
                    <div>
                      <label className="block text-white font-medium mb-2">Valor da Proposta *</label>
                      <input
                        type="number"
                        value={proposalForm.price}
                        onChange={(e) => setProposalForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2">Descrição da Proposta *</label>
                      <textarea
                        value={proposalForm.description}
                        onChange={(e) => setProposalForm(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Descreva como você fará o serviço, materiais incluídos, etc."
                        rows={4}
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 resize-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-white font-medium mb-2">Tempo Estimado *</label>
                      <input
                        type="text"
                        value={proposalForm.estimatedDuration}
                        onChange={(e) => setProposalForm(prev => ({ ...prev, estimatedDuration: e.target.value }))}
                        placeholder="Ex: 4 horas, 2 dias, 1 semana"
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white font-medium mb-2">Disponível a partir de</label>
                        <input
                          type="date"
                          value={proposalForm.startDate}
                          onChange={(e) => setProposalForm(prev => ({ ...prev, startDate: e.target.value }))}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white focus:border-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-white font-medium mb-2">Até (opcional)</label>
                        <input
                          type="date"
                          value={proposalForm.endDate}
                          onChange={(e) => setProposalForm(prev => ({ ...prev, endDate: e.target.value }))}
                          className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white focus:border-orange-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingProposal}
                      className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center space-x-2"
                    >
                      {submittingProposal ? (
                        <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                      ) : (
                        <>
                          <Send className="h-5 w-5" />
                          <span>Enviar Proposta</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-12 text-center">
                <Eye className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Selecione uma Oportunidade</h3>
                <p className="text-gray-400">Clique em uma solicitação para ver os detalhes e enviar sua proposta</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
