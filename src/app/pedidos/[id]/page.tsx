'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { ArrowLeft, Clock, MapPin, DollarSign, Calendar, User, Star, Check } from 'lucide-react';

interface ServiceRequest {
  id: string;
  clientId: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  urgency: string;
  imageUrl?: string;
  status: string;
  createdAt: any;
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

export default function DetalhePedido() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [serviceRequest, setServiceRequest] = useState<ServiceRequest | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  const serviceId = params.id as string;

  useEffect(() => {
    if (!user || !serviceId) {
      setLoading(false);
      return;
    }

    // Buscar detalhes do serviço
    const fetchServiceRequest = async () => {
      try {
        setLoading(true);
        const docRef = doc(db, 'service_requests', serviceId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          // Verificar se o usuário é o dono do pedido
          if (data.clientId !== user.uid) {
            setLoading(false);
            router.push('/cliente');
            return;
          }
          
          setServiceRequest({
            id: docSnap.id,
            ...data
          } as ServiceRequest);
          
          // Só buscar propostas se o serviço existir
          const proposalsQuery = query(
            collection(db, 'proposals'),
            where('serviceRequestId', '==', serviceId),
            orderBy('createdAt', 'desc')
          );

          const unsubscribe = onSnapshot(proposalsQuery, (querySnapshot) => {
            const proposalsData = querySnapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            })) as Proposal[];
            
            setProposals(proposalsData);
            setLoading(false);
          }, (error) => {
            console.error('Erro ao buscar propostas:', error);
            setLoading(false);
          });

          return unsubscribe;
        } else {
          setLoading(false);
          router.push('/cliente');
        }
      } catch (error) {
        console.error('Erro ao buscar pedido:', error);
        setLoading(false);
        router.push('/cliente');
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

  const handleAcceptProposal = async (proposalId: string) => {
    if (!confirm('Tem certeza que deseja aceitar esta proposta? Isso rejeitará automaticamente as outras propostas.')) {
      return;
    }

    try {
      // Atualizar status do serviço
      await updateDoc(doc(db, 'service_requests', serviceId), {
        status: 'aceito',
        acceptedProposalId: proposalId,
        updatedAt: new Date()
      });

      // Atualizar status das propostas
      proposals.forEach(async (proposal) => {
        const status = proposal.id === proposalId ? 'aceita' : 'rejeitada';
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

  const getUrgencyBadge = (urgency: string) => {
    const styles = {
      baixa: 'bg-gray-600/20 text-gray-300 border border-gray-500/30',
      normal: 'bg-blue-600/20 text-blue-300 border border-blue-500/30',
      alta: 'bg-orange-100 text-orange-800',
      urgente: 'bg-red-600/20 text-red-300 border border-red-500/30'
    };

    const labels = {
      baixa: 'Baixa',
      normal: 'Normal',
      alta: 'Alta',
      urgente: 'Urgente'
    };

    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${styles[urgency as keyof typeof styles] || 'bg-gray-600/20 text-gray-300 border border-gray-500/30'}`}>
        {labels[urgency as keyof typeof labels] || urgency}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      aguardando_propostas: 'bg-yellow-600/20 text-yellow-300 border border-yellow-500/30',
      em_negociacao: 'bg-blue-600/20 text-blue-300 border border-blue-500/30',
      aceito: 'bg-green-600/20 text-green-300 border border-green-500/30',
      concluido: 'bg-gray-600/20 text-gray-300 border border-gray-500/30',
      cancelado: 'bg-red-600/20 text-red-300 border border-red-500/30'
    };

    const labels = {
      aguardando_propostas: 'Aguardando Propostas',
      em_negociacao: 'Em Negociação',
      aceito: 'Aceito',
      concluido: 'Concluído',
      cancelado: 'Cancelado'
    };

    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${styles[status as keyof typeof styles] || 'bg-gray-600/20 text-gray-300 border border-gray-500/30'}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-lg text-gray-300">Carregando...</div>
      </div>
    );
  }

  if (!serviceRequest) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-gray-300 mb-4">Pedido não encontrado</div>
          <Link href="/dashboard" className="text-[var(--primary-orange)] hover:text-orange-400">
            Voltar ao dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-gray-300 hover:text-white mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar ao dashboard
          </Link>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">{serviceRequest.title}</h1>
              <div className="flex items-center space-x-4 mt-2">
                {getStatusBadge(serviceRequest.status)}
                <span className="bg-gray-700/50 px-2 py-1 rounded text-sm text-gray-300 border border-gray-600">{serviceRequest.category}</span>
                {getUrgencyBadge(serviceRequest.urgency)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Detalhes do Serviço */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800/50 rounded-lg shadow-sm border border-gray-600 p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Detalhes do Serviço</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-white mb-2">Descrição</h3>
                  <p className="text-gray-300">{serviceRequest.description}</p>
                </div>

                {serviceRequest.imageUrl && (
                  <div>
                    <h3 className="font-medium text-white mb-2">Foto</h3>
                    <img
                      src={serviceRequest.imageUrl}
                      alt="Foto do serviço"
                      className="w-full max-w-sm h-64 object-cover rounded-lg"
                    />
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4 pt-4 border-t">
                  <div className="flex items-center text-gray-300">
                    <DollarSign className="h-4 w-4 mr-2" />
                    <span>Orçamento: R$ {serviceRequest.budget?.toFixed(2) || '0,00'}</span>
                  </div>
                  <div className="flex items-center text-gray-300">
                    <Calendar className="h-4 w-4 mr-2" />
                    <span>Criado em: {serviceRequest.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Propostas */}
            <div className="bg-gray-800/50 rounded-lg shadow-sm border border-gray-600 p-6">
              <h2 className="text-xl font-semibold mb-4">
                Propostas Recebidas ({proposals.length})
              </h2>

              {proposals.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-300">Ainda não há propostas para este serviço.</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Aguarde, profissionais interessados enviarão suas propostas em breve.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {proposals.map((proposal) => (
                    <div key={proposal.id} className="border border-gray-600 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center">
                          <User className="h-8 w-8 text-gray-400 mr-3" />
                          <div>
                            <h3 className="font-medium text-white">{proposal.professionalName}</h3>
                            <p className="text-sm text-gray-500">{proposal.professionalEmail}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-green-600">
                            R$ {proposal.price.toFixed(2)}
                          </div>
                          {proposal.status && (
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                              proposal.status === 'aceita' 
                                ? 'bg-green-600/20 text-green-300 border border-green-500/30'
                                : proposal.status === 'rejeitada'
                                ? 'bg-red-600/20 text-red-300 border border-red-500/30'
                                : 'bg-yellow-600/20 text-yellow-300 border border-yellow-500/30'
                            }`}>
                              {proposal.status === 'aceita' ? 'Aceita' : 
                               proposal.status === 'rejeitada' ? 'Rejeitada' : 'Pendente'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mb-3">
                        <p className="text-gray-300">{proposal.message}</p>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-500 mb-4">
                        <div>
                          <strong>Prazo estimado:</strong> {proposal.estimatedDuration}
                        </div>
                        <div>
                          <strong>Disponibilidade:</strong> {proposal.availability}
                        </div>
                      </div>

                      {serviceRequest.status === 'aguardando_propostas' && (
                        <button
                          onClick={() => handleAcceptProposal(proposal.id)}
                          className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Aceitar Proposta
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800/50 rounded-lg shadow-sm border border-gray-600 p-6 sticky top-6">
              <h3 className="font-semibold mb-4">Informações do Pedido</h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-500">Status:</span>
                  <div className="mt-1">
                    {getStatusBadge(serviceRequest.status)}
                  </div>
                </div>
                
                <div>
                  <span className="text-gray-500">Categoria:</span>
                  <div className="mt-1 font-medium">{serviceRequest.category}</div>
                </div>
                
                <div>
                  <span className="text-gray-500">Urgência:</span>
                  <div className="mt-1">
                    {getUrgencyBadge(serviceRequest.urgency)}
                  </div>
                </div>
                
                <div>
                  <span className="text-gray-500">Orçamento:</span>
                  <div className="mt-1 font-medium">R$ {serviceRequest.budget?.toFixed(2) || '0,00'}</div>
                </div>
                
                <div>
                  <span className="text-gray-500">Propostas:</span>
                  <div className="mt-1 font-medium">{proposals.length}</div>
                </div>
              </div>

              {serviceRequest.status === 'aguardando_propostas' && (
                <div className="mt-6 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    Seu pedido está ativo! Profissionais podem enviar propostas a qualquer momento.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
