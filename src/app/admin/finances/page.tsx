'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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

export default function AdminFinances() {
  const [financialData, setFinancialData] = useState<FinancialMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadFinancialData();
  }, [selectedPeriod]);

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
