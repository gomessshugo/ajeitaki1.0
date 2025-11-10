'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { ArrowLeft, Clock, MapPin, DollarSign, Calendar, User, Star, Check, Bell, Settings, LogOut, Moon, Sun, X } from 'lucide-react';
import { motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import { createReview, canUserReviewService, getReviewByServiceAndReviewer, listenToServiceReviews } from '@/services/reviews';

interface ServiceRequest {
  id: string;
  clientId: string;
  client?: {
    id: string;
    name: string;
    email?: string;
  };
  title: string;
  description: string;
  category: string;
  budget: {
    min: number;
    max: number;
    negotiable?: boolean;
  } | number;
  urgency?: string; // Formato antigo
  scheduling?: {
    urgency: 'low' | 'medium' | 'high' | 'urgent';
    flexible?: boolean;
  };
  images?: string[]; // Array de URLs de imagens
  imageUrl?: string; // Compatibilidade com formato antigo
  status: string;
  createdAt: any;
  location?: {
    address: string;
    city: string;
    state: string;
    cep?: string;
  };
  acceptedProposalId?: string;
  acceptedProfessionalId?: string;
  acceptedProfessionalName?: string;
  professional?: {
    id: string;
    name: string;
    email?: string;
  };
}

interface Proposal {
  id: string;
  professionalId: string;
  professionalName: string;
  professionalEmail: string;
  message: string;
  price: number;
  estimatedDuration: string;
  availability: string;
  status: string;
  createdAt: any;
}

const fadeInVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function DetalhePedido() {
  const { user, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const params = useParams();
  const router = useRouter();
  const [serviceRequest, setServiceRequest] = useState<ServiceRequest | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [existingReview, setExistingReview] = useState<any>(null);
  const [heldPayment, setHeldPayment] = useState<any>(null);
  const [confirmingService, setConfirmingService] = useState(false);

  const serviceId = params.id as string;

  // ⚠️ IMPORTANTE: useEffect DEVE vir ANTES de qualquer retorno condicional
  useEffect(() => {
    if (!user || !serviceId) {
      setLoading(false);
      return;
    }

    // Buscar detalhes do serviço
    const fetchServiceRequest = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log('🔍 Buscando pedido:', serviceId);
        const docRef = doc(db, 'service_requests', serviceId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          try {
            const data = docSnap.data();
            console.log('📄 Dados do pedido encontrados:', data);
            console.log('🖼️ Campo images do Firestore:', data.images);
            console.log('🖼️ Tipo de images:', typeof data.images, Array.isArray(data.images));
            console.log('🖼️ Campo imageUrl do Firestore:', data.imageUrl);
            
            // Verificar se o usuário é o dono do pedido (pode ser clientId ou client.id)
            const isOwner = data.clientId === user.uid || 
                           (data.client && typeof data.client === 'object' && data.client.id === user.uid);
            
            if (!isOwner) {
              console.log('❌ Usuário não é dono do pedido');
              setError('Você não tem permissão para ver este pedido');
              setLoading(false);
              return;
            }
            
            // Converter dados para o formato esperado com tratamento seguro
            let createdAtDate: Date;
            try {
              if (data.createdAt?.toDate) {
                createdAtDate = data.createdAt.toDate();
              } else if (data.createdAt instanceof Date) {
                createdAtDate = data.createdAt;
              } else if (data.createdAt) {
                createdAtDate = new Date(data.createdAt);
              } else {
                createdAtDate = new Date();
              }
            } catch (dateError) {
              console.warn('⚠️ Erro ao processar data, usando data atual:', dateError);
              createdAtDate = new Date();
            }
            
            // Processar imagens com mais cuidado
            let processedImages: string[] = [];
            if (Array.isArray(data.images)) {
              processedImages = data.images.filter((img: any) => img && typeof img === 'string' && img.length > 0);
              console.log('✅ Imagens processadas do array:', processedImages);
            } else if (data.imageUrl && typeof data.imageUrl === 'string') {
              processedImages = [data.imageUrl];
              console.log('✅ Imagem processada do imageUrl:', processedImages);
            } else if (data.images && typeof data.images === 'string') {
              processedImages = [data.images];
              console.log('✅ Imagem processada como string:', processedImages);
            }
            
            const requestData: ServiceRequest = {
              id: docSnap.id,
              clientId: data.clientId || (data.client?.id || ''),
              title: data.title || 'Sem título',
              description: data.description || '',
              category: data.category || '',
              budget: data.budget || { min: 0, max: 0, negotiable: false },
              urgency: data.urgency || data.scheduling?.urgency || 'medium',
              scheduling: data.scheduling || { urgency: 'medium', flexible: true },
              images: processedImages,
              imageUrl: processedImages.length > 0 ? processedImages[0] : undefined,
              status: data.status || 'open',
              createdAt: createdAtDate,
              location: data.location || undefined
            };
            
            console.log('📦 Dados do pedido processados:', requestData);
            console.log('🖼️ Imagens finais do pedido:', requestData.images);
            console.log('🖼️ imageUrl final:', requestData.imageUrl);
            
            setServiceRequest(requestData);
            
            // 🔥 Buscar pagamento retido se o pedido foi aceito
            if (requestData.status === 'accepted' && requestData.acceptedProposalId) {
              try {
                const { getClientHeldPayments } = await import('@/services/payments');
                const heldPayments = await getClientHeldPayments(user.uid);
                const paymentForThisService = heldPayments.find(
                  p => p.serviceRequestId === serviceId
                );
                if (paymentForThisService) {
                  setHeldPayment(paymentForThisService);
                  console.log('✅ Pagamento retido encontrado:', paymentForThisService);
                }
              } catch (paymentError) {
                console.warn('⚠️ Erro ao buscar pagamento retido:', paymentError);
              }
            }
            
            // Só buscar propostas se o serviço existir
            console.log('🔍 Buscando propostas para o pedido:', serviceId);
            try {
              const proposalsQuery = query(
                collection(db, 'proposals'),
                where('serviceRequestId', '==', serviceId)
              );

              const unsubscribe = onSnapshot(proposalsQuery, (querySnapshot) => {
                try {
                  const proposalsData = querySnapshot.docs.map(doc => {
                    const proposalData = doc.data();
                    return {
                      id: doc.id,
                      professionalId: proposalData.professionalId || proposalData.professional?.id || '',
                      professionalName: proposalData.professionalName || proposalData.professional?.name || 'Profissional',
                      professionalEmail: proposalData.professionalEmail || proposalData.professional?.email || '',
                      message: proposalData.message || proposalData.description || '',
                      price: proposalData.price || 0,
                      estimatedDuration: proposalData.estimatedDuration || '',
                      availability: proposalData.availability || '',
                      status: proposalData.status || 'pending',
                      createdAt: proposalData.createdAt || new Date()
                    };
                  }) as Proposal[];
                  
                  // Ordenar por data de criação (mais recente primeiro)
                  proposalsData.sort((a, b) => {
                    try {
                      const dateA = a.createdAt?.toDate?.() || (a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0));
                      const dateB = b.createdAt?.toDate?.() || (b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0));
                      return dateB.getTime() - dateA.getTime();
                    } catch (sortError) {
                      console.warn('⚠️ Erro ao ordenar propostas:', sortError);
                      return 0;
                    }
                  });
                  
                  console.log('📥 Propostas encontradas:', proposalsData.length);
                  setProposals(proposalsData);
                  setLoading(false);
                } catch (proposalError) {
                  console.error('❌ Erro ao processar propostas:', proposalError);
                  setProposals([]);
                  setLoading(false);
                }
              }, (error) => {
                console.error('❌ Erro ao buscar propostas:', error);
                // Não mostrar erro se for apenas falta de propostas (normal)
                if (error.code === 'permission-denied' || error.code === 'unavailable') {
                  console.log('⚠️ Erro de permissão ou indisponibilidade, continuando sem propostas');
                  setProposals([]);
                } else {
                  console.error('❌ Erro ao buscar propostas:', error);
                  // Não definir erro aqui, apenas continuar sem propostas
                  setProposals([]);
                }
                setLoading(false);
              });

              return unsubscribe;
            } catch (queryError) {
              console.error('❌ Erro ao criar query de propostas:', queryError);
              setProposals([]);
              setLoading(false);
              return undefined;
            }
          } catch (dataError) {
            console.error('❌ Erro ao processar dados do pedido:', dataError);
            setError(`Erro ao processar dados: ${dataError instanceof Error ? dataError.message : 'Erro desconhecido'}`);
            setLoading(false);
          }
        } else {
          console.log('❌ Pedido não encontrado');
          setError('Pedido não encontrado');
          setLoading(false);
        }
      } catch (error) {
        console.error('❌ Erro ao buscar pedido:', error);
        setError(`Erro ao carregar pedido: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
        setLoading(false);
      }
    };

    let unsubscribe: (() => void) | undefined;
    
    fetchServiceRequest().then((unsub) => {
      unsubscribe = unsub;
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, serviceId, router]);

  // 🔥 VERIFICAR SE PODE AVALIAR E BUSCAR AVALIAÇÃO EXISTENTE
  useEffect(() => {
    if (!user || !serviceRequest) return;

    const checkReview = async () => {
      try {
        const canReviewService = await canUserReviewService(serviceRequest.id, user.uid);
        setCanReview(canReviewService);

        if (canReviewService) {
          const review = await getReviewByServiceAndReviewer(serviceRequest.id, user.uid);
          setExistingReview(review);
        }
      } catch (error) {
        console.error('❌ Erro ao verificar avaliação:', error);
      }
    };

    checkReview();
  }, [user, serviceRequest]);

  // 🔥 FUNÇÃO PARA ENVIAR AVALIAÇÃO
  const handleSubmitReview = async () => {
    if (!user || !serviceRequest || !reviewComment.trim()) {
      alert('Por favor, preencha o comentário');
      return;
    }

    setSubmittingReview(true);
    try {
      // Determinar quem está avaliando e quem está sendo avaliado
      const isClient = serviceRequest.clientId === user.uid || 
                       (serviceRequest.client && serviceRequest.client.id === user.uid);
      
      let revieweeId = '';
      let revieweeName = '';
      let revieweeType: 'client' | 'professional' = 'professional';

      if (isClient) {
        // Cliente avaliando profissional
        revieweeId = serviceRequest.acceptedProfessionalId || 
                     (serviceRequest.professional && serviceRequest.professional.id) || 
                     proposals.find(p => p.status === 'accepted')?.professionalId || '';
        revieweeName = proposals.find(p => p.status === 'accepted')?.professionalName || 'Profissional';
        revieweeType = 'professional';
      } else {
        // Profissional avaliando cliente
        revieweeId = serviceRequest.clientId || 
                     (serviceRequest.client && serviceRequest.client.id) || '';
        revieweeName = serviceRequest.client?.name || 'Cliente';
        revieweeType = 'client';
      }

      if (!revieweeId) {
        alert('Não foi possível identificar quem avaliar');
        return;
      }

      await createReview({
        serviceRequestId: serviceRequest.id,
        reviewerId: user.uid,
        reviewerName: user.displayName || user.email?.split('@')[0] || 'Usuário',
        reviewerType: isClient ? 'client' : 'professional',
        revieweeId,
        revieweeName,
        revieweeType,
        rating: reviewRating,
        comment: reviewComment.trim()
      });

      alert('Avaliação enviada com sucesso!');
      setShowReviewModal(false);
      setReviewComment('');
      setCanReview(false);
    } catch (error: any) {
      console.error('❌ Erro ao enviar avaliação:', error);
      alert(error.message || 'Erro ao enviar avaliação. Tente novamente.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // ⚠️ Retornos condicionais DEPOIS de todos os hooks
  // Variáveis de tema (usadas em todos os retornos)
  const isDark = theme === 'dark';
  const loadingBg = isDark ? 'bg-neutral-black' : 'bg-white';
  const loadingText = isDark ? 'text-white' : 'text-neutral-black';
  const loadingMuted = isDark ? 'text-gray-400' : 'text-gray-600';
  
  const pageBackground = isDark
    ? 'bg-neutral-black'
    : 'bg-gradient-to-br from-white via-white-light to-white-lighter';
  
  const headerBg = isDark
    ? 'bg-neutral-black-light border-[var(--primary-orange)]/30'
    : 'bg-white/98 border-[var(--primary-orange)]/30';
  
  const cardBg = isDark
    ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
    : 'bg-white/95 border-[var(--primary-orange)]/20';
  
  const textPrimary = isDark ? 'text-white' : 'text-neutral-black';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-600';
  const textMuted = isDark ? 'text-gray-400' : 'text-gray-500';
  const hoverBg = isDark ? 'hover:bg-neutral-black/50' : 'hover:bg-gray-100/50';

  // Verificar se está carregando a autenticação
  if (authLoading) {
    return (
      <div className={`min-h-screen ${loadingBg} layout-client flex items-center justify-center`}>
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // Verificar se o usuário está logado
  if (!user) {
    return (
      <div className={`min-h-screen ${loadingBg} layout-client flex items-center justify-center`}>
        <div className="text-center">
          <h2 className={`text-xl font-semibold ${loadingText} mb-2`}>Acesso Restrito</h2>
          <p className={`${loadingMuted} mb-6`}>Você precisa estar logado para ver os detalhes do pedido</p>
          <Link 
            href="/auth/login"
            className="px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-colors"
          >
            Fazer Login
          </Link>
        </div>
      </div>
    );
  }

  const handleAcceptProposal = async (proposalId: string) => {
    if (!confirm('Tem certeza que deseja aceitar esta proposta? Isso rejeitará automaticamente as outras propostas.')) {
      return;
    }

    try {
      // Atualizar status do serviço
      await updateDoc(doc(db, 'service_requests', serviceId), {
        status: 'accepted',
        acceptedProposalId: proposalId,
        updatedAt: new Date()
      });

      // Atualizar status das propostas
      proposals.forEach(async (proposal) => {
        const status = proposal.id === proposalId ? 'accepted' : 'rejected';
        await updateDoc(doc(db, 'proposals', proposal.id), {
          status,
          updatedAt: new Date()
        });
      });

      alert('Proposta aceita com sucesso!');
    } catch (error) {
      console.error('Erro ao aceitar proposta:', error);
      alert('Erro ao aceitar proposta. Tente novamente.');
    }
  };

  const handleRejectProposal = async (proposalId: string) => {
    if (!confirm('Tem certeza que deseja rejeitar esta proposta?')) {
      return;
    }

    try {
      await updateDoc(doc(db, 'proposals', proposalId), {
        status: 'rejected',
        updatedAt: new Date()
      });

      alert('Proposta rejeitada com sucesso!');
    } catch (error) {
      console.error('Erro ao rejeitar proposta:', error);
      alert('Erro ao rejeitar proposta. Tente novamente.');
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    const styles = {
      low: isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300',
      baixa: isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300',
      medium: isDark ? 'bg-orange-600/20 text-orange-300 border border-orange-500/30' : 'bg-orange-100 text-orange-700 border border-orange-300',
      normal: isDark ? 'bg-orange-600/20 text-orange-300 border border-orange-500/30' : 'bg-orange-100 text-orange-700 border border-orange-300',
      high: isDark ? 'bg-orange-600/30 text-orange-200 border border-orange-500/50' : 'bg-orange-200 text-orange-800 border border-orange-400',
      alta: isDark ? 'bg-orange-600/30 text-orange-200 border border-orange-500/50' : 'bg-orange-200 text-orange-800 border border-orange-400',
      urgent: isDark ? 'bg-red-600/20 text-red-300 border border-red-500/30' : 'bg-red-100 text-red-700 border border-red-300',
      urgente: isDark ? 'bg-red-600/20 text-red-300 border border-red-500/30' : 'bg-red-100 text-red-700 border border-red-300'
    };

    const labels = {
      low: 'Baixa',
      baixa: 'Baixa',
      medium: 'Média',
      normal: 'Normal',
      high: 'Alta',
      alta: 'Alta',
      urgent: 'Urgente',
      urgente: 'Urgente'
    };

    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${styles[urgency as keyof typeof styles] || (isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300')}`}>
        {labels[urgency as keyof typeof labels] || urgency}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      open: isDark ? 'bg-yellow-600/20 text-yellow-300 border border-yellow-500/30' : 'bg-yellow-100 text-yellow-700 border border-yellow-300',
      aguardando_propostas: isDark ? 'bg-orange-600/20 text-orange-300 border border-orange-500/30' : 'bg-orange-100 text-orange-700 border border-orange-300',
      proposals_received: isDark ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30' : 'bg-blue-100 text-blue-700 border border-blue-300',
      em_negociacao: isDark ? 'bg-orange-600/30 text-orange-200 border border-orange-500/50' : 'bg-orange-200 text-orange-800 border border-orange-400',
      accepted: isDark ? 'bg-green-600/20 text-green-300 border border-green-500/30' : 'bg-green-100 text-green-700 border border-green-300',
      aceito: isDark ? 'bg-green-600/20 text-green-300 border border-green-500/30' : 'bg-green-100 text-green-700 border border-green-300',
      completed: isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300',
      concluido: isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300',
      cancelled: isDark ? 'bg-red-600/20 text-red-300 border border-red-500/30' : 'bg-red-100 text-red-700 border border-red-300',
      cancelado: isDark ? 'bg-red-600/20 text-red-300 border border-red-500/30' : 'bg-red-100 text-red-700 border border-red-300'
    };

    const labels = {
      open: 'Aberto',
      aguardando_propostas: 'Aguardando Propostas',
      proposals_received: 'Propostas Recebidas',
      em_negociacao: 'Em Negociação',
      accepted: 'Aceito',
      aceito: 'Aceito',
      completed: 'Concluído',
      concluido: 'Concluído',
      cancelled: 'Cancelado',
      cancelado: 'Cancelado'
    };

    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${styles[status as keyof typeof styles] || (isDark ? 'bg-gray-800 text-gray-300 border border-gray-600' : 'bg-gray-100 text-gray-700 border border-gray-300')}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  // Mostrar erro se houver
  if (error) {
    return (
      <div className={`min-h-screen ${loadingBg} layout-client flex items-center justify-center`}>
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className={`text-xl font-semibold ${loadingText} mb-2`}>Algo deu errado</h2>
          <p className={`${loadingMuted} mb-6`}>{error}</p>
          <div className="flex gap-3 justify-center">
            <button 
              onClick={() => router.push('/pedidos')}
              className={`px-4 py-2 ${isDark ? 'bg-gray-600 hover:bg-gray-800' : 'bg-gray-300 hover:bg-gray-400'} text-white rounded-lg transition-colors`}
            >
              Voltar aos Pedidos
            </button>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-colors"
            >
              Recarregar Página
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`min-h-screen ${loadingBg} layout-client flex items-center justify-center`}>
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto mb-4"></div>
          <div className={`text-lg ${loadingMuted}`}>Carregando detalhes do pedido...</div>
        </div>
      </div>
    );
  }

  if (!serviceRequest) {
    return (
      <div className={`min-h-screen ${loadingBg} layout-client flex items-center justify-center`}>
        <div className="text-center">
          <div className={`text-lg ${loadingMuted} mb-4`}>Pedido não encontrado</div>
          <Link href="/pedidos" className="text-[var(--primary-orange)] hover:text-orange-400 font-semibold transition-colors">
            Voltar aos pedidos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen layout-client ${pageBackground}`}>
      {/* Header */}
      <div className={`${headerBg} border-b px-4 py-4 sticky top-0 z-40 backdrop-blur-sm`}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/pedidos"
              className={`p-2 ${hoverBg} rounded-lg transition-colors`}
            >
              <ArrowLeft className={`h-6 w-6 ${textPrimary}`} />
            </Link>
            <div>
              <h1 className={`text-xl font-bold ${textPrimary}`}>Detalhes do Pedido</h1>
              <p className={`${textMuted} text-sm`}>ID: {serviceRequest.id}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className={`h-6 w-6 ${textMuted} hover:text-[var(--primary-orange)] transition-colors`} />
              {unreadNotifications > 0 && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
                </div>
              )}
            </div>
            
            <button
              onClick={toggleTheme}
              className={`p-2 ${hoverBg} rounded-lg transition-colors ${
                isDark 
                  ? 'text-yellow-400 hover:text-yellow-300' 
                  : 'text-[var(--primary-orange)] hover:text-orange-600'
              }`}
            >
              {isDark ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
            </button>
            
            <Link
              href="/settings"
              className={`p-2 ${hoverBg} rounded-lg transition-colors`}
            >
              <Settings className={`h-6 w-6 ${textMuted} hover:text-[var(--primary-orange)] transition-colors`} />
            </Link>
          </div>
        </div>
      </div>

      <div className={`max-w-4xl mx-auto p-4 pb-20 ${pageBackground}`}>
        <motion.div
          variants={fadeInVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {/* Informações do Pedido */}
          <div className={`${cardBg} border rounded-2xl p-6`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className={`text-2xl font-bold ${textPrimary} mb-2`}>{serviceRequest.title}</h2>
                <div className={`flex items-center gap-4 text-sm ${textSecondary}`}>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {getUrgencyBadge(
                      serviceRequest.scheduling?.urgency || 
                      serviceRequest.urgency || 
                      'medium'
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    {(() => {
                      try {
                        if (typeof serviceRequest.budget === 'object' && serviceRequest.budget !== null) {
                          const min = typeof serviceRequest.budget.min === 'number' ? serviceRequest.budget.min : 0;
                          const max = typeof serviceRequest.budget.max === 'number' ? serviceRequest.budget.max : 0;
                          return `R$ ${min.toFixed(2)} - R$ ${max.toFixed(2)}`;
                        } else {
                          const budgetNum = Number(serviceRequest.budget || 0);
                          return isNaN(budgetNum) ? 'R$ 0,00' : `R$ ${budgetNum.toFixed(2)}`;
                        }
                      } catch (budgetError) {
                        console.error('❌ Erro ao formatar budget:', budgetError);
                        return 'R$ 0,00';
                      }
                    })()}
                  </span>
                  <span className={`${isDark ? 'bg-neutral-black-lighter' : 'bg-gray-100'} px-2 py-1 rounded text-sm ${textPrimary} border border-[var(--primary-orange)]/30`}>{serviceRequest.category}</span>
                  {getStatusBadge(serviceRequest.status)}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className={`text-lg font-semibold ${textPrimary} mb-2`}>Descrição</h3>
                <p className={textSecondary}>{serviceRequest.description}</p>
              </div>

              {/* Exibir imagens do pedido */}
              {(() => {
                try {
                  console.log('🖼️ Renderizando imagens - serviceRequest.images:', serviceRequest.images);
                  console.log('🖼️ Renderizando imagens - serviceRequest.imageUrl:', serviceRequest.imageUrl);
                  
                  const imagesArray = serviceRequest.images && Array.isArray(serviceRequest.images) 
                    ? serviceRequest.images.filter((img: any) => img && typeof img === 'string' && img.length > 0)
                    : [];
                  
                  const hasImages = imagesArray.length > 0 || 
                                   (serviceRequest.imageUrl && typeof serviceRequest.imageUrl === 'string' && serviceRequest.imageUrl.length > 0);
                  
                  console.log('🖼️ hasImages:', hasImages, 'imagesArray.length:', imagesArray.length);
                  
                  if (!hasImages) {
                    console.log('⚠️ Nenhuma imagem encontrada para exibir');
                    return null;
                  }
                  
                  const imagesToShow = imagesArray.length > 0 ? imagesArray : (serviceRequest.imageUrl ? [serviceRequest.imageUrl] : []);
                  
                  console.log('🖼️ Imagens para exibir:', imagesToShow);
                  
                  return (
                    <div>
                      <h3 className={`text-lg font-semibold ${textPrimary} mb-2`}>Foto(s) do Serviço</h3>
                      <div className="flex flex-wrap gap-4">
                        {imagesToShow.map((imageUrl, index) => {
                          if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.length === 0) {
                            console.warn('⚠️ URL de imagem inválida no índice', index, ':', imageUrl);
                            return null;
                          }
                          
                          console.log('🖼️ Renderizando imagem', index, ':', imageUrl);
                          
                          return (
                            <div key={index} className="relative">
                              <img
                                src={imageUrl}
                                alt={`Foto do serviço ${index + 1}`}
                                className={`w-full max-w-sm h-64 object-cover rounded-lg border border-[var(--primary-orange)]/30`}
                                onLoad={() => {
                                  console.log('✅ Imagem carregada com sucesso:', imageUrl);
                                }}
                                onError={(e) => {
                                  console.error('❌ Erro ao carregar imagem:', imageUrl);
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  // Mostrar placeholder de erro
                                  const placeholder = document.createElement('div');
                                  placeholder.className = `${isDark ? 'bg-neutral-black-lighter text-gray-400' : 'bg-gray-100 text-gray-500'} w-full max-w-sm h-64 rounded-lg border border-[var(--primary-orange)]/30 flex items-center justify-center`;
                                  placeholder.textContent = 'Erro ao carregar imagem';
                                  target.parentElement?.appendChild(placeholder);
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                } catch (imageError) {
                  console.error('❌ Erro ao renderizar imagens:', imageError);
                  return (
                    <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4">
                      <p className="text-red-300 text-sm">Erro ao carregar imagens: {imageError instanceof Error ? imageError.message : 'Erro desconhecido'}</p>
                    </div>
                  );
                }
              })()}

              <div className={`grid md:grid-cols-2 gap-4 pt-4 border-t border-[var(--primary-orange)]/20`}>
                <div className={`flex items-center ${textSecondary}`}>
                  <DollarSign className="h-4 w-4 mr-2" />
                  <span>Orçamento: {(() => {
                    try {
                      if (typeof serviceRequest.budget === 'object' && serviceRequest.budget !== null) {
                        const min = typeof serviceRequest.budget.min === 'number' ? serviceRequest.budget.min : 0;
                        const max = typeof serviceRequest.budget.max === 'number' ? serviceRequest.budget.max : 0;
                        return `R$ ${min.toFixed(2)} - R$ ${max.toFixed(2)}`;
                      } else {
                        const budgetNum = Number(serviceRequest.budget || 0);
                        return isNaN(budgetNum) ? 'R$ 0,00' : `R$ ${budgetNum.toFixed(2)}`;
                      }
                    } catch (budgetError) {
                      console.error('❌ Erro ao formatar budget:', budgetError);
                      return 'R$ 0,00';
                    }
                  })()}</span>
                </div>
                <div className={`flex items-center ${textSecondary}`}>
                  <Calendar className="h-4 w-4 mr-2" />
                  <span>Criado em: {
                    serviceRequest.createdAt?.toDate 
                      ? serviceRequest.createdAt.toDate().toLocaleDateString('pt-BR')
                      : serviceRequest.createdAt instanceof Date
                      ? serviceRequest.createdAt.toLocaleDateString('pt-BR')
                      : serviceRequest.createdAt
                      ? new Date(serviceRequest.createdAt).toLocaleDateString('pt-BR')
                      : 'N/A'
                  }</span>
                </div>
              </div>
            </div>
          </div>

          {/* 🔥 Botão para Cliente Confirmar que Serviço foi Feito (se pagamento está retido) */}
          {serviceRequest.status === 'accepted' && heldPayment && heldPayment.status === 'held' && user?.uid === serviceRequest.clientId && (
            <div className={`${cardBg} border border-yellow-500/50 rounded-2xl p-6`}>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>💰 Pagamento Retido</h3>
                  <p className={textSecondary}>
                    O valor de <strong>R$ {heldPayment.amount.toFixed(2)}</strong> está retido em sua carteira.
                    Confirme quando o serviço for concluído para liberar o pagamento ao profissional.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    if (!confirm('Confirmar que o serviço foi concluído? O pagamento será liberado após aprovação do admin.')) {
                      return;
                    }
                    
                    setConfirmingService(true);
                    try {
                      const { confirmServiceCompleted } = await import('@/services/payments');
                      await confirmServiceCompleted(heldPayment.id);
                      alert('✅ Serviço confirmado! O pagamento será liberado após aprovação do admin.');
                      setHeldPayment({ ...heldPayment, status: 'client_confirmed' });
                    } catch (error: any) {
                      console.error('❌ Erro ao confirmar serviço:', error);
                      alert(error.message || 'Erro ao confirmar serviço. Tente novamente.');
                    } finally {
                      setConfirmingService(false);
                    }
                  }}
                  disabled={confirmingService}
                  className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {confirmingService ? (
                    <>
                      <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>Confirmando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5" />
                      <span>Confirmar Serviço Concluído</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Mensagem se cliente já confirmou mas aguardando admin */}
          {serviceRequest.status === 'accepted' && heldPayment && heldPayment.status === 'client_confirmed' && user?.uid === serviceRequest.clientId && (
            <div className={`${cardBg} border border-blue-500/50 rounded-2xl p-6`}>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/20 rounded-xl">
                  <Clock className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${textPrimary} mb-1`}>⏳ Aguardando Aprovação do Admin</h3>
                  <p className={textSecondary}>
                    Você confirmou que o serviço foi concluído. O pagamento será liberado após aprovação do administrador.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Botão de Avaliar (se serviço concluído e pode avaliar) */}
          {serviceRequest.status === 'completed' && canReview && !existingReview && (
            <div className={`${cardBg} border border-[var(--primary-orange)]/50 rounded-2xl p-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>⭐ Avalie o Serviço</h3>
                  <p className={textSecondary}>Compartilhe sua experiência e ajude outros usuários</p>
                </div>
                <button
                  onClick={() => setShowReviewModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all flex items-center gap-2"
                >
                  <Star className="h-5 w-5" />
                  Avaliar
                </button>
              </div>
            </div>
          )}

          {/* Avaliação Existente */}
          {existingReview && (
            <div className={`${cardBg} border rounded-2xl p-6`}>
              <h3 className={`text-lg font-bold ${textPrimary} mb-4`}>⭐ Sua Avaliação</h3>
              <div className="flex items-center gap-2 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-5 w-5 ${
                      i < existingReview.rating
                        ? 'text-yellow-400 fill-current'
                        : isDark
                        ? 'text-gray-600'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
                <span className={`ml-2 ${textSecondary}`}>{existingReview.rating}/5</span>
              </div>
              <p className={textSecondary}>{existingReview.comment}</p>
            </div>
          )}

          {/* Propostas */}
          <div className={`${cardBg} border rounded-2xl p-6`}>
            <h2 className={`text-xl font-bold ${textPrimary} mb-6`}>
              Propostas Recebidas ({proposals.length})
            </h2>

            {proposals.length === 0 ? (
              <div className="text-center py-8">
                <Clock className={`h-16 w-16 ${textMuted} mx-auto mb-4`} />
                <h3 className={`text-lg font-semibold ${textPrimary} mb-2`}>Nenhuma proposta ainda</h3>
                <p className={textSecondary}>Aguarde profissionais interessados em seu pedido.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {proposals.map((proposal) => {
                  const proposalCardBg = isDark
                    ? 'bg-neutral-black-lighter border-[var(--primary-orange)]/20'
                    : 'bg-white border-[var(--primary-orange)]/20';
                  
                  return (
                  <div key={proposal.id} className={`${proposalCardBg} border rounded-xl p-4`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-[var(--primary-orange)]" />
                        </div>
                        <div>
                          <h3 className={`font-bold ${textPrimary}`}>{proposal.professionalName}</h3>
                          <p className={`${textMuted} text-sm`}>{proposal.professionalEmail}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                          R$ {Number(proposal.price || 0).toFixed(2)}
                        </div>
                        {proposal.status && (
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                            proposal.status === 'aceita' 
                              ? `${isDark ? 'bg-green-600/20 text-green-300' : 'bg-green-100 text-green-700'} border border-green-500/30`
                              : proposal.status === 'rejeitada'
                              ? `${isDark ? 'bg-red-600/20 text-red-300' : 'bg-red-100 text-red-700'} border border-red-500/30`
                              : `${isDark ? 'bg-yellow-600/20 text-yellow-300' : 'bg-yellow-100 text-yellow-700'} border border-yellow-500/30`
                          }`}>
                            {proposal.status === 'aceita' ? 'Aceita' : 
                             proposal.status === 'rejeitada' ? 'Rejeitada' : 'Pendente'}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className={`${textSecondary} mb-4`}>{proposal.message}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className={textMuted}>Duração:</span>
                        <p className={textPrimary}>{proposal.estimatedDuration}</p>
                      </div>
                      <div>
                        <span className={textMuted}>Disponibilidade:</span>
                        <p className={textPrimary}>{proposal.availability}</p>
                      </div>
                      <div>
                        <span className={textMuted}>Enviado em:</span>
                        <p className={textPrimary}>{proposal.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') || 'N/A'}</p>
                      </div>
                    </div>

                    {proposal.status === 'pendente' && (
                      <div className="flex gap-3 mt-4">
                        <button
                          onClick={() => handleAcceptProposal(proposal.id)}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                        >
                          <Check className="h-4 w-4" />
                          Aceitar Proposta
                        </button>
                        <button
                          onClick={() => handleRejectProposal(proposal.id)}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                        >
                          Rejeitar
                        </button>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Modal de Avaliação */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`${cardBg} border rounded-2xl p-6 w-full max-w-md`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xl font-bold ${textPrimary}`}>⭐ Avaliar Serviço</h3>
              <button
                onClick={() => setShowReviewModal(false)}
                className={`p-2 ${hoverBg} rounded-lg transition-colors`}
              >
                <X className={`h-5 w-5 ${textMuted}`} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Rating */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${textPrimary}`}>
                  Avaliação (1-5 estrelas)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setReviewRating(rating)}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-8 w-8 transition-all ${
                          rating <= reviewRating
                            ? 'text-yellow-400 fill-current'
                            : isDark
                            ? 'text-gray-600'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className={`ml-2 ${textSecondary}`}>{reviewRating}/5</span>
                </div>
              </div>

              {/* Comentário */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${textPrimary}`}>
                  Comentário *
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Compartilhe sua experiência com este serviço..."
                  rows={4}
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    isDark
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-neutral-black placeholder-gray-400'
                  }`}
                />
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowReviewModal(false)}
                  disabled={submittingReview}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    isDark
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-neutral-black'
                  } disabled:opacity-50`}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmitReview}
                  disabled={submittingReview || !reviewComment.trim()}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {submittingReview ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Star className="h-4 w-4" />
                      Enviar Avaliação
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
