'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
  address?: any;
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

export default function DetalhePedidoTest() {
  const params = useParams();
  const router = useRouter();
  const [serviceRequest, setServiceRequest] = useState<ServiceRequest | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const serviceId = params.id as string;

  useEffect(() => {
    // Simular carregamento de dados
    const loadData = async () => {
      try {
        console.log('🔍 Carregando pedido de teste:', serviceId);
        
        // Dados de teste
        const mockServiceRequest: ServiceRequest = {
          id: serviceId,
          clientId: 'test-client-123',
          title: 'Reparo de Torneira',
          description: 'Preciso de um encanador para reparar uma torneira que está vazando na cozinha. O vazamento está aumentando e preciso de uma solução rápida.',
          category: 'Encanamento',
          budget: 150,
          urgency: 'Média',
          status: 'open',
          createdAt: new Date(),
          address: {
            street: 'Rua das Flores, 123',
            neighborhood: 'Centro',
            city: 'São Paulo',
            state: 'SP',
            cep: '01234-567'
          }
        };

        const mockProposals: Proposal[] = [
          {
            id: 'prop-1',
            professionalId: 'prof-1',
            professionalName: 'Carlos Encanador',
            professionalEmail: 'carlos@teste.com',
            message: 'Olá! Posso resolver seu problema de vazamento. Tenho 10 anos de experiência e posso fazer o reparo por R$ 120.',
            price: 120,
            estimatedDuration: '2-3 horas',
            availability: 'Disponível hoje',
            status: 'pending',
            createdAt: new Date()
          },
          {
            id: 'prop-2',
            professionalId: 'prof-2',
            professionalName: 'João Silva',
            professionalEmail: 'joao@teste.com',
            message: 'Boa tarde! Sou especialista em reparos hidráulicos. Posso fazer o serviço por R$ 100 e começar amanhã.',
            price: 100,
            estimatedDuration: '1-2 horas',
            availability: 'Disponível amanhã',
            status: 'pending',
            createdAt: new Date()
          }
        ];

        setServiceRequest(mockServiceRequest);
        setProposals(mockProposals);
        setLoading(false);
        
      } catch (error) {
        console.error('❌ Erro ao carregar dados:', error);
        setError('Erro ao carregar pedido');
        setLoading(false);
      }
    };

    loadData();
  }, [serviceId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-white">Carregando detalhes do pedido...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-500 text-2xl">⚠️</span>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Erro ao carregar pedido</h2>
          <p className="text-gray-400 mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/pedidos"
              className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Voltar aos Pedidos
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-colors"
            >
              Recarregar Página
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!serviceRequest) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-yellow-500 text-2xl">❓</span>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Pedido não encontrado</h2>
          <p className="text-gray-400 mb-6">O pedido solicitado não existe ou foi removido.</p>
          <Link
            href="/pedidos"
            className="px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-colors"
          >
            Voltar aos Pedidos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-black">
      {/* Header */}
      <div className="bg-neutral-black-light/50 border-b border-[var(--primary-orange)]/30 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Link
            href="/pedidos"
            className="p-2 hover:bg-neutral-black/50 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-6 w-6 text-white" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">Detalhes do Pedido</h1>
            <p className="text-gray-400 text-sm">ID: {serviceRequest.id}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Informações do Pedido */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">{serviceRequest.title}</h2>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {serviceRequest.urgency}
                </span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  R$ {serviceRequest.budget}
                </span>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  serviceRequest.status === 'open' ? 'bg-green-500/20 text-green-400' :
                  serviceRequest.status === 'accepted' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {serviceRequest.status === 'open' ? 'Aberto' :
                   serviceRequest.status === 'accepted' ? 'Aceito' : serviceRequest.status}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Descrição</h3>
              <p className="text-gray-300">{serviceRequest.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Categoria</h3>
                <p className="text-gray-300">{serviceRequest.category}</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Orçamento</h3>
                <p className="text-green-400 font-bold text-xl">R$ {serviceRequest.budget}</p>
              </div>
            </div>

            {serviceRequest.address && (
              <div>
                <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Localização
                </h3>
                <p className="text-gray-300">
                  {serviceRequest.address.street}, {serviceRequest.address.neighborhood}<br />
                  {serviceRequest.address.city} - {serviceRequest.address.state}<br />
                  CEP: {serviceRequest.address.cep}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Propostas */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6">Propostas Recebidas ({proposals.length})</h2>
          
          {proposals.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-gray-400 text-2xl">💬</span>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Nenhuma proposta ainda</h3>
              <p className="text-gray-400">Aguarde profissionais interessados em seu pedido.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {proposals.map((proposal) => (
                <div key={proposal.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white">{proposal.professionalName}</h3>
                        <p className="text-gray-400 text-sm">{proposal.professionalEmail}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      proposal.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                      proposal.status === 'accepted' ? 'bg-green-500/20 text-green-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {proposal.status === 'pending' ? 'Pendente' :
                       proposal.status === 'accepted' ? 'Aceita' : 'Rejeitada'}
                    </span>
                  </div>
                  
                  <p className="text-gray-300 mb-4">{proposal.message}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Valor:</span>
                      <p className="text-green-400 font-bold">R$ {proposal.price}</p>
                    </div>
                    <div>
                      <span className="text-gray-400">Duração:</span>
                      <p className="text-white">{proposal.estimatedDuration}</p>
                    </div>
                    <div>
                      <span className="text-gray-400">Disponibilidade:</span>
                      <p className="text-white">{proposal.availability}</p>
                    </div>
                  </div>
                  
                  {proposal.status === 'pending' && (
                    <div className="flex gap-3 mt-4">
                      <button className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                        <Check className="h-4 w-4" />
                        Aceitar Proposta
                      </button>
                      <button className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors">
                        Rejeitar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

