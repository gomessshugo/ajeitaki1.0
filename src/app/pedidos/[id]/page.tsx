'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { ArrowLeft, Clock, MapPin, DollarSign, Calendar, User, Star, Check, Bell, Settings, LogOut, Moon, Sun, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import MapView from '@/components/MapView';
import { createReview, canUserReviewService, getReviewByServiceAndReviewer, listenToServiceReviews } from '@/services/reviews';
import { cancelServiceRequest } from '@/services/serviceRequests';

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
  professionalPhoto?: string;
  professionalRating?: number;
  professionalReviewCount?: number;
  professionalCompletedJobs?: number;
  professionalSpecialties?: string[];
  message: string;
  price: number;
  estimatedDuration: string;
  estimatedTime?: string;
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
  const [professionalData, setProfessionalData] = useState<Record<string, any>>({});
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDescription, setDisputeDescription] = useState('');
  const [openingDispute, setOpeningDispute] = useState(false);
  const [existingDispute, setExistingDispute] = useState<any>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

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
                } else {
                  console.log('ℹ️ Nenhum pagamento retido encontrado para este serviço');
                }
              } catch (paymentError: any) {
                console.warn('⚠️ Erro ao buscar pagamento retido:', paymentError);
                // Não bloquear a exibição da página se houver erro ao buscar pagamento
                // O erro pode ser de permissões do Firestore, mas a página ainda deve ser exibida
                if (paymentError?.code === 'permission-denied') {
                  console.warn('⚠️ Permissão negada ao buscar pagamento. Verifique as regras do Firestore.');
                }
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
                  
                  // Buscar dados completos dos profissionais
                  proposalsData.forEach(async (proposal) => {
                    if (proposal.professionalId && !professionalData[proposal.professionalId]) {
                      try {
                        const profDoc = await getDoc(doc(db, 'users', proposal.professionalId));
                        if (profDoc.exists()) {
                          const profData = profDoc.data();
                          setProfessionalData(prev => ({
                            ...prev,
                            [proposal.professionalId]: {
                              photo: profData.avatar || profData.photoURL || null,
                              rating: profData.rating || 0,
                              reviewCount: profData.reviewCount || 0,
                              completedJobs: profData.completedJobs || 0,
                              specialties: profData.specialties || [],
                              verified: profData.verified || false
                            }
                          }));
                        }
                      } catch (error) {
                        console.error('Erro ao buscar dados do profissional:', error);
                      }
                    }
                  });
                  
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

  // 🔥 VERIFICAR SE JÁ EXISTE DISPUTA PARA ESTE SERVIÇO
  useEffect(() => {
    if (!user || !serviceRequest || !heldPayment) return;

    const checkDispute = async () => {
      try {
        const { getDisputeById, getClientDisputes } = await import('@/services/disputes');
        const clientDisputes = await getClientDisputes(user.uid);
        const disputeForThisService = clientDisputes.find(
          d => d.serviceRequestId === serviceRequest.id && d.paymentId === heldPayment.id
        );
        if (disputeForThisService) {
          setExistingDispute(disputeForThisService);
        }
      } catch (error) {
        console.error('❌ Erro ao verificar disputa:', error);
      }
    };

    checkDispute();
  }, [user, serviceRequest, heldPayment]);

  // 🔥 ABRIR DISPUTA
  const handleOpenDispute = async () => {
    if (!user || !serviceRequest || !heldPayment) return;

    if (!disputeReason || !disputeDescription.trim()) {
      alert('Por favor, preencha o motivo e a descrição da disputa.');
      return;
    }

    setOpeningDispute(true);
    try {
      const { createDispute } = await import('@/services/disputes');
      const disputeId = await createDispute({
        serviceRequestId: serviceRequest.id,
        paymentId: heldPayment.id,
        clientId: user.uid,
        clientName: user.displayName || 'Cliente',
        professionalId: serviceRequest.acceptedProfessionalId || '',
        professionalName: serviceRequest.acceptedProfessionalName || 'Profissional',
        reason: disputeReason,
        description: disputeDescription,
        clientMessage: disputeDescription
      });

      alert('✅ Disputa aberta com sucesso! O profissional e o administrador foram notificados.');
      setShowDisputeModal(false);
      setDisputeReason('');
      setDisputeDescription('');
      
      // Buscar disputa criada
      const { getDisputeById } = await import('@/services/disputes');
      const newDispute = await getDisputeById(disputeId);
      if (newDispute) {
        setExistingDispute(newDispute);
      }
    } catch (error: any) {
      console.error('❌ Erro ao abrir disputa:', error);
      alert(error.message || 'Erro ao abrir disputa. Tente novamente.');
    } finally {
      setOpeningDispute(false);
    }
  };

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
                    <div className="mb-6">
                      <h3 className={`text-lg font-semibold ${textPrimary} mb-4`}>Foto(s) do Serviço</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {imagesToShow.map((imageUrl, index) => {
                          if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.length === 0) {
                            console.warn('⚠️ URL de imagem inválida no índice', index, ':', imageUrl);
                            return null;
                          }
                          
                          console.log('🖼️ Renderizando imagem', index, ':', imageUrl);
                          
                          return (
                            <div key={index} className="relative group">
                              <img
                                src={imageUrl}
                                alt={`Foto do serviço ${index + 1}`}
                                className={`w-full h-48 sm:h-64 object-cover rounded-lg border-2 border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 transition-all cursor-pointer`}
                                onClick={() => {
                                  // Abrir imagem em tela cheia
                                  window.open(imageUrl, '_blank');
                                }}
                                onLoad={() => {
                                  console.log('✅ Imagem carregada com sucesso:', imageUrl);
                                }}
                                onError={(e) => {
                                  console.error('❌ Erro ao carregar imagem:', imageUrl);
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  // Mostrar placeholder de erro
                                  const placeholder = document.createElement('div');
                                  placeholder.className = `${isDark ? 'bg-neutral-black-lighter text-gray-400' : 'bg-gray-100 text-gray-500'} w-full h-48 sm:h-64 rounded-lg border-2 border-[var(--primary-orange)]/30 flex items-center justify-center text-sm`;
                                  placeholder.textContent = 'Erro ao carregar imagem';
                                  target.parentElement?.appendChild(placeholder);
                                }}
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 rounded-lg transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <span className="text-white text-sm font-semibold">Clique para ampliar</span>
                              </div>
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

          {/* 🔥 Mapa com Localização */}
          {serviceRequest.location && (
            <div className="mb-6">
              <MapView
                location={serviceRequest.location}
                professionalLocation={
                  serviceRequest.acceptedProfessionalId && professionalData[serviceRequest.acceptedProfessionalId]?.location
                    ? {
                        ...professionalData[serviceRequest.acceptedProfessionalId].location,
                        name: serviceRequest.acceptedProfessionalName || 'Profissional'
                      }
                    : undefined
                }
                showRouteButtons={true}
                height="400px"
              />
            </div>
          )}

          {/* 🔥 Widget de Confirmação de Serviço */}
          {/* Mostrar quando serviço está concluído e precisa de confirmação */}
          {serviceRequest.status === 'completed' && heldPayment && heldPayment.status === 'held' && user?.uid === serviceRequest.clientId && (
            <div className={`${cardBg} border border-[var(--primary-orange)]/50 rounded-2xl p-6 mb-6`}>
              <div className="flex items-start gap-4">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl flex-shrink-0">
                  <CheckCircle className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <div className="flex-1">
                  <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>✅ Serviço Concluído - Confirmação Necessária</h3>
                  <p className={`${textSecondary} mb-4`}>
                    O profissional marcou o serviço como concluído. Confirme que o trabalho foi realizado conforme esperado para liberar o pagamento de <strong className="text-white">R$ {heldPayment.amount.toFixed(2)}</strong>.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={async () => {
                        if (!confirm('Confirmar que o serviço foi concluído conforme esperado? O pagamento será liberado após aprovação do admin.')) {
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
                      disabled={confirmingService || existingDispute}
                      className="px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
                    {!existingDispute && (
                      <button
                        onClick={() => setShowDisputeModal(true)}
                        disabled={confirmingService}
                        className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <AlertTriangle className="h-5 w-5" />
                        <span>Abrir Disputa</span>
                      </button>
                    )}
                  </div>
                  {existingDispute && (
                    <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <h4 className={`font-semibold ${textPrimary} mb-1`}>⚠️ Disputa Aberta</h4>
                          <p className={`text-sm ${textSecondary} mb-2`}>
                            Status: <strong>{existingDispute.status === 'open' ? 'Aguardando Resposta' : existingDispute.status === 'responded' ? 'Aguardando Análise' : existingDispute.status === 'resolved' ? 'Resolvida' : 'Fechada'}</strong>
                          </p>
                          <Link
                            href={`/cliente/disputas/${existingDispute.id}`}
                            className="text-[var(--primary-orange)] hover:text-orange-400 text-sm font-semibold transition-colors"
                          >
                            Ver Detalhes da Disputa →
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 🔥 Botão para Cliente Confirmar que Serviço foi Feito (se pagamento está retido e serviço ainda não concluído) */}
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

          {/* Botão de Cancelar Pedido */}
          {user?.uid === serviceRequest.clientId && 
           ['open', 'accepted', 'in_progress'].includes(serviceRequest.status) && 
           serviceRequest.status !== 'cancelled' && (
            <div className={`${cardBg} border border-red-500/50 rounded-2xl p-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>❌ Cancelar Pedido</h3>
                  <p className={textSecondary}>
                    Se você não precisa mais deste serviço, pode cancelar o pedido.
                    {heldPayment && heldPayment.status === 'held' && (
                      <span className="block mt-1 text-yellow-400">
                        O valor de R$ {heldPayment.amount.toFixed(2)} será reembolsado automaticamente.
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all flex items-center gap-2"
                >
                  <X className="h-5 w-5" />
                  Cancelar Pedido
                </button>
              </div>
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
                  
                  const profData = professionalData[proposal.professionalId] || {};
                  const profPhoto = profData.photo || proposal.professionalPhoto;
                  const profRating = profData.rating || proposal.professionalRating || 0;
                  const profReviewCount = profData.reviewCount || proposal.professionalReviewCount || 0;
                  const profCompletedJobs = profData.completedJobs || proposal.professionalCompletedJobs || 0;
                  const profSpecialties = profData.specialties || proposal.professionalSpecialties || [];
                  const isVerified = profData.verified || false;
                  
                  return (
                  <div key={proposal.id} className={`${proposalCardBg} border-2 rounded-xl p-6 hover:border-[var(--primary-orange)]/50 transition-all`}>
                    {/* Header com Foto e Nome */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4 flex-1">
                        {profPhoto ? (
                          <img 
                            src={profPhoto} 
                            alt={proposal.professionalName}
                            className="w-16 h-16 rounded-full object-cover border-2 border-[var(--primary-orange)]/30"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center border-2 border-[var(--primary-orange)]/30">
                            <User className="h-8 w-8 text-[var(--primary-orange)]" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className={`text-lg font-bold ${textPrimary}`}>{proposal.professionalName}</h3>
                            {isVerified && (
                              <div className="p-1 bg-blue-500/20 rounded-full">
                                <Check className="h-4 w-4 text-blue-400" />
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            {profRating > 0 && (
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-400 fill-current" />
                                <span className={`text-sm font-semibold ${textPrimary}`}>{profRating.toFixed(1)}</span>
                                {profReviewCount > 0 && (
                                  <span className={`text-xs ${textMuted} ml-1`}>({profReviewCount})</span>
                                )}
                              </div>
                            )}
                            {profCompletedJobs > 0 && (
                              <span className={`text-xs ${textMuted}`}>• {profCompletedJobs} trabalhos</span>
                            )}
                          </div>
                          {profSpecialties.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {profSpecialties.slice(0, 3).map((specialty: string, idx: number) => (
                                <span key={idx} className={`text-xs px-2 py-1 rounded-full ${isDark ? 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)]' : 'bg-orange-100 text-orange-700'} border border-[var(--primary-orange)]/30`}>
                                  {specialty}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <div className={`text-2xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'} mb-1`}>
                          R$ {Number(proposal.price || 0).toFixed(2).replace('.', ',')}
                        </div>
                        {proposal.status && (
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            proposal.status === 'accepted' || proposal.status === 'aceita'
                              ? `${isDark ? 'bg-green-600/20 text-green-300' : 'bg-green-100 text-green-700'} border border-green-500/30`
                              : proposal.status === 'rejected' || proposal.status === 'rejeitada'
                              ? `${isDark ? 'bg-red-600/20 text-red-300' : 'bg-red-100 text-red-700'} border border-red-500/30`
                              : `${isDark ? 'bg-yellow-600/20 text-yellow-300' : 'bg-yellow-100 text-yellow-700'} border border-yellow-500/30`
                          }`}>
                            {proposal.status === 'accepted' || proposal.status === 'aceita' ? 'Aceita' : 
                             proposal.status === 'rejected' || proposal.status === 'rejeitada' ? 'Rejeitada' : 'Pendente'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mensagem da Proposta */}
                    <div className={`${isDark ? 'bg-neutral-black/50' : 'bg-gray-50'} rounded-lg p-4 mb-4`}>
                      <p className={`${textSecondary} leading-relaxed`}>{proposal.message}</p>
                    </div>

                    {/* Informações da Proposta */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                      <div className={`${isDark ? 'bg-neutral-black/30' : 'bg-gray-50'} rounded-lg p-3`}>
                        <span className={`text-xs ${textMuted} block mb-1`}>⏱️ Tempo Estimado</span>
                        <p className={`${textPrimary} font-medium`}>{proposal.estimatedTime || proposal.estimatedDuration || 'Não informado'}</p>
                      </div>
                      <div className={`${isDark ? 'bg-neutral-black/30' : 'bg-gray-50'} rounded-lg p-3`}>
                        <span className={`text-xs ${textMuted} block mb-1`}>📅 Disponibilidade</span>
                        <p className={`${textPrimary} font-medium`}>{proposal.availability || 'Não informado'}</p>
                      </div>
                      <div className={`${isDark ? 'bg-neutral-black/30' : 'bg-gray-50'} rounded-lg p-3`}>
                        <span className={`text-xs ${textMuted} block mb-1`}>📆 Enviado em</span>
                        <p className={`${textPrimary} font-medium`}>
                          {proposal.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') || 
                           (proposal.createdAt instanceof Date ? proposal.createdAt.toLocaleDateString('pt-BR') : 'N/A')}
                        </p>
                      </div>
                    </div>

                    {/* Botões de Ação */}
                    {proposal.status === 'pending' && (
                      <div className="flex flex-col sm:flex-row gap-3 mt-4">
                        <button
                          onClick={() => router.push(`/professional/${proposal.professionalId}`)}
                          className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                        >
                          <User className="h-4 w-4" />
                          Ver Perfil Completo
                        </button>
                        <button
                          onClick={() => handleRejectProposal(proposal.id)}
                          className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg font-medium transition-colors"
                        >
                          Rejeitar
                        </button>
                        <button
                          onClick={() => handleAcceptProposal(proposal.id)}
                          className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-2 shadow-lg"
                        >
                          <Check className="h-5 w-5" />
                          Aceitar Proposta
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

      {/* Modal de Cancelamento */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`${cardBg} border rounded-2xl p-6 w-full max-w-md`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xl font-bold ${textPrimary}`}>❌ Cancelar Pedido</h3>
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason('');
                }}
                className={`p-2 ${hoverBg} rounded-lg transition-colors`}
              >
                <X className={`h-5 w-5 ${textMuted}`} />
              </button>
            </div>

            <div className="space-y-4">
              <p className={`${textSecondary} text-sm`}>
                Tem certeza que deseja cancelar este pedido? 
                {heldPayment && heldPayment.status === 'held' && (
                  <span className="block mt-2 text-yellow-400 font-semibold">
                    O valor de R$ {heldPayment.amount.toFixed(2)} será reembolsado automaticamente para sua carteira.
                  </span>
                )}
              </p>

              {/* Motivo do Cancelamento */}
              <div>
                <label className={`block text-sm font-semibold ${textPrimary} mb-2`}>
                  Motivo do Cancelamento (opcional)
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500/50 ${
                    isDark
                      ? 'bg-neutral-black/50 border-red-500/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                >
                  <option value="">Selecione um motivo (opcional)</option>
                  <option value="nao_preciso_mais">Não preciso mais do serviço</option>
                  <option value="encontrei_outro_profissional">Encontrei outro profissional</option>
                  <option value="mudanca_de_planos">Mudança de planos</option>
                  <option value="problema_com_profissional">Problema com o profissional</option>
                  <option value="outro">Outro motivo</option>
                </select>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowCancelModal(false);
                    setCancelReason('');
                  }}
                  disabled={cancelling}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    isDark
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-neutral-black'
                  } disabled:opacity-50`}
                >
                  Voltar
                </button>
                <button
                  onClick={async () => {
                    if (!user) return;
                    
                    if (!confirm('Tem certeza que deseja cancelar este pedido?')) {
                      return;
                    }
                    
                    setCancelling(true);
                    try {
                      const result = await cancelServiceRequest(
                        serviceId,
                        user.uid,
                        cancelReason || undefined
                      );
                      
                      let message = '✅ Pedido cancelado com sucesso!';
                      if (result.refunded && result.refundAmount) {
                        message += ` R$ ${result.refundAmount.toFixed(2)} será reembolsado para sua carteira.`;
                      }
                      
                      alert(message);
                      setShowCancelModal(false);
                      setCancelReason('');
                      router.push('/pedidos');
                    } catch (error: any) {
                      console.error('❌ Erro ao cancelar pedido:', error);
                      alert(error.message || 'Erro ao cancelar pedido. Tente novamente.');
                    } finally {
                      setCancelling(false);
                    }
                  }}
                  disabled={cancelling}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {cancelling ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Cancelando...
                    </>
                  ) : (
                    <>
                      <X className="h-4 w-4" />
                      Confirmar Cancelamento
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal de Disputa */}
      {showDisputeModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`${cardBg} border rounded-2xl p-6 w-full max-w-md`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xl font-bold ${textPrimary}`}>⚠️ Abrir Disputa</h3>
              <button
                onClick={() => {
                  setShowDisputeModal(false);
                  setDisputeReason('');
                  setDisputeDescription('');
                }}
                className={`p-2 ${hoverBg} rounded-lg transition-colors`}
              >
                <X className={`h-5 w-5 ${textMuted}`} />
              </button>
            </div>

            <div className="space-y-4">
              <p className={`${textSecondary} text-sm`}>
                Se você não está satisfeito com o serviço prestado, pode abrir uma disputa. 
                O profissional será notificado e terá a oportunidade de responder. 
                Um administrador analisará o caso e tomará uma decisão.
              </p>

              {/* Motivo da Disputa */}
              <div>
                <label className={`block text-sm font-semibold ${textPrimary} mb-2`}>
                  Motivo da Disputa *
                </label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    isDark
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                >
                  <option value="">Selecione um motivo</option>
                  <option value="servico_nao_realizado">Serviço não foi realizado</option>
                  <option value="servico_incompleto">Serviço incompleto</option>
                  <option value="qualidade_ruim">Qualidade ruim do serviço</option>
                  <option value="comportamento_inadequado">Comportamento inadequado do profissional</option>
                  <option value="nao_compareceu">Profissional não compareceu</option>
                  <option value="outro">Outro motivo</option>
                </select>
              </div>

              {/* Descrição */}
              <div>
                <label className={`block text-sm font-semibold ${textPrimary} mb-2`}>
                  Descrição Detalhada *
                </label>
                <textarea
                  value={disputeDescription}
                  onChange={(e) => setDisputeDescription(e.target.value)}
                  placeholder="Descreva detalhadamente o problema. Quanto mais informações, melhor será a análise do caso."
                  rows={5}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 resize-none ${
                    isDark
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-neutral-black placeholder-gray-400'
                  }`}
                />
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowDisputeModal(false);
                    setDisputeReason('');
                    setDisputeDescription('');
                  }}
                  disabled={openingDispute}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    isDark
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-neutral-black'
                  } disabled:opacity-50`}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleOpenDispute}
                  disabled={openingDispute || !disputeReason || !disputeDescription.trim()}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {openingDispute ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Abrindo...
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      Abrir Disputa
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
