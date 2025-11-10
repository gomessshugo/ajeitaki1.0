'use client';

import { useState, useEffect } from 'react';
// import { useTheme } from '@/context/ThemeContext';
import {
  Users, Briefcase, DollarSign, TrendingUp, Eye, Star,
  Shield, AlertTriangle, CheckCircle, Activity, Target,
  UserCheck, Clock, Award, RefreshCw, BarChart3,
  Zap, Globe, MessageSquare, Bell, Settings, Home
} from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  totalUsers: number;
  totalProfessionals: number;
  activeJobs: number;
  totalRevenue: number;
  pendingApprovals: number;
  supportTickets: number;
  averageRating: number;
  monthlyGrowth: number;
}

interface RecentActivity {
  id: string;
  type: 'user_registered' | 'job_completed' | 'professional_verified' | 'payment_processed';
  title: string;
  description: string;
  timestamp: Date;
  amount?: number;
}

export default function AdminDashboard() {
  const theme = 'dark';
  const toggleTheme = () => {};
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    
    // Simulando dados do dashboard - em produção, viria do Firebase
    const mockStats: DashboardStats = {
      totalUsers: 15847,
      totalProfessionals: 3245,
      activeJobs: 124,
      totalRevenue: 285430.75,
      pendingApprovals: 23,
      supportTickets: 8,
      averageRating: 4.7,
      monthlyGrowth: 18.5
    };

    const mockActivities: RecentActivity[] = [
      {
        id: '1',
        type: 'user_registered',
        title: 'Novo usuário cadastrado',
        description: 'Maria Silva se cadastrou como cliente',
        timestamp: new Date(Date.now() - 300000), // 5 min ago
      },
      {
        id: '2',
        type: 'job_completed',
        title: 'Serviço concluído',
        description: 'Limpeza residencial finalizada',
        timestamp: new Date(Date.now() - 900000), // 15 min ago
        amount: 150.00
      },
      {
        id: '3',
        type: 'professional_verified',
        title: 'Profissional verificado',
        description: 'João Santos foi aprovado como eletricista',
        timestamp: new Date(Date.now() - 1800000), // 30 min ago
      },
      {
        id: '4',
        type: 'payment_processed',
        title: 'Pagamento processado',
        description: 'Comissão de R$ 25,00 processada',
        timestamp: new Date(Date.now() - 3600000), // 1 hour ago
        amount: 25.00
      }
    ];

    setStats(mockStats);
    setRecentActivities(mockActivities);
    setLoading(false);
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

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_registered':
        return <UserCheck className="h-5 w-5 text-green-400" />;
      case 'job_completed':
        return <CheckCircle className="h-5 w-5 text-blue-400" />;
      case 'professional_verified':
        return <Award className="h-5 w-5 text-purple-400" />;
      case 'payment_processed':
        return <DollarSign className="h-5 w-5 text-yellow-400" />;
      default:
        return <Activity className="h-5 w-5 text-gray-400" />;
    }
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Agora';
    if (diffInMinutes < 60) return `${diffInMinutes}min atrás`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h atrás`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d atrás`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando dashboard administrativo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8 layout-admin">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white mb-2">Dashboard Administrativo</h1>
            <p className="text-gray-400">Visão geral da plataforma AjeitaKi</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
            <button
              onClick={toggleTheme}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition-colors"
            >
              {theme === 'dark' ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
              <span>{theme === 'dark' ? 'Claro' : 'Escuro'}</span>
            </button>
            <button
              onClick={loadDashboardData}
              className="flex items-center space-x-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Atualizar</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <Users className="h-6 w-6 text-blue-400" />
            </div>
            <div className="flex items-center space-x-1 text-blue-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+12%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatNumber(stats?.totalUsers || 0)}
          </h3>
          <p className="text-blue-200 text-sm">Usuários Totais</p>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Award className="h-6 w-6 text-purple-400" />
            </div>
            <div className="flex items-center space-x-1 text-purple-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+8%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatNumber(stats?.totalProfessionals || 0)}
          </h3>
          <p className="text-purple-200 text-sm">Profissionais</p>
        </div>

        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/20 rounded-xl">
              <DollarSign className="h-6 w-6 text-green-400" />
            </div>
            <div className="flex items-center space-x-1 text-green-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+{stats?.monthlyGrowth}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {formatCurrency(stats?.totalRevenue || 0)}
          </h3>
          <p className="text-green-200 text-sm">Receita Total</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <Star className="h-6 w-6 text-yellow-400" />
            </div>
            <div className="flex items-center space-x-1 text-yellow-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">+0.2</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">
            {stats?.averageRating.toFixed(1)}
          </h3>
          <p className="text-yellow-200 text-sm">Avaliação Média</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-8">
        <div className="bg-gradient-to-br from-red-600/20 to-red-700/20 border border-red-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Tickets de Suporte</h3>
              <p className="text-red-200 text-sm">Requer atenção imediata</p>
            </div>
            <div className="p-3 bg-red-500/20 rounded-xl">
              <MessageSquare className="h-6 w-6 text-red-400" />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-3xl font-bold text-white">{stats?.supportTickets}</span>
            <Link
              href="/admin/support"
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
            >
              Gerenciar
            </Link>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-600/20 to-orange-700/20 border border-orange-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Aprovações Pendentes</h3>
              <p className="text-orange-200 text-sm">Profissionais aguardando</p>
            </div>
            <div className="p-3 bg-orange-500/20 rounded-xl">
              <Clock className="h-6 w-6 text-orange-400" />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-3xl font-bold text-white">{stats?.pendingApprovals}</span>
            <Link
              href="/admin/professionals"
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm transition-colors"
            >
              Revisar
            </Link>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-600/20 to-emerald-700/20 border border-emerald-500/30 rounded-xl p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Trabalhos Ativos</h3>
              <p className="text-emerald-200 text-sm">Em andamento</p>
            </div>
            <div className="p-3 bg-emerald-500/20 rounded-xl">
              <Activity className="h-6 w-6 text-emerald-400" />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-3xl font-bold text-white">{stats?.activeJobs}</span>
            <Link
              href="/admin/jobs"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm transition-colors"
            >
              Monitorar
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Access Menu */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4 mb-8">
        <Link
          href="/admin/analytics"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-green-500/50 hover:bg-green-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <BarChart3 className="h-8 w-8 text-green-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Analytics</span>
          </div>
        </Link>

        <Link
          href="/admin/finances"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-emerald-500/50 hover:bg-emerald-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <DollarSign className="h-8 w-8 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Financeiro</span>
          </div>
        </Link>

        <Link
          href="/admin/users"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-purple-500/50 hover:bg-purple-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <Users className="h-8 w-8 text-purple-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Usuários</span>
          </div>
        </Link>

        <Link
          href="/admin/chats"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-blue-500/50 hover:bg-blue-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <MessageSquare className="h-8 w-8 text-blue-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Chats</span>
          </div>
        </Link>

        <Link
          href="/admin/notifications"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-pink-500/50 hover:bg-pink-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <Bell className="h-8 w-8 text-pink-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Notificações</span>
          </div>
        </Link>

        <Link
          href="/admin/settings"
          className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 lg:p-4 hover:border-gray-500/50 hover:bg-gray-500/10 transition-all group"
        >
          <div className="flex flex-col items-center space-y-2">
            <Settings className="h-8 w-8 text-gray-400 group-hover:scale-110 transition-transform" />
            <span className="text-white text-sm font-medium">Configurações</span>
          </div>
        </Link>
      </div>

      {/* Recent Activities */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Atividades Recentes</h3>
          <Link
            href="/admin/analytics"
            className="text-orange-400 hover:text-orange-300 text-sm font-medium"
          >
            Ver todos →
          </Link>
        </div>
        
        <div className="space-y-4">
          {recentActivities.map((activity) => (
            <div key={activity.id} className="flex items-center space-x-4 p-4 bg-gray-700/30 rounded-xl">
              <div className="p-2 bg-gray-600 rounded-lg">
                {getActivityIcon(activity.type)}
              </div>
              
              <div className="flex-1">
                <h4 className="text-white font-medium">{activity.title}</h4>
                <p className="text-gray-400 text-sm">{activity.description}</p>
                {activity.amount && (
                  <p className="text-green-400 text-sm font-medium">
                    {formatCurrency(activity.amount)}
                  </p>
                )}
              </div>
              
              <div className="text-gray-400 text-sm">
                {getTimeAgo(activity.timestamp)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}