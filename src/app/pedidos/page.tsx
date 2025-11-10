'use client';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import { 
  Plus, Clock, CheckCircle, XCircle, Zap, Settings, LogOut,
  FileText, Calendar, DollarSign, User, Eye, Sun, Moon
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';

interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: any;
  budget: {
    min: number;
    max: number;
    negotiable?: boolean;
  } | number; // Aceita tanto objeto quanto número para compatibilidade
  clientId?: string;
  client?: {
    id: string;
    name: string;
  };
}

export default function Pedidos() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    // Query sem orderBy para evitar erro de índice composto
    // Vamos ordenar em memória depois
    const q = query(
      collection(db, 'service_requests'),
      where('clientId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q, 
      (querySnapshot) => {
        try {
          const requests = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              ...data,
              // Garantir que createdAt seja um objeto Date ou Timestamp
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt || new Date())
            };
          }) as ServiceRequest[];
          
          // Ordenar em memória por data de criação (mais recente primeiro)
          requests.sort((a, b) => {
            const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
            const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
            return dateB - dateA; // Descendente
          });
          
          setServiceRequests(requests);
          setLoading(false);
        } catch (error) {
          console.error('❌ Erro ao processar pedidos:', error);
          setLoading(false);
        }
      },
      (error) => {
        console.error('❌ Erro ao buscar pedidos:', error);
        console.error('❌ Código do erro:', error.code);
        console.error('❌ Mensagem do erro:', error.message);
        
        // Se for erro de índice, tentar sem orderBy
        if (error.code === 'failed-precondition') {
          console.log('⚠️ Índice composto necessário. Criando query sem orderBy...');
          // A query já está sem orderBy, então apenas mostrar erro
        }
        
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const getStatusBadge = (status: string) => {
    const styles = {
      open: 'bg-yellow-500/20 text-yellow-600 border border-yellow-500/30',
      aguardando_propostas: 'bg-yellow-500/20 text-yellow-600 border border-yellow-500/30',
      proposals_received: 'bg-blue-500/20 text-blue-600 border border-blue-500/30',
      em_negociacao: 'bg-blue-500/20 text-blue-600 border border-blue-500/30',
      accepted: 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] border border-[var(--primary-orange)]/30',
      aceito: 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] border border-[var(--primary-orange)]/30',
      completed: 'bg-green-500/20 text-green-600 border border-green-500/30',
      concluido: 'bg-green-500/20 text-green-600 border border-green-500/30',
      cancelled: 'bg-red-500/20 text-red-600 border border-red-500/30',
      cancelado: 'bg-red-500/20 text-red-600 border border-red-500/30'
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
      <span className={`inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-lg ${styles[status as keyof typeof styles] || 'bg-gray-500/20 text-gray-600'}`}>
        <div className="w-1.5 h-1.5 bg-current rounded-full mr-2"></div>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'aguardando_propostas':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'aceito':
      case 'concluido':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'cancelado':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className={`border-b sticky top-0 z-40 shadow-lg ${
        theme === 'dark' 
          ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' 
          : 'border-[var(--primary-orange)]/30 bg-white/98'
      } backdrop-blur-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/settings" className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
              }`}>
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className={`rounded-2xl p-6 sm:p-8 relative overflow-hidden border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-[var(--primary-orange)]/20'
          }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className={`text-2xl sm:text-4xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  Meus Pedidos
                </h1>
                <p className={`text-sm sm:text-base ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Acompanhe todos os seus pedidos de serviço
                </p>
              </div>
              
              <Link
                href="/request-service"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
              >
                <Plus className="h-5 w-5" />
                Novo Pedido
              </Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total', value: serviceRequests.length, icon: FileText, color: 'orange' },
            { label: 'Aguardando', value: serviceRequests.filter(r => r.status === 'aguardando_propostas').length, icon: Clock, color: 'yellow' },
            { label: 'Em Andamento', value: serviceRequests.filter(r => r.status === 'aceito').length, icon: CheckCircle, color: 'blue' },
            { label: 'Concluídos', value: serviceRequests.filter(r => r.status === 'concluido').length, icon: CheckCircle, color: 'green' }
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className={`rounded-xl p-4 border ${
                  theme === 'dark'
                    ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
                    : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 rounded-lg ${
                    stat.color === 'orange' ? 'bg-[var(--primary-orange)]/20' :
                    stat.color === 'yellow' ? 'bg-yellow-500/20' :
                    stat.color === 'blue' ? 'bg-blue-500/20' : 'bg-green-500/20'
                  }`}>
                    <Icon className={`h-4 w-4 ${
                      stat.color === 'orange' ? 'text-[var(--primary-orange)]' :
                      stat.color === 'yellow' ? 'text-yellow-500' :
                      stat.color === 'blue' ? 'text-blue-500' : 'text-green-500'
                    }`} />
                  </div>
                  <span className={`text-2xl font-black ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                    {stat.value}
                  </span>
                </div>
                <p className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Service Requests List */}
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto"></div>
              <p className={`mt-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Carregando pedidos...</p>
            </div>
          ) : serviceRequests.length === 0 ? (
            <div className={`text-center py-12 rounded-xl border ${
              theme === 'dark'
                ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
                : 'bg-white border-gray-200'
            }`}>
              <FileText className={`h-16 w-16 mx-auto mb-4 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <h3 className={`text-lg font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                Nenhum pedido ainda
              </h3>
              <p className={`mb-6 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Comece solicitando um serviço
              </p>
              <Link
                href="/request-service"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
              >
                <Plus className="h-5 w-5" />
                Solicitar Serviço
              </Link>
            </div>
          ) : (
            serviceRequests.map((request) => (
              <div
                key={request.id}
                className={`rounded-xl p-6 border transition-all hover:shadow-lg ${
                  theme === 'dark'
                    ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                    : 'bg-white border-gray-200 hover:border-[var(--primary-orange)]/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`p-2 rounded-lg ${
                        theme === 'dark' ? 'bg-[var(--primary-orange)]/20' : 'bg-[var(--primary-orange)]/10'
                      }`}>
                        {getStatusIcon(request.status)}
                      </div>
                      <div className="flex-1">
                        <h3 className={`text-lg font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                          {request.title}
                        </h3>
                        <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                          {request.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-4">
                      <div className="flex items-center gap-2">
                        <DollarSign className={`h-4 w-4 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                        <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                          {typeof request.budget === 'object' 
                            ? `R$ ${request.budget.min.toFixed(2)} - R$ ${request.budget.max.toFixed(2)}`
                            : `R$ ${typeof request.budget === 'number' ? request.budget.toFixed(2) : '0.00'}`
                          }
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className={`h-4 w-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                        <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                          {request.createdAt instanceof Date 
                            ? request.createdAt.toLocaleDateString('pt-BR')
                            : request.createdAt?.toDate?.()?.toLocaleDateString?.('pt-BR') 
                            || (request.createdAt ? new Date(request.createdAt).toLocaleDateString('pt-BR') : 'Data indisponível')
                          }
                        </span>
                      </div>

                      {getStatusBadge(request.status)}
                    </div>
                  </div>

                  <Link
                    href={`/pedidos/${request.id}`}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                      theme === 'dark'
                        ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                        : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
                    }`}
                  >
                    <Eye className="h-4 w-4" />
                    <span className="font-semibold">Ver Detalhes</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
