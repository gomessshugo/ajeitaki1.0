'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { 
  BarChart3, Users, DollarSign, Clock, TrendingUp, 
  Bell, MessageSquare, Star, MapPin, Calendar,
  Briefcase, CheckCircle, AlertCircle, Home, LogOut
} from 'lucide-react';

interface DashboardStats {
  totalServices: number;
  activeServices: number;
  completedServices: number;
  totalEarnings: number;
  averageRating: number;
  pendingProposals: number;
  unreadNotifications: number;
}

export default function ClienteDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalServices: 0,
    activeServices: 0,
    completedServices: 0,
    totalEarnings: 0,
    averageRating: 0,
    pendingProposals: 0,
    unreadNotifications: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'client' | 'professional'>('client');

  useEffect(() => {
    // Carregar dados simulados
    const loadData = async () => {
      try {
        // Simular loading
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Dados mockados
        setStats({
          totalServices: 12,
          activeServices: 3,
          completedServices: 9,
          totalEarnings: 2450.75,
          averageRating: 4.8,
          pendingProposals: 2,
          unreadNotifications: 5
        });
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [activeTab]);

  const handleLogout = async () => {
    try {
      const { signOut } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');
      await signOut(auth);
      window.location.href = '/';
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full"></div>
          <p className="text-white text-lg">Carregando seu dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              🏠 Bem-vindo, {user?.displayName || 'Cliente Demo'}!
            </h1>
            <p className="text-gray-400">
              Aqui está um resumo da sua atividade na plataforma
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link href="/" className="text-gray-400 hover:text-white">
              <Home className="w-5 h-5" />
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-gray-400 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="flex space-x-1 bg-gray-800/50 p-1 rounded-xl border border-gray-700 w-fit">
            <button
              onClick={() => setActiveTab('client')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                activeTab === 'client'
                  ? 'bg-orange-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
              }`}
            >
              👤 Como Cliente
            </button>
            <button
              onClick={() => setActiveTab('professional')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                activeTab === 'professional'
                  ? 'bg-orange-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
              }`}
            >
              🔧 Como Profissional
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { 
              label: 'Total de Serviços', 
              value: stats.totalServices, 
              icon: Briefcase, 
              color: 'text-blue-400',
              bg: 'bg-blue-500/10'
            },
            { 
              label: 'Serviços Ativos', 
              value: stats.activeServices, 
              icon: Clock, 
              color: 'text-orange-400',
              bg: 'bg-orange-500/10'
            },
            { 
              label: 'Concluídos', 
              value: stats.completedServices, 
              icon: CheckCircle, 
              color: 'text-green-400',
              bg: 'bg-green-500/10'
            },
            { 
              label: 'Avaliação Média', 
              value: stats.averageRating.toFixed(1), 
              icon: Star, 
              color: 'text-yellow-400',
              bg: 'bg-yellow-500/10'
            }
          ].map((stat, index) => (
            <div key={index} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <TrendingUp className="w-4 h-4 text-green-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
              <p className="text-gray-400 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <MessageSquare className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white">Solicitar Serviço</h3>
            </div>
            <p className="text-gray-400 mb-4">Encontre profissionais qualificados para seus projetos</p>
            <Link 
              href="/request-service"
              className="inline-flex items-center justify-center w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Novo Pedido
            </Link>
          </div>

          <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Users className="w-5 h-5 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white">Meus Profissionais</h3>
            </div>
            <p className="text-gray-400 mb-4">Veja os profissionais que você já contratou</p>
            <Link 
              href="/my-professionals"
              className="inline-flex items-center justify-center w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
            >
              Ver Lista
            </Link>
          </div>

          <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <BarChart3 className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white">Relatórios</h3>
            </div>
            <p className="text-gray-400 mb-4">Acompanhe suas estatísticas e gastos</p>
            <Link 
              href="/reports"
              className="inline-flex items-center justify-center w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors"
            >
              Ver Relatórios
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-6">Atividade Recente</h3>
          <div className="space-y-4">
            {[
              {
                icon: CheckCircle,
                title: 'Serviço de Limpeza Concluído',
                description: 'Maria Silva finalizou o serviço de limpeza residencial',
                time: '2 horas atrás',
                color: 'text-green-400'
              },
              {
                icon: MessageSquare,
                title: 'Nova Mensagem',
                description: 'João Santos enviou uma mensagem sobre o projeto elétrico',
                time: '4 horas atrás',
                color: 'text-blue-400'
              },
              {
                icon: Star,
                title: 'Avaliação Recebida',
                description: 'Você avaliou o serviço de Ana Costa com 5 estrelas',
                time: '1 dia atrás',
                color: 'text-yellow-400'
              }
            ].map((activity, index) => (
              <div key={index} className="flex items-start space-x-3 p-4 bg-gray-700/30 rounded-lg">
                <div className="p-2 bg-gray-600/50 rounded-lg">
                  <activity.icon className={`w-4 h-4 ${activity.color}`} />
                </div>
                <div className="flex-1">
                  <h4 className="text-white font-medium">{activity.title}</h4>
                  <p className="text-gray-400 text-sm">{activity.description}</p>
                  <p className="text-gray-500 text-xs mt-1">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
