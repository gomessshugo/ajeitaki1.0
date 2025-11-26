'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle, ArrowLeft, Clock, CheckCircle, XCircle,
  Shield, User, FileText, DollarSign, Send
} from 'lucide-react';
import { getDisputeById, resolveDispute, Dispute } from '@/services/disputes';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function AdminDisputeDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceRequest, setServiceRequest] = useState<any>(null);
  const [payment, setPayment] = useState<any>(null);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolution, setResolution] = useState<'release' | 'refund'>('release');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolving, setResolving] = useState(false);

  const disputeId = params.id as string;

  useEffect(() => {
    if (!user) {
      router.push('/admin/login');
      return;
    }

    // Verificar se é admin
    const checkAdmin = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (!userDoc.exists() || userDoc.data().type !== 'admin') {
          router.push('/admin/login');
          return;
        }
      } catch (error) {
        console.error('Erro ao verificar admin:', error);
        router.push('/admin/login');
        return;
      }
    };

    checkAdmin();

    const loadDispute = async () => {
      try {
        const disputeData = await getDisputeById(disputeId);
        if (!disputeData) {
          alert('Disputa não encontrada');
          router.push('/admin/disputas');
          return;
        }

        setDispute(disputeData);

        // Buscar dados do serviço
        if (disputeData.serviceRequestId) {
          const serviceDoc = await getDoc(doc(db, 'service_requests', disputeData.serviceRequestId));
          if (serviceDoc.exists()) {
            setServiceRequest({ id: serviceDoc.id, ...serviceDoc.data() });
          }
        }

        // Buscar dados do pagamento
        if (disputeData.paymentId) {
          const paymentDoc = await getDoc(doc(db, 'payments', disputeData.paymentId));
          if (paymentDoc.exists()) {
            setPayment({ id: paymentDoc.id, ...paymentDoc.data() });
          }
        }
      } catch (error) {
        console.error('Erro ao carregar disputa:', error);
        alert('Erro ao carregar disputa. Tente novamente.');
        router.push('/admin/disputas');
      } finally {
        setLoading(false);
      }
    };

    loadDispute();
  }, [user, disputeId, router]);

  const handleResolve = async () => {
    if (!user || !dispute) return;

    if (!resolutionNotes.trim()) {
      alert('Por favor, adicione observações sobre a resolução.');
      return;
    }

    if (!confirm(`Tem certeza que deseja ${resolution === 'refund' ? 'reembolsar o cliente' : 'liberar o pagamento para o profissional'}?`)) {
      return;
    }

    setResolving(true);
    try {
      await resolveDispute(disputeId, user.uid, resolution, resolutionNotes);
      alert('✅ Disputa resolvida com sucesso!');
      router.push('/admin/disputas');
    } catch (error: any) {
      console.error('Erro ao resolver disputa:', error);
      alert(error.message || 'Erro ao resolver disputa. Tente novamente.');
    } finally {
      setResolving(false);
    }
  };

  const getReasonLabel = (reason: string) => {
    const labels: Record<string, string> = {
      'servico_nao_realizado': 'Serviço não foi realizado',
      'servico_incompleto': 'Serviço incompleto',
      'qualidade_ruim': 'Qualidade ruim do serviço',
      'comportamento_inadequado': 'Comportamento inadequado do profissional',
      'nao_compareceu': 'Profissional não compareceu',
      'outro': 'Outro motivo'
    };
    return labels[reason] || reason;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-400">Carregando disputa...</p>
        </div>
      </div>
    );
  }

  if (!dispute) {
    return null;
  }

  const createdAt = dispute.createdAt?.toDate?.() || new Date(dispute.createdAt || 0);
  const resolvedAt = dispute.resolvedAt?.toDate?.() || (dispute.resolvedAt ? new Date(dispute.resolvedAt) : null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 pb-24">
      {/* Header */}
      <header className="bg-gray-900/95 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="px-4 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin/disputas" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="h-5 w-5" />
                <span>Voltar</span>
              </Link>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-red-500 to-orange-600 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">Detalhes da Disputa</h1>
                  <p className="text-gray-400 text-sm">ID: {dispute.id.substring(0, 8)}</p>
                </div>
              </div>
            </div>
            {dispute.status !== 'resolved' && dispute.status !== 'closed' && (
              <button
                onClick={() => setShowResolveModal(true)}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors font-semibold flex items-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Resolver Disputa
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 lg:px-8 py-8">
        {/* Status Card */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-white">
              Disputa #{dispute.id.substring(0, 8)}
            </h2>
            <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
              dispute.status === 'open' 
                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                : dispute.status === 'responded'
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'bg-green-500/20 text-green-300 border border-green-500/30'
            }`}>
              {dispute.status === 'open' ? 'Aguardando Resposta' : dispute.status === 'responded' ? 'Aguardando Análise' : 'Resolvida'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Criada em:</span>
              <p className="text-white">
                {createdAt.toLocaleDateString('pt-BR', { 
                  day: '2-digit', 
                  month: '2-digit', 
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
            {resolvedAt && (
              <div>
                <span className="text-gray-400">Resolvida em:</span>
                <p className="text-white">
                  {resolvedAt.toLocaleDateString('pt-BR', { 
                    day: '2-digit', 
                    month: '2-digit', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Informações do Pagamento */}
        {payment && (
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-400" />
              Informações do Pagamento
            </h3>
            <div className="space-y-2">
              <p className="text-gray-300">
                <strong>Valor:</strong> <span className="text-white">R$ {payment.amount?.toFixed(2).replace('.', ',') || '0,00'}</span>
              </p>
              <p className="text-gray-300">
                <strong>Status:</strong> <span className="text-white">{payment.status}</span>
              </p>
            </div>
          </div>
        )}

        {/* Informações do Serviço */}
        {serviceRequest && (
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-bold text-white mb-4">Informações do Serviço</h3>
            <div className="space-y-2">
              <p className="text-gray-300">
                <strong>Título:</strong> <span className="text-white">{serviceRequest.title}</span>
              </p>
              {serviceRequest.description && (
                <p className="text-gray-300">
                  <strong>Descrição:</strong> <span className="text-white">{serviceRequest.description}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Informações da Disputa */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-6">
          <h3 className="text-lg font-bold text-white mb-4">Detalhes da Disputa</h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-400 block mb-2">Motivo</label>
              <p className="text-white p-3 rounded-lg bg-gray-900/50">
                {getReasonLabel(dispute.reason)}
              </p>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-400 block mb-2">Descrição do Cliente</label>
              <p className="text-white p-3 rounded-lg bg-gray-900/50 whitespace-pre-wrap">
                {dispute.description}
              </p>
            </div>
          </div>
        </div>

        {/* Resposta do Profissional */}
        {dispute.professionalResponse ? (
          <div className="bg-gray-800/50 border border-blue-500/30 rounded-xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-blue-400" />
              <h3 className="text-lg font-bold text-white">Resposta do Profissional</h3>
            </div>
            <p className="text-white p-3 rounded-lg bg-blue-500/10 whitespace-pre-wrap">
              {dispute.professionalResponse}
            </p>
          </div>
        ) : (
          <div className="bg-gray-800/50 border border-yellow-500/30 rounded-xl p-6 mb-6">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-400" />
              <p className="text-yellow-300">Aguardando resposta do profissional...</p>
            </div>
          </div>
        )}

        {/* Resolução */}
        {dispute.status === 'resolved' && dispute.resolution && (
          <div className={`bg-gray-800/50 border ${
            dispute.resolution === 'refund' 
              ? 'border-green-500/30 bg-green-500/10' 
              : 'border-blue-500/30 bg-blue-500/10'
          } rounded-xl p-6 mb-6`}>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className={`h-5 w-5 ${
                dispute.resolution === 'refund' ? 'text-green-400' : 'text-blue-400'
              }`} />
              <h3 className="text-lg font-bold text-white">Resolução</h3>
            </div>
            <p className="text-white mb-2">
              <strong>Decisão:</strong> {
                dispute.resolution === 'refund' 
                  ? '✅ Reembolso aprovado - O valor foi creditado na carteira do cliente'
                  : '✅ Pagamento liberado - O pagamento foi liberado para o profissional'
              }
            </p>
            {dispute.resolutionNotes && (
              <p className="text-gray-300 mt-3 p-3 rounded-lg bg-gray-900/50 whitespace-pre-wrap">
                <strong>Observações:</strong> {dispute.resolutionNotes}
              </p>
            )}
          </div>
        )}

        {/* Informações das Partes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-blue-400" />
              Cliente
            </h3>
            <p className="text-gray-300">
              <strong>Nome:</strong> <span className="text-white">{dispute.clientName}</span>
            </p>
          </div>
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-purple-400" />
              Profissional
            </h3>
            <p className="text-gray-300">
              <strong>Nome:</strong> <span className="text-white">{dispute.professionalName}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Modal de Resolução */}
      {showResolveModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Resolver Disputa</h3>
              <button
                onClick={() => {
                  setShowResolveModal(false);
                  setResolution('release');
                  setResolutionNotes('');
                }}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <XCircle className="h-5 w-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-gray-300 text-sm">
                Escolha como deseja resolver esta disputa:
              </p>

              {/* Opções de Resolução */}
              <div className="space-y-3">
                <label className="flex items-start gap-3 p-4 border border-gray-700 rounded-lg cursor-pointer hover:border-blue-500/50 transition-colors">
                  <input
                    type="radio"
                    name="resolution"
                    value="release"
                    checked={resolution === 'release'}
                    onChange={(e) => setResolution(e.target.value as 'release')}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold">Liberar Pagamento</p>
                    <p className="text-gray-400 text-sm">O pagamento será liberado para o profissional</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-4 border border-gray-700 rounded-lg cursor-pointer hover:border-red-500/50 transition-colors">
                  <input
                    type="radio"
                    name="resolution"
                    value="refund"
                    checked={resolution === 'refund'}
                    onChange={(e) => setResolution(e.target.value as 'refund')}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold">Reembolsar Cliente</p>
                    <p className="text-gray-400 text-sm">O valor será reembolsado ao cliente</p>
                  </div>
                </label>
              </div>

              {/* Observações */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Observações *
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Adicione observações sobre a resolução desta disputa..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-gray-700 bg-gray-900 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-600/50 resize-none"
                />
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowResolveModal(false);
                    setResolution('release');
                    setResolutionNotes('');
                  }}
                  disabled={resolving}
                  className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleResolve}
                  disabled={resolving || !resolutionNotes.trim()}
                  className="flex-1 px-4 py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {resolving ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Resolvendo...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      Confirmar Resolução
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


