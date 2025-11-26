'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase, Award, Settings, Sun, Moon, Clock, DollarSign,
  MapPin, CheckCircle, XCircle, Eye, User, Bell, Wallet, MessageSquare, X, Send, Upload, Image as ImageIcon, Trash2
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { formatDistance } from '@/services/location';
import { createProposal, listenToProfessionalProposals, Proposal } from '@/services/proposals';
import { getOrCreateChat, createChat } from '@/services/chat';
import { listenToAvailableRequests, listenToProfessionalActiveJobs, startService, completeService, ServiceRequest as ServiceRequestType } from '@/services/serviceRequests';
import { useLocation } from '@/hooks/useLocation';

// Usar o tipo do service diretamente
type ServiceRequest = ServiceRequestType;

export default function ProfessionalJobsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [acceptedJobs, setAcceptedJobs] = useState<ServiceRequest[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'in_progress' | 'completed'>('all');
  
  // 🔥 MODAL DE PROPOSTA
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [proposalValue, setProposalValue] = useState('');
  const [proposalMessage, setProposalMessage] = useState('');
  const [proposalDuration, setProposalDuration] = useState('');
  const [creatingProposal, setCreatingProposal] = useState(false);
  
  // 🔥 MODAL DE DETALHES
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // 🔥 MODAL DE CONCLUSÃO
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingService, setCompletingService] = useState(false);
  const [completedPhotos, setCompletedPhotos] = useState<File[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);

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

  // 🔥 CARREGAR SERVIÇOS REAIS DO FIRESTORE COM FILTRO POR CIDADE
  const { location } = useLocation();
  
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Carregando pedidos disponíveis para profissional:', user.uid);

    // Usar listenToAvailableRequests para filtrar por cidade
    const locationData = location ? {
      lat: location.latitude,
      lng: location.longitude,
      city: location.city // Incluir cidade para filtro por cidade
    } : undefined;

    const unsubscribeAvailable = listenToAvailableRequests(
      undefined, // Sem categoria específica - buscar todos
      locationData, // Localização com cidade (opcional)
      (requests) => {
        console.log('📥 Pedidos disponíveis carregados:', requests.length);
        setServiceRequests(requests);
        setLoading(false);
      }
    );

    // 🔥 OUVIR TRABALHOS ACEITOS PELO PROFISSIONAL
    const unsubscribeAccepted = listenToProfessionalActiveJobs(
      user.uid,
      (jobs) => {
        console.log('📥 Trabalhos aceitos carregados:', jobs.length);
        setAcceptedJobs(jobs);
      }
    );

    return () => {
      unsubscribeAvailable();
      unsubscribeAccepted();
    };
  }, [user, location]);

  // 🔥 CARREGAR PROPOSTAS REAIS DO FIRESTORE
  useEffect(() => {
    if (!user) return;

    console.log('🔥 Carregando propostas reais do profissional:', user.uid);

    // Usar a função do service que já faz a ordenação no cliente
    const unsubscribe = listenToProfessionalProposals(
      user.uid,
      (proposals: Proposal[]) => {
        console.log('📥 Propostas reais carregadas:', proposals.length);
        console.log('📥 Status das propostas:', proposals.map(p => ({ id: p.id, status: p.status, serviceRequestId: p.serviceRequestId })));
        setMyProposals(proposals);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)]';
      case 'in_negotiation':
        return 'bg-blue-500/20 text-blue-400';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'accepted':
        return 'bg-green-500/20 text-green-400';
      case 'in_progress':
        return 'bg-purple-500/20 text-purple-400';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400';
      case 'rejected':
        return 'bg-red-500/20 text-red-400';
      case 'cancelled':
        return 'bg-gray-500/20 text-gray-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open':
        return 'Aberto';
      case 'in_negotiation':
        return 'Em Negociação';
      case 'pending':
        return 'Pendente';
      case 'accepted':
        return 'Aceito';
      case 'in_progress':
        return 'Em Andamento';
      case 'completed':
        return 'Concluído';
      case 'rejected':
        return 'Rejeitado';
      case 'cancelled':
        return 'Cancelado';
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

  const formatBudget = (budget: any): string => {
    if (!budget) return 'R$ 0,00';
    if (typeof budget === 'number') {
      return `R$ ${budget.toFixed(2).replace('.', ',')}`;
    }
    if (typeof budget === 'object' && budget !== null) {
      const budgetObj = budget as { min?: number; max?: number };
      if (budgetObj.min !== undefined && budgetObj.max !== undefined) {
        return `R$ ${budgetObj.min.toFixed(2).replace('.', ',')} - R$ ${budgetObj.max.toFixed(2).replace('.', ',')}`;
      }
      if (budgetObj.min !== undefined) {
        return `R$ ${budgetObj.min.toFixed(2).replace('.', ',')}+`;
      }
    }
    return 'R$ 0,00';
  };

  // 🔥 ABRIR MODAL DE PROPOSTA
  const openProposalModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    const budgetValue = typeof request.budget === 'number' 
      ? request.budget 
      : (typeof request.budget === 'object' && request.budget !== null ? ((request.budget as any).min || 0) : 0);
    setProposalValue(budgetValue.toString());
    setProposalMessage(`Olá! Posso realizar este serviço. Tenho experiência na área e posso começar imediatamente.`);
    setProposalDuration('2-4 horas');
    setShowProposalModal(true);
  };

  // 🔥 CRIAR PROPOSTA
  const handleCreateProposal = async () => {
    if (!user || !selectedRequest || !proposalValue || !proposalMessage) {
      alert('Por favor, preencha todos os campos.');
      return;
    }

    setCreatingProposal(true);
    try {
      await createProposal({
        serviceRequestId: selectedRequest.id,
        professionalId: user.uid,
        professionalName: user.displayName || 'Profissional',
        professionalEmail: user.email || '',
        price: parseFloat(proposalValue),
        estimatedTime: proposalDuration,
        message: proposalMessage
      });

      alert('✅ Proposta enviada com sucesso!');
      setShowProposalModal(false);
      setSelectedRequest(null);
      setProposalValue('');
      setProposalMessage('');
      setProposalDuration('');
    } catch (error: any) {
      console.error('❌ Erro ao criar proposta:', error);
      alert(error.message || 'Erro ao enviar proposta. Tente novamente.');
    } finally {
      setCreatingProposal(false);
    }
  };

  // 🔥 INICIAR SERVIÇO
  const handleStartService = async (request: ServiceRequest) => {
    if (!user) return;

    if (!confirm('Tem certeza que deseja iniciar este trabalho? O cliente será notificado.')) {
      return;
    }

    try {
      await startService(
        request.id,
        user.uid,
        user.displayName || 'Profissional'
      );
      
      alert('✅ Trabalho iniciado com sucesso! O cliente foi notificado.');
    } catch (error: any) {
      console.error('❌ Erro ao iniciar serviço:', error);
      alert(error.message || 'Erro ao iniciar trabalho. Tente novamente.');
    }
  };

  // 🔥 INICIAR CHAT
  const handleStartChat = async (request: ServiceRequest) => {
    if (!user) return;

    try {
      // Buscar nome do cliente se não estiver disponível
      let clientName = request.client?.name || request.clientName;
      if (!clientName && request.clientId) {
        try {
          const { doc, getDoc } = await import('firebase/firestore');
          const { db } = await import('@/lib/firebase');
          const clientDoc = await getDoc(doc(db, 'users', request.clientId));
          if (clientDoc.exists()) {
            clientName = clientDoc.data().name || 'Cliente';
          }
        } catch (err) {
          console.warn('⚠️ Erro ao buscar nome do cliente:', err);
        }
      }
      
      // Tentar buscar chat existente ou criar novo
      let chatId: string;
      
      try {
        chatId = await getOrCreateChat({
          clientId: request.clientId,
          professionalId: user.uid,
          serviceRequestId: request.id,
          clientName: clientName || 'Cliente',
          professionalName: user.displayName || 'Profissional'
        });
      } catch (error) {
        // Se getOrCreateChat não existir, criar diretamente
        console.log('⚠️ getOrCreateChat não disponível, criando chat diretamente...');
        chatId = await createChat({
          serviceRequestId: request.id,
          clientId: request.clientId,
          clientName: clientName || 'Cliente',
          professionalId: user.uid,
          professionalName: user.displayName || 'Profissional'
        });
      }
      
      router.push(`/professional/chat/${chatId}`);
    } catch (error) {
      console.error('❌ Erro ao iniciar chat:', error);
      alert('Erro ao iniciar chat. Tente novamente.');
    }
  };

  // 🔥 VER DETALHES
  const handleViewDetails = (request: ServiceRequest) => {
    setSelectedRequest(request);
    setShowDetailsModal(true);
  };

  // 🔥 ABRIR MODAL DE CONCLUSÃO
  const openCompleteModal = (request: ServiceRequest) => {
    setSelectedRequest(request);
    setCompletedPhotos([]);
    setPhotoPreviewUrls([]);
    setShowCompleteModal(true);
  };

  // 🔥 ADICIONAR FOTOS PARA CONCLUSÃO
  const handleAddPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Limitar a 5 fotos
    const newPhotos = [...completedPhotos, ...files].slice(0, 5);
    setCompletedPhotos(newPhotos);

    // Criar previews
    const newPreviews = newPhotos.map(file => URL.createObjectURL(file));
    setPhotoPreviewUrls(newPreviews);
  };

  // 🔥 REMOVER FOTO
  const handleRemovePhoto = (index: number) => {
    const newPhotos = completedPhotos.filter((_, i) => i !== index);
    const newPreviews = photoPreviewUrls.filter((_, i) => i !== index);
    setCompletedPhotos(newPhotos);
    setPhotoPreviewUrls(newPreviews);
  };

  // 🔥 CONCLUIR SERVIÇO
  const handleCompleteService = async () => {
    if (!user || !selectedRequest) return;

    setCompletingService(true);
    setUploadingPhotos(true);

    try {
      let uploadedPhotoUrls: string[] = [];

      // Upload de fotos se houver
      if (completedPhotos.length > 0) {
        try {
          for (const photo of completedPhotos) {
            const fileExtension = photo.name.split('.').pop() || 'jpg';
            const fileName = `completed_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
            const storagePath = `service-completed/${selectedRequest.id}/${fileName}`;
            const storageRef = ref(storage, storagePath);
            
            const snapshot = await uploadBytes(storageRef, photo);
            const url = await getDownloadURL(snapshot.ref);
            uploadedPhotoUrls.push(url);
          }
          console.log('✅ Fotos enviadas:', uploadedPhotoUrls.length);
        } catch (uploadError: any) {
          console.error('❌ Erro ao fazer upload das fotos:', uploadError);
          alert('Erro ao fazer upload das fotos. Tente novamente.');
          setCompletingService(false);
          setUploadingPhotos(false);
          return;
        }
      }

      setUploadingPhotos(false);

      // Completar serviço
      await completeService(
        selectedRequest.id,
        uploadedPhotoUrls.length > 0 ? uploadedPhotoUrls : undefined,
        user.uid,
        user.displayName || 'Profissional'
      );

      alert('✅ Serviço concluído com sucesso! O cliente foi notificado.');
      
      // Limpar estados
      setShowCompleteModal(false);
      setSelectedRequest(null);
      setCompletedPhotos([]);
      setPhotoPreviewUrls([]);
    } catch (error: any) {
      console.error('❌ Erro ao completar serviço:', error);
      alert(error.message || 'Erro ao completar serviço. Tente novamente.');
    } finally {
      setCompletingService(false);
      setUploadingPhotos(false);
    }
  };

  // Separar pedidos disponíveis e aceitos
  const availableRequests = serviceRequests.filter(r => 
    r.status === 'open' || r.status === 'in_negotiation'
  );
  
  // Combinar todos os requests para estatísticas (sem duplicatas)
  const allRequests = [...availableRequests, ...acceptedJobs];
  const uniqueRequests = allRequests.reduce((acc, request) => {
    if (!acc.find(r => r.id === request.id)) {
      acc.push(request);
    }
    return acc;
  }, [] as ServiceRequest[]);
  
  // Filtrar trabalhos aceitos baseado no filtro selecionado
  const filteredAcceptedJobs = acceptedJobs.filter(request => {
    if (filter === 'accepted') return request.status === 'accepted';
    if (filter === 'in_progress') return request.status === 'in_progress';
    if (filter === 'completed') return request.status === 'completed';
    return true;
  });

  // Determinar quais requests mostrar baseado no filtro
  const filteredRequests = (() => {
    if (filter === 'all') {
      // Mostrar todos: disponíveis + aceitos (sem duplicatas)
      return uniqueRequests;
    } else if (filter === 'pending') {
      return availableRequests;
    } else {
      // accepted, in_progress, completed - mostrar apenas acceptedJobs filtrados
      return filteredAcceptedJobs;
    }
  })();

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
        {/* Stats Cards - Layout Compacto */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Total</p>
                <p className="text-lg sm:text-xl font-bold text-white">{uniqueRequests.length}</p>
              </div>
              <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0 ml-2">
                <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Pendentes</p>
                <p className="text-lg sm:text-xl font-bold text-white">{uniqueRequests.filter(r => r.status === 'open' || r.status === 'in_negotiation').length}</p>
              </div>
              <div className="p-2 bg-yellow-500/20 rounded-lg flex-shrink-0 ml-2">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Aceitos</p>
                <p className="text-lg sm:text-xl font-bold text-white">{acceptedJobs.filter(r => r.status === 'accepted').length}</p>
              </div>
              <div className="p-2 bg-green-500/20 rounded-lg flex-shrink-0 ml-2">
                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Em Andamento</p>
                <p className="text-lg sm:text-xl font-bold text-white">{acceptedJobs.filter(r => r.status === 'in_progress').length}</p>
              </div>
              <div className="p-2 bg-purple-500/20 rounded-lg flex-shrink-0 ml-2">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-gray-400 text-xs sm:text-sm truncate">Concluídos</p>
                <p className="text-lg sm:text-xl font-bold text-white">{acceptedJobs.filter(r => r.status === 'completed').length}</p>
              </div>
              <div className="p-2 bg-blue-500/20 rounded-lg flex-shrink-0 ml-2">
                <Award className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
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
            { key: 'in_progress', label: 'Em Andamento' },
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
              <div key={request.id} className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/20 rounded-xl p-4 sm:p-6 hover:border-[var(--primary-orange)]/40 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Briefcase className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-white font-bold text-lg leading-tight mb-1">
                          {request.title}
                        </h3>
                        <p className="text-gray-300 text-sm mb-2 line-clamp-2">{request.description}</p>
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-gray-400">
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
                            {formatBudget(request.budget)}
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
                    
                    {/* Status e Data */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                        {getStatusText(request.status)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(request.createdAt?.toDate?.() || request.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    
                    {/* Botões de Ação - Layout Organizado */}
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
                      <button 
                        onClick={() => handleViewDetails(request)}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-neutral-black border border-gray-600 hover:border-gray-500 hover:bg-gray-800 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
                      >
                        <Eye className="h-4 w-4 flex-shrink-0" />
                        <span>Ver Detalhes</span>
                      </button>
                      
                      {request.status === 'open' || request.status === 'in_negotiation' ? (
                        <>
                          <button 
                            onClick={() => openProposalModal(request)}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary-orange)]/20"
                          >
                            <Send className="h-4 w-4 flex-shrink-0" />
                            <span>Enviar Oferta</span>
                          </button>
                          <button 
                            onClick={() => handleStartChat(request)}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                          >
                            <MessageSquare className="h-4 w-4 flex-shrink-0" />
                            <span>Iniciar Chat</span>
                          </button>
                        </>
                      ) : request.status === 'accepted' ? (
                        <button 
                          onClick={() => handleStartService(request)}
                          className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                        >
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span>Iniciar Trabalho</span>
                        </button>
                      ) : request.status === 'in_progress' && (
                        <button 
                          onClick={() => openCompleteModal(request)}
                          className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
                        >
                          <CheckCircle className="h-4 w-4 flex-shrink-0" />
                          <span>Marcar Concluído</span>
                        </button>
                      )}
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
                          R$ {typeof proposal.price === 'number' ? proposal.price.toFixed(2) : '0,00'}
                        </span>
                        {proposal.estimatedTime && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {proposal.estimatedTime}
                          </span>
                        )}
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

      {/* 🔥 MODAL DE DETALHES */}
      {showDetailsModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Detalhes do Pedido</h2>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedRequest(null);
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">{selectedRequest.title}</h3>
                <p className="text-gray-300">{selectedRequest.description}</p>
              </div>
              
              {/* Foto e dados do cliente */}
              <div className="bg-neutral-black/50 rounded-xl p-4 mb-4">
                <p className="text-gray-400 text-sm mb-2">Cliente</p>
                <div className="flex items-center gap-3">
                  {(() => {
                    const clientPhoto = selectedRequest.client?.photoURL || selectedRequest.client?.avatar;
                    const clientName = selectedRequest.client?.name || selectedRequest.clientName || 'Cliente';
                    
                    return (
                      <>
                        {clientPhoto ? (
                          <img 
                            src={clientPhoto} 
                            alt={clientName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-[var(--primary-orange)]/30"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              const parent = target.parentElement;
                              if (parent) {
                                const fallback = document.createElement('div');
                                fallback.className = 'w-12 h-12 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-lg font-bold';
                                fallback.textContent = clientName.charAt(0).toUpperCase();
                                parent.insertBefore(fallback, target);
                              }
                            }}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-lg font-bold">
                            {clientName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-white font-semibold">{clientName}</p>
                          {selectedRequest.client?.email && (
                            <p className="text-gray-400 text-sm">{selectedRequest.client.email}</p>
                          )}
                          {selectedRequest.client?.phone && (
                            <p className="text-gray-400 text-sm">{selectedRequest.client.phone}</p>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
              
              {/* Fotos do pedido */}
              {selectedRequest.photos && selectedRequest.photos.length > 0 && (
                <div className="mb-4">
                  <p className="text-gray-400 text-sm mb-2">Fotos do Pedido</p>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedRequest.photos.map((photo, idx) => (
                      <img 
                        key={idx}
                        src={photo} 
                        alt={`${selectedRequest.title} - Foto ${idx + 1}`}
                        className="w-full h-64 object-cover rounded-xl border border-[var(--primary-orange)]/30"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Orçamento</p>
                  <p className="text-white font-semibold">{formatBudget(selectedRequest.budget)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Categoria</p>
                  <p className="text-white font-semibold">{selectedRequest.category}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Urgência</p>
                  <p className="text-white font-semibold">{selectedRequest.urgency || 'Não especificada'}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Status</p>
                  <p className="text-white font-semibold">{getStatusText(selectedRequest.status)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-400 text-sm">Localização</p>
                  <p className="text-white font-semibold">{formatAddress(selectedRequest.location)}</p>
                </div>
              </div>
              
              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    openProposalModal(selectedRequest);
                  }}
                  className="flex-1 px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                >
                  Enviar Oferta
                </button>
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    handleStartChat(selectedRequest);
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  Iniciar Chat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🔥 MODAL DE PROPOSTA */}
      {showProposalModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Enviar Proposta</h2>
              <button
                onClick={() => {
                  setShowProposalModal(false);
                  setSelectedRequest(null);
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Valor da Proposta (R$)
                </label>
                <input
                  type="number"
                  value={proposalValue}
                  onChange={(e) => setProposalValue(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Tempo Estimado
                </label>
                <input
                  type="text"
                  value={proposalDuration}
                  onChange={(e) => setProposalDuration(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  placeholder="Ex: 2-4 horas, 1 dia, etc."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Mensagem
                </label>
                <textarea
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  placeholder="Descreva sua proposta..."
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => {
                    setShowProposalModal(false);
                    setSelectedRequest(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateProposal}
                  disabled={creatingProposal || !proposalValue || !proposalMessage}
                  className="flex-1 px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creatingProposal ? 'Enviando...' : 'Enviar Proposta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Conclusão */}
      {showCompleteModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-black border border-[var(--primary-orange)]/30 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Marcar Serviço como Concluído</h2>
              <button
                onClick={() => {
                  setShowCompleteModal(false);
                  setCompletedPhotos([]);
                  setPhotoPreviewUrls([]);
                }}
                className="p-2 hover:bg-neutral-black-light rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Informações do Serviço */}
              <div className="bg-neutral-black-light/50 rounded-xl p-4">
                <h3 className="text-white font-semibold mb-2">{selectedRequest.title}</h3>
                <p className="text-gray-400 text-sm">{selectedRequest.description}</p>
              </div>

              {/* Upload de Fotos */}
              <div>
                <label className="block text-white font-semibold mb-3">
                  Fotos do Trabalho Finalizado (Opcional)
                </label>
                
                {photoPreviewUrls.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                    {photoPreviewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Foto ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-[var(--primary-orange)]/30"
                        />
                        <button
                          onClick={() => handleRemovePhoto(index)}
                          className="absolute top-2 right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {completedPhotos.length < 5 && (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[var(--primary-orange)]/30 rounded-xl cursor-pointer hover:border-[var(--primary-orange)]/50 transition-colors bg-neutral-black-light/30">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="h-8 w-8 text-[var(--primary-orange)] mb-2" />
                      <p className="text-sm text-gray-400">
                        <span className="font-semibold text-[var(--primary-orange)]">Clique para upload</span> ou arraste aqui
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Máximo 5 fotos (JPG, PNG)
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      multiple
                      onChange={handleAddPhotos}
                      disabled={uploadingPhotos}
                    />
                  </label>
                )}
              </div>

              {/* Botões */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowCompleteModal(false);
                    setCompletedPhotos([]);
                    setPhotoPreviewUrls([]);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors"
                  disabled={completingService}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCompleteService}
                  disabled={completingService || uploadingPhotos}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploadingPhotos ? (
                    <>
                      <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>Enviando fotos...</span>
                    </>
                  ) : completingService ? (
                    <>
                      <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>Concluindo...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-5 w-5" />
                      <span>Confirmar Conclusão</span>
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