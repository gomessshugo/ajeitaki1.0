'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft, DollarSign, TrendingUp, TrendingDown, CreditCard,
  Wallet, Users, Download, Filter, Search, Calendar, Eye, 
  CheckCircle, XCircle, Clock, AlertTriangle, BarChart3, PieChart,
  ArrowUpRight, ArrowDownRight, Banknote, Receipt, RefreshCw
} from 'lucide-react';

interface Transaction {
  id: string;
  type: 'credit' | 'debit' | 'commission' | 'withdrawal' | 'refund';
  amount: number;
  description: string;
  userId: string;
  userName: string;
  userType: 'client' | 'professional';
  status: 'completed' | 'pending' | 'failed' | 'cancelled';
  createdAt: Date;
  jobId?: string;
  fee?: number;
}

interface FinancialMetrics {
  totalRevenue: number;
  totalCommission: number;
  pendingPayments: number;
  averageTicket: number;
  monthlyGrowth: number;
  weeklyGrowth: number;
  transactions: Transaction[];
}

interface Withdrawal {
  id: string;
  professionalId: string;
  professionalName?: string;
  amount: number;
  method: 'pix' | 'bank_transfer';
  pixKey?: string;
  bankData?: {
    bank: string;
    agency: string;
    account: string;
    accountType: 'checking' | 'savings';
  };
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: any;
  updatedAt?: any;
}

interface Payment {
  id: string;
  serviceRequestId: string;
  clientId: string;
  professionalId: string;
  clientName?: string;
  professionalName?: string;
  amount: number;
  professionalAmount: number;
  platformFeeAmount: number;
  status: string;
  createdAt: any;
}

export default function AdminFinances() {
  const { user } = useAuth();
  const [financialData, setFinancialData] = useState<FinancialMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [pendingWithdrawals, setPendingWithdrawals] = useState<Withdrawal[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(false);
  const [processingWithdrawal, setProcessingWithdrawal] = useState<string | null>(null);
  const [heldPayments, setHeldPayments] = useState<Payment[]>([]);
  const [clientConfirmedPayments, setClientConfirmedPayments] = useState<Payment[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [releasingPayment, setReleasingPayment] = useState<string | null>(null);

  useEffect(() => {
    loadFinancialData();
    loadPendingWithdrawals();
    loadHeldPayments();
  }, [selectedPeriod]);

  const loadPendingWithdrawals = async () => {
    try {
      setLoadingWithdrawals(true);
      const { getPendingWithdrawals } = await import('@/services/payments');
      const withdrawals = await getPendingWithdrawals();
      
      // Buscar nomes dos profissionais
      const withdrawalsWithNames = await Promise.all(
        withdrawals.map(async (w) => {
          try {
            const { doc, getDoc } = await import('firebase/firestore');
            const { db } = await import('@/lib/firebase');
            const userDoc = await getDoc(doc(db, 'users', w.professionalId));
            const professionalName = userDoc.data()?.displayName || userDoc.data()?.name || 'Profissional';
            return { ...w, professionalName };
          } catch {
            return { ...w, professionalName: 'Profissional' };
          }
        })
      );
      
      setPendingWithdrawals(withdrawalsWithNames);
    } catch (error) {
      console.error('Erro ao carregar saques pendentes:', error);
    } finally {
      setLoadingWithdrawals(false);
    }
  };

  const loadHeldPayments = async () => {
    try {
      setLoadingPayments(true);
      const { getHeldPayments, getClientConfirmedPayments } = await import('@/services/payments');
      const [held, confirmed] = await Promise.all([
        getHeldPayments(),
        getClientConfirmedPayments()
      ]);
      
      // Buscar nomes dos clientes e profissionais
      const enrichPayments = async (payments: Payment[]) => {
        return Promise.all(
          payments.map(async (p) => {
            try {
              const { doc, getDoc } = await import('firebase/firestore');
              const { db } = await import('@/lib/firebase');
              const [clientDoc, professionalDoc] = await Promise.all([
                getDoc(doc(db, 'users', p.clientId)),
                getDoc(doc(db, 'users', p.professionalId))
              ]);
              return {
                ...p,
                clientName: clientDoc.data()?.displayName || clientDoc.data()?.name || 'Cliente',
                professionalName: professionalDoc.data()?.displayName || professionalDoc.data()?.name || 'Profissional'
              };
            } catch {
              return { ...p, clientName: 'Cliente', professionalName: 'Profissional' };
            }
          })
        );
      };
      
      setHeldPayments(await enrichPayments(held));
      setClientConfirmedPayments(await enrichPayments(confirmed));
    } catch (error) {
      console.error('Erro ao carregar pagamentos retidos:', error);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleProcessWithdrawal = async (withdrawalId: string) => {
    if (!confirm('Confirmar processamento deste saque?')) return;
    
    setProcessingWithdrawal(withdrawalId);
    try {
      const { processWithdrawal } = await import('@/services/payments');
      await processWithdrawal(withdrawalId);
      alert('✅ Saque processado com sucesso!');
      loadPendingWithdrawals();
      loadFinancialData();
    } catch (error: any) {
      console.error('Erro ao processar saque:', error);
      alert(error.message || 'Erro ao processar saque. Tente novamente.');
    } finally {
      setProcessingWithdrawal(null);
    }
  };

  const handleReleasePayment = async (paymentId: string) => {
    if (!user) {
      alert('Usuário não autenticado');
      return;
    }
    
    if (!confirm('Confirmar liberação deste pagamento para o profissional?')) return;
    
    setReleasingPayment(paymentId);
    try {
      const { releasePaymentToProfessional } = await import('@/services/payments');
      await releasePaymentToProfessional(paymentId, user.uid);
      alert('✅ Pagamento liberado com sucesso!');
      loadHeldPayments();
      loadFinancialData();
    } catch (error: any) {
      console.error('Erro ao liberar pagamento:', error);
      alert(error.message || 'Erro ao liberar pagamento. Tente novamente.');
    } finally {
      setReleasingPayment(null);
    }
  };

  const loadFinancialData = async () => {
    try {
      setLoading(true);
      // Simulando dados financeiros - em produção, viria do Firebase/API
      const mockData: FinancialMetrics = {
        totalRevenue: 285430.75,
        totalCommission: 42814.61,
        pendingPayments: 15800.00,
        averageTicket: 125.50,
        monthlyGrowth: 18.5,
        weeklyGrowth: 3.2,
        transactions: [
          {
            id: '1',
            type: 'commission',
            amount: 25.00,
            description: 'Comissão - Limpeza residencial',
            userId: 'prof1',
            userName: 'Maria Silva',
            userType: 'professional',
            status: 'completed',
            createdAt: new Date(),
            jobId: 'job123',
            fee: 5.00
          },
          {
            id: '2',
            type: 'credit',
            amount: 180.00,
            description: 'Pagamento - Serviço de pintura',
            userId: 'client1',
            userName: 'João Santos',
            userType: 'client',
            status: 'completed',
            createdAt: new Date(Date.now() - 86400000),
            jobId: 'job124'
          },
          {
            id: '3',
            type: 'withdrawal',
            amount: 350.00,
            description: 'Saque solicitado',
            userId: 'prof2',
            userName: 'Pedro Costa',
            userType: 'professional',
            status: 'pending',
            createdAt: new Date(Date.now() - 172800000),
            fee: 5.00
          },
          {
            id: '4',
            type: 'refund',
            amount: 75.00,
            description: 'Reembolso - Serviço cancelado',
            userId: 'client2',
            userName: 'Ana Oliveira',
            userType: 'client',
            status: 'completed',
            createdAt: new Date(Date.now() - 259200000),
            jobId: 'job125'
          }
        ]
      };
      
      setFinancialData(mockData);
    } catch (error) {
      console.error('Erro ao carregar dados financeiros:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'credit':
        return <ArrowDownRight className="h-4 w-4 text-green-400" />;
      case 'debit':
        return <ArrowUpRight className="h-4 w-4 text-red-400" />;
      case 'commission':
        return <Banknote className="h-4 w-4 text-blue-400" />;
      case 'withdrawal':
        return <Wallet className="h-4 w-4 text-purple-400" />;
      case 'refund':
        return <RefreshCw className="h-4 w-4 text-yellow-400" />;
      default:
        return <Receipt className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/20 text-green-400';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'failed':
        return 'bg-red-500/20 text-red-400';
      case 'cancelled':
        return 'bg-gray-500/20 text-gray-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const filteredTransactions = financialData?.transactions.filter(transaction => {
    const matchesSearch = transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.userName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || transaction.type === filterType;
    const matchesStatus = filterStatus === 'all' || transaction.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  }) || [];

  if (loading || !financialData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando dados financeiros...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/admin" className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Gestão Financeira</h1>
            <p className="text-gray-400">Controle completo das finanças da plataforma</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="1y">Último ano</option>
          </select>
          
          <button className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl">
            <Download className="h-4 w-4" />
            <span>Exportar</span>
          </button>
        </div>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/20 rounded-xl">
              <DollarSign className="h-6 w-6 text-green-400" />
            </div>
            <div className="flex items-center space-x-1 text-green-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+{financialData.monthlyGrowth}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(financialData.totalRevenue)}
          </h3>
          <p className="text-green-200 text-sm">Receita Total</p>
        </div>

        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <Banknote className="h-6 w-6 text-blue-400" />
            </div>
            <div className="flex items-center space-x-1 text-blue-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+15.2%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(financialData.totalCommission)}
          </h3>
          <p className="text-blue-200 text-sm">Comissões</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <Clock className="h-6 w-6 text-yellow-400" />
            </div>
            <div className="flex items-center space-x-1 text-yellow-400">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">Pendente</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(financialData.pendingPayments)}
          </h3>
          <p className="text-yellow-200 text-sm">Pagamentos Pendentes</p>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <BarChart3 className="h-6 w-6 text-purple-400" />
            </div>
            <div className="flex items-center space-x-1 text-purple-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+{financialData.weeklyGrowth}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(financialData.averageTicket)}
          </h3>
          <p className="text-purple-200 text-sm">Ticket Médio</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Distribution */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Distribuição de Receita</h3>
            <PieChart className="h-5 w-5 text-gray-400" />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-500/10 rounded-xl">
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                <span className="text-white">Serviços Concluídos</span>
              </div>
              <span className="text-green-400 font-semibold">78%</span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-blue-500/10 rounded-xl">
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                <span className="text-white">Comissões</span>
              </div>
              <span className="text-blue-400 font-semibold">15%</span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-purple-500/10 rounded-xl">
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-purple-500 rounded-full"></div>
                <span className="text-white">Taxas Adicionais</span>
              </div>
              <span className="text-purple-400 font-semibold">7%</span>
            </div>
          </div>
        </div>

        {/* Transaction Types */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Tipos de Transação</h3>
            <BarChart3 className="h-5 w-5 text-gray-400" />
          </div>
          
          <div className="space-y-4">
            {[
              { type: 'Pagamentos', count: 1250, color: 'green' },
              { type: 'Comissões', count: 980, color: 'blue' },
              { type: 'Saques', count: 340, color: 'purple' },
              { type: 'Reembolsos', count: 45, color: 'yellow' }
            ].map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-gray-400">{item.type}</span>
                <div className="flex items-center space-x-3">
                  <div className="w-32 bg-gray-700 rounded-full h-2">
                    <div 
                      className={`bg-${item.color}-500 h-2 rounded-full`}
                      style={{ width: `${(item.count / 1250) * 100}%` }}
                    />
                  </div>
                  <span className="text-white font-semibold w-12 text-right">{item.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Withdrawals Section */}
      {pendingWithdrawals.length > 0 && (
        <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 border border-yellow-500/30 rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Saques Pendentes</h3>
              <p className="text-yellow-200 text-sm">{pendingWithdrawals.length} saque(s) aguardando processamento</p>
            </div>
            <AlertTriangle className="h-6 w-6 text-yellow-400" />
          </div>

          <div className="space-y-4">
            {pendingWithdrawals.map((withdrawal) => (
              <div
                key={withdrawal.id}
                className="bg-gray-800/50 border border-gray-700 rounded-xl p-6"
              >
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-3">
                      <div className="p-3 bg-yellow-500/20 rounded-xl">
                        <Wallet className="h-6 w-6 text-yellow-400" />
                      </div>
                      <div>
                        <p className="text-white font-semibold text-lg">
                          {withdrawal.professionalName || 'Profissional'}
                        </p>
                        <p className="text-gray-400 text-sm">ID: {withdrawal.professionalId.substring(0, 8)}...</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Valor</p>
                        <p className="text-white font-bold text-xl">
                          {formatCurrency(withdrawal.amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Método</p>
                        <p className="text-white font-medium">
                          {withdrawal.method === 'pix' ? 'PIX' : 'Transferência Bancária'}
                        </p>
                      </div>
                      {withdrawal.method === 'pix' && withdrawal.pixKey && (
                        <div className="md:col-span-2">
                          <p className="text-gray-400 text-sm mb-1">Chave PIX</p>
                          <p className="text-white font-mono text-sm bg-gray-900/50 p-2 rounded">
                            {withdrawal.pixKey}
                          </p>
                        </div>
                      )}
                      {withdrawal.method === 'bank_transfer' && withdrawal.bankData && (
                        <div className="md:col-span-2 space-y-2">
                          <div>
                            <p className="text-gray-400 text-sm mb-1">Banco</p>
                            <p className="text-white">{withdrawal.bankData.bank}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-gray-400 text-sm mb-1">Agência</p>
                              <p className="text-white">{withdrawal.bankData.agency}</p>
                            </div>
                            <div>
                              <p className="text-gray-400 text-sm mb-1">Conta</p>
                              <p className="text-white">
                                {withdrawal.bankData.account} ({withdrawal.bankData.accountType === 'checking' ? 'Corrente' : 'Poupança'})
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {withdrawal.createdAt && (
                        <div>
                          <p className="text-gray-400 text-sm mb-1">Solicitado em</p>
                          <p className="text-white text-sm">
                            {withdrawal.createdAt.toDate ? withdrawal.createdAt.toDate().toLocaleDateString('pt-BR') : new Date(withdrawal.createdAt).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => handleProcessWithdrawal(withdrawal.id)}
                      disabled={processingWithdrawal === withdrawal.id}
                      className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {processingWithdrawal === withdrawal.id ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                          <span>Processando...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-5 w-5" />
                          <span>Processar Saque</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🔥 Pagamentos Confirmados pelo Cliente (Aguardando Aprovação do Admin) */}
      {clientConfirmedPayments.length > 0 && (
        <div className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">💰 Pagamentos Aguardando Aprovação</h3>
              <p className="text-blue-200 text-sm">{clientConfirmedPayments.length} pagamento(s) confirmado(s) pelo cliente, aguardando sua aprovação</p>
            </div>
            <CheckCircle className="h-6 w-6 text-blue-400" />
          </div>

          <div className="space-y-4">
            {clientConfirmedPayments.map((payment: any) => (
              <div
                key={payment.id}
                className="bg-gray-800/50 border border-gray-700 rounded-xl p-6"
              >
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-3">
                      <div className="p-3 bg-blue-500/20 rounded-xl">
                        <DollarSign className="h-6 w-6 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-white font-semibold text-lg">
                          {payment.clientName || 'Cliente'} → {payment.professionalName || 'Profissional'}
                        </p>
                        <p className="text-gray-400 text-sm">Serviço: {payment.serviceRequestId.substring(0, 8)}...</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Valor Total</p>
                        <p className="text-white font-bold text-xl">
                          {formatCurrency(payment.amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Profissional Receberá</p>
                        <p className="text-green-400 font-bold text-lg">
                          {formatCurrency(payment.professionalAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm mb-1">Taxa da Plataforma</p>
                        <p className="text-orange-400 font-bold text-lg">
                          {formatCurrency(payment.platformFeeAmount)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleReleasePayment(payment.id)}
                    disabled={releasingPayment === payment.id}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {releasingPayment === payment.id ? (
                      <>
                        <RefreshCw className="h-5 w-5 animate-spin" />
                        <span>Liberando...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5" />
                        <span>Liberar Pagamento</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🔥 Pagamentos Retidos (Aguardando Confirmação do Cliente) */}
      {heldPayments.length > 0 && (
        <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 border border-yellow-500/30 rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">⏳ Pagamentos Retidos</h3>
              <p className="text-yellow-200 text-sm">{heldPayments.length} pagamento(s) aguardando confirmação do cliente</p>
            </div>
            <Clock className="h-6 w-6 text-yellow-400" />
          </div>

          <div className="space-y-4">
            {heldPayments.map((payment: any) => (
              <div
                key={payment.id}
                className="bg-gray-800/50 border border-gray-700 rounded-xl p-6"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-yellow-500/20 rounded-xl">
                    <Clock className="h-6 w-6 text-yellow-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold text-lg">
                      {payment.clientName || 'Cliente'} → {payment.professionalName || 'Profissional'}
                    </p>
                    <p className="text-gray-400 text-sm">Serviço: {payment.serviceRequestId.substring(0, 8)}...</p>
                    <p className="text-yellow-200 text-sm mt-2">
                      Valor: {formatCurrency(payment.amount)} | Aguardando cliente confirmar que serviço foi concluído
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar transações..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/50"
            />
          </div>
          
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todos os tipos</option>
            <option value="credit">Pagamentos</option>
            <option value="commission">Comissões</option>
            <option value="withdrawal">Saques</option>
            <option value="refund">Reembolsos</option>
          </select>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todos os status</option>
            <option value="completed">Concluído</option>
            <option value="pending">Pendente</option>
            <option value="failed">Falhou</option>
            <option value="cancelled">Cancelado</option>
          </select>
          
          <button className="flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl">
            <Calendar className="h-4 w-4" />
            <span>Por Data</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-gray-700">
          <h3 className="text-lg font-semibold text-white">Transações Recentes</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Transação</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Usuário</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Valor</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Status</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Data</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-gray-700/50 hover:bg-gray-700/30">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-gray-700 rounded-lg">
                        {getTransactionIcon(transaction.type)}
                      </div>
                      <div>
                        <p className="text-white font-medium">{transaction.description}</p>
                        <p className="text-gray-400 text-sm">ID: {transaction.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className="text-white">{transaction.userName}</p>
                      <span className={`px-2 py-1 rounded text-xs ${
                        transaction.userType === 'professional' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'
                      }`}>
                        {transaction.userType === 'professional' ? 'Profissional' : 'Cliente'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className={`font-semibold ${
                        transaction.type === 'credit' || transaction.type === 'commission' 
                          ? 'text-green-400' 
                          : 'text-red-400'
                      }`}>
                        {transaction.type === 'credit' || transaction.type === 'commission' ? '+' : '-'}
                        {formatCurrency(transaction.amount)}
                      </p>
                      {transaction.fee && (
                        <p className="text-gray-400 text-sm">Taxa: {formatCurrency(transaction.fee)}</p>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(transaction.status)}`}>
                      {transaction.status === 'completed' ? 'Concluído' :
                       transaction.status === 'pending' ? 'Pendente' :
                       transaction.status === 'failed' ? 'Falhou' : 'Cancelado'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">
                    {transaction.createdAt.toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-4 px-6">
                    <button className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
