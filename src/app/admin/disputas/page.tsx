'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle, ArrowLeft, Clock, CheckCircle, XCircle,
  Shield, User, FileText, DollarSign
} from 'lucide-react';
import { listenToOpenDisputes, getAllDisputes, Dispute } from '@/services/disputes';

export default function AdminDisputesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'responded' | 'resolved'>('all');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/admin/login');
      return;
    }

    // Verificar se é admin
    const checkAdmin = async () => {
      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const { db } = await import('@/lib/firebase');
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

    console.log('🔥 Iniciando listener de disputas para admin');

    const unsubscribe = showAll 
      ? listenToAllDisputes((disputesData) => {
          console.log('📥 Disputas recebidas:', disputesData.length);
          setDisputes(disputesData);
          setLoading(false);
        })
      : listenToOpenDisputes((disputesData) => {
          console.log('📥 Disputas abertas recebidas:', disputesData.length);
          setDisputes(disputesData);
          setLoading(false);
        });

    return () => {
      console.log('🛑 Removendo listener de disputas');
      unsubscribe();
    };
  }, [user, router, showAll]);

  // Listener para todas as disputas
  const listenToAllDisputes = (callback: (disputes: Dispute[]) => void) => {
    const { collection, query, onSnapshot } = require('firebase/firestore');
    const { db } = require('@/lib/firebase');
    
    const disputesQuery = query(collection(db, 'disputes'));
    
    return onSnapshot(
      disputesQuery,
      (snapshot: any) => {
        const disputes = snapshot.docs.map((doc: any) => ({
          id: doc.id,
          ...doc.data()
        })) as Dispute[];

        const sorted = disputes.sort((a, b) => {
          const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
          const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
          return bTime - aTime;
        });

        callback(sorted);
      },
      (error: any) => {
        console.error('❌ Erro ao ouvir disputas:', error);
        callback([]);
      }
    );
  };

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

  const filteredDisputes = disputes.filter(dispute => {
    if (filter === 'all') return true;
    return dispute.status === filter;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 pb-24">
      {/* Header */}
      <header className="bg-gray-900/95 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="px-4 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="h-5 w-5" />
                <span>Voltar</span>
              </Link>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-red-500 to-orange-600 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">Disputas</h1>
                  <p className="text-gray-400 text-sm">Gerenciar disputas</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowAll(!showAll)}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors text-sm"
            >
              {showAll ? 'Mostrar Apenas Abertas' : 'Mostrar Todas'}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        {/* Filtros */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'all'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Todas ({disputes.length})
          </button>
          <button
            onClick={() => setFilter('open')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'open'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Abertas ({disputes.filter(d => d.status === 'open').length})
          </button>
          <button
            onClick={() => setFilter('responded')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'responded'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Respondidas ({disputes.filter(d => d.status === 'responded').length})
          </button>
          <button
            onClick={() => setFilter('resolved')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${
              filter === 'resolved'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Resolvidas ({disputes.filter(d => d.status === 'resolved').length})
          </button>
        </div>

        {/* Lista de Disputas */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-4 text-gray-400">Carregando disputas...</p>
          </div>
        ) : filteredDisputes.length === 0 ? (
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-12 text-center">
            <AlertTriangle className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">
              Nenhuma disputa encontrada
            </h3>
            <p className="text-gray-400">
              {filter === 'all' 
                ? 'Não há disputas no sistema.'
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
                  href={`/admin/disputas/${dispute.id}`}
                  className="block bg-gray-800/50 border border-gray-700 hover:border-orange-500/50 rounded-xl p-6 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-orange-600/20 rounded-xl flex-shrink-0">
                      <AlertTriangle className="h-5 w-5 text-orange-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                        <h3 className="font-bold text-lg text-white">
                          Disputa #{dispute.id.substring(0, 8)}
                        </h3>
                        {getStatusBadge(dispute.status)}
                      </div>
                      <p className="text-gray-300 mb-2 line-clamp-2">
                        <strong>Motivo:</strong> {dispute.reason}
                      </p>
                      <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                        {dispute.description}
                      </p>
                      <div className="flex items-center justify-between text-sm text-gray-400 flex-wrap gap-2">
                        <div className="flex items-center gap-4">
                          <span>
                            Cliente: <strong className="text-white">{dispute.clientName}</strong>
                          </span>
                          <span>
                            Profissional: <strong className="text-white">{dispute.professionalName}</strong>
                          </span>
                        </div>
                        <span>
                          {createdAt.toLocaleDateString('pt-BR', { 
                            day: '2-digit', 
                            month: '2-digit', 
                            year: 'numeric' 
                          })}
                        </span>
                      </div>
                      {dispute.professionalResponse && (
                        <div className="mt-3 p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                          <p className="text-sm text-gray-300">
                            <strong>Profissional respondeu:</strong> {dispute.professionalResponse.substring(0, 100)}...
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
    </div>
  );
}


