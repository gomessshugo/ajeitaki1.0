'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle, ArrowLeft, Clock, CheckCircle, XCircle,
  Settings, Sun, Moon, LogOut, User, FileText
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { getDisputeById, Dispute } from '@/services/disputes';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function ClientDisputeDetailPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const params = useParams();
  const router = useRouter();
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceRequest, setServiceRequest] = useState<any>(null);

  const disputeId = params.id as string;

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    const loadDispute = async () => {
      try {
        const disputeData = await getDisputeById(disputeId);
        if (!disputeData) {
          alert('Disputa não encontrada');
          router.push('/cliente/disputas');
          return;
        }

        // Verificar se o usuário é o cliente desta disputa
        if (disputeData.clientId !== user.uid) {
          alert('Você não tem permissão para ver esta disputa');
          router.push('/cliente/disputas');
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
      } catch (error) {
        console.error('Erro ao carregar disputa:', error);
        alert('Erro ao carregar disputa. Tente novamente.');
        router.push('/cliente/disputas');
      } finally {
        setLoading(false);
      }
    };

    loadDispute();
  }, [user, disputeId, router]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return (
          <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">
            Aguardando Resposta
          </span>
        );
      case 'responded':
        return (
          <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            Aguardando Análise
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
            Resolvida
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-gray-500/20 text-gray-300 border border-gray-500/30">
            Fechada
          </span>
        );
      default:
        return null;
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

  const isDark = theme === 'dark';
  const textPrimary = isDark ? 'text-white' : 'text-gray-900';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-700';
  const bgClass = isDark ? 'bg-neutral-black' : 'bg-gray-50';
  const cardBg = isDark ? 'bg-neutral-black-light/50' : 'bg-white';
  const borderClass = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-200';

  if (loading) {
    return (
      <div className={`${bgClass} min-h-screen flex items-center justify-center`}>
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto mb-4"></div>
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
    <div className={`${bgClass} min-h-screen flex flex-col`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 w-full bg-neutral-black/95 backdrop-blur-sm border-b ${borderClass} shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <Link href="/cliente/disputas" className="flex items-center gap-2">
            <ArrowLeft className="h-5 w-5 text-[var(--primary-orange)]" />
            <span className="text-white font-semibold">Voltar</span>
          </Link>
          <h1 className="text-xl font-bold text-white">Detalhes da Disputa</h1>
          <button 
            onClick={toggleTheme}
            className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Status Card */}
        <div className={`${cardBg} border ${borderClass} rounded-xl p-6 mb-6`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-2xl font-bold ${textPrimary}`}>
              Disputa #{dispute.id.substring(0, 8)}
            </h2>
            {getStatusBadge(dispute.status)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className={textSecondary}>Criada em:</span>
              <p className={textPrimary}>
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
                <span className={textSecondary}>Resolvida em:</span>
                <p className={textPrimary}>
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

        {/* Informações do Serviço */}
        {serviceRequest && (
          <div className={`${cardBg} border ${borderClass} rounded-xl p-6 mb-6`}>
            <h3 className={`text-lg font-bold ${textPrimary} mb-4`}>Informações do Serviço</h3>
            <div className="space-y-2">
              <p className={textSecondary}>
                <strong>Título:</strong> <span className={textPrimary}>{serviceRequest.title}</span>
              </p>
              {serviceRequest.description && (
                <p className={textSecondary}>
                  <strong>Descrição:</strong> <span className={textPrimary}>{serviceRequest.description}</span>
                </p>
              )}
              <Link
                href={`/pedidos/${serviceRequest.id}`}
                className="text-[var(--primary-orange)] hover:text-orange-400 text-sm font-semibold transition-colors inline-flex items-center gap-1"
              >
                Ver detalhes do serviço →
              </Link>
            </div>
          </div>
        )}

        {/* Informações da Disputa */}
        <div className={`${cardBg} border ${borderClass} rounded-xl p-6 mb-6`}>
          <h3 className={`text-lg font-bold ${textPrimary} mb-4`}>Detalhes da Disputa</h3>
          <div className="space-y-4">
            <div>
              <label className={`text-sm font-semibold ${textSecondary} block mb-2`}>Motivo</label>
              <p className={`${textPrimary} p-3 rounded-lg bg-neutral-black/30`}>
                {getReasonLabel(dispute.reason)}
              </p>
            </div>
            <div>
              <label className={`text-sm font-semibold ${textSecondary} block mb-2`}>Descrição</label>
              <p className={`${textPrimary} p-3 rounded-lg bg-neutral-black/30 whitespace-pre-wrap`}>
                {dispute.description}
              </p>
            </div>
          </div>
        </div>

        {/* Resposta do Profissional */}
        {dispute.professionalResponse && (
          <div className={`${cardBg} border border-blue-500/30 rounded-xl p-6 mb-6`}>
            <div className="flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-blue-400" />
              <h3 className={`text-lg font-bold ${textPrimary}`}>Resposta do Profissional</h3>
            </div>
            <p className={`${textPrimary} p-3 rounded-lg bg-blue-500/10 whitespace-pre-wrap`}>
              {dispute.professionalResponse}
            </p>
          </div>
        )}

        {/* Resolução */}
        {dispute.status === 'resolved' && dispute.resolution && (
          <div className={`${cardBg} border ${
            dispute.resolution === 'refund' 
              ? 'border-green-500/30 bg-green-500/10' 
              : 'border-blue-500/30 bg-blue-500/10'
          } rounded-xl p-6 mb-6`}>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className={`h-5 w-5 ${
                dispute.resolution === 'refund' ? 'text-green-400' : 'text-blue-400'
              }`} />
              <h3 className={`text-lg font-bold ${textPrimary}`}>Resolução</h3>
            </div>
            <p className={`${textPrimary} mb-2`}>
              <strong>Decisão:</strong> {
                dispute.resolution === 'refund' 
                  ? '✅ Reembolso aprovado - O valor foi creditado em sua carteira'
                  : '✅ Pagamento liberado - O pagamento foi liberado para o profissional'
              }
            </p>
            {dispute.resolutionNotes && (
              <p className={`${textSecondary} mt-3 p-3 rounded-lg bg-neutral-black/30 whitespace-pre-wrap`}>
                <strong>Observações:</strong> {dispute.resolutionNotes}
              </p>
            )}
          </div>
        )}

        {/* Informações do Profissional */}
        <div className={`${cardBg} border ${borderClass} rounded-xl p-6`}>
          <h3 className={`text-lg font-bold ${textPrimary} mb-4`}>Profissional</h3>
          <p className={textSecondary}>
            <strong>Nome:</strong> <span className={textPrimary}>{dispute.professionalName}</span>
          </p>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}


