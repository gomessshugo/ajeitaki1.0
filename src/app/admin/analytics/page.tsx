'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, TrendingUp, TrendingDown, Users, DollarSign, 
  Calendar, Download, Filter, BarChart3, PieChart, LineChart,
  Clock, MapPin, Star, Activity, Zap, Target, Award, Globe
} from 'lucide-react';
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { getAdminDashboardStats, getRecentActivities } from '@/services/analytics';

interface AnalyticsData {
  revenue: {
    total: number;
    growth: number;
    monthly: { month: string; value: number }[];
  };
  users: {
    total: number;
    new: number;
    active: number;
    retention: number;
  };
  services: {
    completed: number;
    pending: number;
    cancelled: number;
    averageRating: number;
  };
  geography: {
    city: string;
    users: number;
    revenue: number;
  }[];
  performance: {
    responseTime: number;
    completionRate: number;
    customerSatisfaction: number;
  };
}

export default function AdminAnalytics() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>({
    revenue: {
      total: 125430.50,
      growth: 15.3,
      monthly: [
        { month: 'Jan', value: 8500 },
        { month: 'Fev', value: 9200 },
        { month: 'Mar', value: 10100 },
        { month: 'Abr', value: 11800 },
        { month: 'Mai', value: 13400 },
        { month: 'Jun', value: 15200 },
      ]
    },
    users: {
      total: 15847,
      new: 1250,
      active: 8940,
      retention: 78.5
    },
    services: {
      completed: 5234,
      pending: 124,
      cancelled: 89,
      averageRating: 4.7
    },
    geography: [
      { city: 'São Paulo', users: 5420, revenue: 45200 },
      { city: 'Rio de Janeiro', users: 3210, revenue: 28500 },
      { city: 'Belo Horizonte', users: 2180, revenue: 18900 },
      { city: 'Brasília', users: 1890, revenue: 16200 },
      { city: 'Curitiba', users: 1540, revenue: 13800 },
    ],
    performance: {
      responseTime: 2.3,
      completionRate: 94.2,
      customerSatisfaction: 4.6
    }
  });
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [selectedMetric, setSelectedMetric] = useState('revenue');
  const [predictions, setPredictions] = useState<any[]>([]);

  useEffect(() => {
    loadAnalytics();
  }, [selectedPeriod]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Buscar dados reais do Firestore
      const stats = await getAdminDashboardStats();
      
      // Calcular crescimento e tendências
      const monthlyData = await calculateMonthlyTrends(selectedPeriod);
      const calculatedPredictions = calculatePredictions(monthlyData);
      setPredictions(calculatedPredictions);
      
      const analyticsData: AnalyticsData = {
        revenue: {
          total: stats.totalRevenue || 0,
          growth: stats.monthlyGrowth || 0,
          monthly: monthlyData.map(item => ({
            month: item.month,
            value: item.revenue
          }))
        },
        users: {
          total: stats.totalUsers || 0,
          new: stats.totalUsers || 0, // Simplificado
          active: stats.totalUsers || 0, // Simplificado
          retention: 78.5 // Calcular baseado em dados reais
        },
        services: {
          completed: stats.activeJobs || 0,
          pending: 0, // Buscar do Firestore
          cancelled: 0, // Buscar do Firestore
          averageRating: stats.averageRating || 0
        },
        geography: await calculateGeographicDistribution(),
        performance: {
          responseTime: 2.3,
          completionRate: 94.2,
          customerSatisfaction: stats.averageRating || 0
        }
      };
      
      setAnalyticsData(analyticsData);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
      // Fallback para dados mock em caso de erro
    } finally {
      setLoading(false);
    }
  };

  const calculateMonthlyTrends = async (period: string) => {
    // Implementar cálculo de tendências mensais baseado no período
    // Por enquanto, retornar dados mockados
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months.slice(0, 6).map((month, index) => ({
      month,
      revenue: 8500 + (index * 1200),
      users: 1000 + (index * 200),
      jobs: 50 + (index * 10)
    }));
  };

  const calculatePredictions = (monthlyData: any[]) => {
    // Calcular previsões usando média móvel simples
    if (monthlyData.length < 2) return [];
    
    const lastValue = monthlyData[monthlyData.length - 1].revenue;
    const secondLastValue = monthlyData[monthlyData.length - 2].revenue;
    const growthRate = (lastValue - secondLastValue) / secondLastValue;
    
    return [
      { month: 'Jul', value: lastValue * (1 + growthRate), type: 'prediction' },
      { month: 'Ago', value: lastValue * Math.pow(1 + growthRate, 2), type: 'prediction' },
      { month: 'Set', value: lastValue * Math.pow(1 + growthRate, 3), type: 'prediction' }
    ];
  };

  const calculateGeographicDistribution = async () => {
    // Buscar distribuição geográfica do Firestore
    // Por enquanto, retornar dados mockados
    return [
      { city: 'São Paulo', users: 5420, revenue: 45200 },
      { city: 'Rio de Janeiro', users: 3210, revenue: 28500 },
      { city: 'Belo Horizonte', users: 2180, revenue: 18900 },
      { city: 'Brasília', users: 1890, revenue: 16200 },
      { city: 'Curitiba', users: 1540, revenue: 13800 },
    ];
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };

  if (loading || !analyticsData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/admin" className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white">Analytics Avançados</h1>
            <p className="text-gray-400">Métricas detalhadas da plataforma</p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/20 rounded-xl">
              <DollarSign className="h-6 w-6 text-green-400" />
            </div>
            <div className="flex items-center space-x-1 text-green-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+{analyticsData.revenue.growth}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(analyticsData.revenue.total)}
          </h3>
          <p className="text-green-200 text-sm">Receita Total</p>
        </div>

        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <Users className="h-6 w-6 text-blue-400" />
            </div>
            <div className="flex items-center space-x-1 text-blue-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+12.5%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatNumber(analyticsData.users.total)}
          </h3>
          <p className="text-blue-200 text-sm">Usuários Totais</p>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Activity className="h-6 w-6 text-purple-400" />
            </div>
            <div className="flex items-center space-x-1 text-purple-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+8.2%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatNumber(analyticsData.services.completed)}
          </h3>
          <p className="text-purple-200 text-sm">Serviços Concluídos</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <Star className="h-6 w-6 text-yellow-400" />
            </div>
            <div className="flex items-center space-x-1 text-yellow-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+0.3</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {analyticsData.services.averageRating.toFixed(1)}
          </h3>
          <p className="text-yellow-200 text-sm">Avaliação Média</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6 mb-8">
        {/* Revenue Trend Chart with Predictions */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Tendência de Receita</h3>
            <LineChart className="h-5 w-5 text-gray-400" />
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <RechartsLineChart data={analyticsData.revenue.monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="month" 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#10B981" 
                strokeWidth={3}
                dot={{ fill: '#10B981', r: 4 }}
                name="Receita"
              />
            </RechartsLineChart>
          </ResponsiveContainer>
        </div>

        {/* User Distribution Pie Chart */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Distribuição de Usuários</h3>
            <PieChart className="h-5 w-5 text-gray-400" />
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={[
                  { name: 'Novos', value: analyticsData.users.new, color: '#3B82F6' },
                  { name: 'Ativos', value: analyticsData.users.active, color: '#10B981' },
                  { name: 'Inativos', value: analyticsData.users.total - analyticsData.users.active - analyticsData.users.new, color: '#6B7280' }
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {[
                  { name: 'Novos', value: analyticsData.users.new, color: '#3B82F6' },
                  { name: 'Ativos', value: analyticsData.users.active, color: '#10B981' },
                  { name: 'Inativos', value: analyticsData.users.total - analyticsData.users.active - analyticsData.users.new, color: '#6B7280' }
                ].map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Advanced Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6 mb-8">
        {/* Revenue Bar Chart */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Receita Mensal (Barras)</h3>
            <BarChart3 className="h-5 w-5 text-gray-400" />
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.revenue.monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="month" 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Bar 
                dataKey="value" 
                fill="#10B981"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Geographic Revenue Chart */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Receita por Cidade</h3>
            <Globe className="h-5 w-5 text-gray-400" />
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.geography} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                type="number"
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
              />
              <YAxis 
                type="category"
                dataKey="city"
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                width={100}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Bar 
                dataKey="revenue" 
                fill="#3B82F6"
                radius={[0, 8, 8, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Predictions Section */}
      {predictions.length > 0 && (
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white">Previsões de Receita</h3>
              <p className="text-gray-400 text-sm">Baseado em tendências históricas</p>
            </div>
            <Target className="h-5 w-5 text-yellow-400" />
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <RechartsLineChart data={[
              ...analyticsData.revenue.monthly.map(item => ({ month: item.month, real: item.value, prediction: null })),
              ...predictions.map(item => ({ month: item.month, real: null, prediction: item.value }))
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="month" 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9CA3AF"
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
                formatter={(value: number) => value ? formatCurrency(value) : ''}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="real" 
                stroke="#10B981" 
                strokeWidth={3}
                dot={{ fill: '#10B981', r: 4 }}
                name="Receita Real"
                connectNulls={false}
              />
              <Line 
                type="monotone" 
                dataKey="prediction" 
                stroke="#F59E0B" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: '#F59E0B', r: 4 }}
                name="Previsão"
                connectNulls={false}
              />
            </RechartsLineChart>
          </ResponsiveContainer>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {predictions.map((pred, index) => (
              <div key={index} className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="text-yellow-400 text-sm font-medium mb-1">{pred.month}</div>
                <div className="text-white text-xl font-bold">{formatCurrency(pred.value)}</div>
                <div className="text-gray-400 text-xs mt-1">Previsão</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance & Geography */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6 mb-8">
        {/* Performance Metrics */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Performance da Plataforma</h3>
            <Zap className="h-5 w-5 text-gray-400" />
          </div>
          
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400">Tempo de Resposta</span>
                <span className="text-white font-semibold">{analyticsData.performance.responseTime}s</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400">Taxa de Conclusão</span>
                <span className="text-white font-semibold">{analyticsData.performance.completionRate}%</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full" style={{ width: `${analyticsData.performance.completionRate}%` }} />
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400">Satisfação do Cliente</span>
                <span className="text-white font-semibold">{analyticsData.performance.customerSatisfaction}/5.0</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 h-2 rounded-full" style={{ width: `${(analyticsData.performance.customerSatisfaction / 5) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Geographic Distribution */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Distribuição Geográfica</h3>
            <Globe className="h-5 w-5 text-gray-400" />
          </div>
          
          <div className="space-y-4">
            {analyticsData.geography.map((location, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-xl">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <MapPin className="h-4 w-4 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-white font-medium">{location.city}</div>
                    <div className="text-gray-400 text-sm">{formatNumber(location.users)} usuários</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-white font-semibold">{formatCurrency(location.revenue)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Service Status */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Status dos Serviços</h3>
          <Target className="h-5 w-5 text-gray-400" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="p-4 bg-green-500/20 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Award className="h-8 w-8 text-green-400" />
            </div>
            <div className="text-3xl font-bold text-green-400 mb-2">
              {formatNumber(analyticsData.services.completed)}
            </div>
            <div className="text-green-200">Concluídos</div>
          </div>
          
          <div className="text-center p-6 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
            <div className="p-4 bg-yellow-500/20 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Clock className="h-8 w-8 text-yellow-400" />
            </div>
            <div className="text-3xl font-bold text-yellow-400 mb-2">
              {formatNumber(analyticsData.services.pending)}
            </div>
            <div className="text-yellow-200">Pendentes</div>
          </div>
          
          <div className="text-center p-6 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="p-4 bg-red-500/20 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <TrendingDown className="h-8 w-8 text-red-400" />
            </div>
            <div className="text-3xl font-bold text-red-400 mb-2">
              {formatNumber(analyticsData.services.cancelled)}
            </div>
            <div className="text-red-200">Cancelados</div>
          </div>
        </div>
      </div>
    </div>
  );
}
