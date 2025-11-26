'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle, ArrowLeft, Clock, CheckCircle, XCircle,
  Settings, Sun, Moon, LogOut
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { listenToClientDisputes, Dispute } from '@/services/disputes';

export default function ClientDisputesPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'responded' | 'resolved'>('all');

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    console.log('🔥 Iniciando listener de disputas para:', user.uid);

    const unsubscribe = listenToClientDisputes(user.uid, (disputesData) => {
      console.log('📥 Disputas recebidas:', disputesData.length);
      setDisputes(disputesData);
      setLoading(false);
    });

    return () => {
      console.log('🛑 Removendo listener de disputas');
      unsubscribe();
    };
  }, [user, router]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return (
          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">
            Aguardando Resposta
          </span>
        );
      case 'responded':
        return (
          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            Aguardando Análise
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
            Resolvida
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-500/20 text-gray-300 border border-gray-500/30">
            Fechada
          </span>
        );
      default:
        return null;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open':
        return <Clock className="h-5 w-5 text-yellow-400" />;
      case 'responded':
        return <AlertTriangle className="h-5 w-5 text-blue-400" />;
      case 'resolved':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'closed':
        return <XCircle className="h-5 w-5 text-gray-400" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-400" />;
    }
  };

  const filteredDisputes = disputes.filter(dispute => {
    if (filter === 'all') return true;
    return dispute.status === filter;
  });

  const isDark = theme === 'dark';
  const textPrimary = isDark ? 'text-white' : 'text-gray-900';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-700';
  const bgClass = isDark ? 'bg-neutral-black' : 'bg-gray-50';
  const cardBg = isDark ? 'bg-neutral-black-light/50' : 'bg-white';
  const borderClass = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-200';

  return (
    <div className={`${bgClass} min-h-screen flex flex-col`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 w-full bg-neutral-black/95 backdrop-blur-sm border-b ${borderClass} shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <Link href="/cliente" className="flex items-center gap-2">
            <ArrowLeft className="h-5 w-5 text-[var(--primary-orange)]" />
            <span className="text-white font-semibold">Voltar</span>
          </Link>
          <h1 className="text-xl font-bold text-white">Minhas Disputas</h1>
          <button 
            onClick={toggleTheme}
            className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Filtros */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'all'
                ? 'bg-[var(--primary-orange)] text-white'
                : isDark
                  ? 'bg-neutral-black-light/50 text-gray-300 hover:bg-neutral-black-light'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Todas ({disputes.length})
          </button>
          <button
            onClick={() => setFilter('open')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'open'
                ? 'bg-[var(--primary-orange)] text-white'
                : isDark
                  ? 'bg-neutral-black-light/50 text-gray-300 hover:bg-neutral-black-light'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Abertas ({disputes.filter(d => d.status === 'open').length})
          </button>
          <button
            onClick={() => setFilter('responded')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'responded'
                ? 'bg-[var(--primary-orange)] text-white'
                : isDark
                  ? 'bg-neutral-black-light/50 text-gray-300 hover:bg-neutral-black-light'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Respondidas ({disputes.filter(d => d.status === 'responded').length})
          </button>
          <button
            onClick={() => setFilter('resolved')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'resolved'
                ? 'bg-[var(--primary-orange)] text-white'
                : isDark
                  ? 'bg-neutral-black-light/50 text-gray-300 hover:bg-neutral-black-light'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Resolvidas ({disputes.filter(d => d.status === 'resolved').length})
          </button>
        </div>

        {/* Lista de Disputas */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-4 text-gray-400">Carregando disputas...</p>
          </div>
        ) : filteredDisputes.length === 0 ? (
          <div className={`${cardBg} border ${borderClass} rounded-xl p-12 text-center`}>
            <AlertTriangle className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>
              Nenhuma disputa encontrada
            </h3>
            <p className={textSecondary}>
              {filter === 'all' 
                ? 'Você ainda não abriu nenhuma disputa.'
                : `Não há disputas com status "${filter}".`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDisputes.map((dispute) => {
              const createdAt = dispute.createdAt?.toDate?.() || new Date(dispute.createdAt || 0);
              
              return (
                <Link
                  key={dispute.id}
                  href={`/cliente/disputas/${dispute.id}`}
                  className={`block ${cardBg} border ${borderClass} hover:border-[var(--primary-orange)]/60 rounded-xl p-6 transition-all`}
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl flex-shrink-0">
                      {getStatusIcon(dispute.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                        <h3 className={`font-bold text-lg ${textPrimary}`}>
                          Disputa #{dispute.id.substring(0, 8)}
                        </h3>
                        {getStatusBadge(dispute.status)}
                      </div>
                      <p className={`${textSecondary} mb-2 line-clamp-2`}>
                        <strong>Motivo:</strong> {dispute.reason}
                      </p>
                      <p className={`${textSecondary} text-sm mb-3 line-clamp-2`}>
                        {dispute.description}
                      </p>
                      <div className="flex items-center justify-between text-sm text-gray-400">
                        <span>
                          Profissional: <strong className="text-white">{dispute.professionalName}</strong>
                        </span>
                        <span>
                          {createdAt.toLocaleDateString('pt-BR', { 
                            day: '2-digit', 
                            month: '2-digit', 
                            year: 'numeric' 
                          })}
                        </span>
                      </div>
                      {dispute.resolution && (
                        <div className={`mt-3 p-3 rounded-lg ${
                          dispute.resolution === 'refund' 
                            ? 'bg-green-500/10 border border-green-500/30' 
                            : 'bg-blue-500/10 border border-blue-500/30'
                        }`}>
                          <p className={`text-sm ${textSecondary}`}>
                            <strong>Resolução:</strong> {
                              dispute.resolution === 'refund' 
                                ? '✅ Reembolso aprovado' 
                                : '✅ Pagamento liberado para o profissional'
                            }
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}


