'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BarChart3, TrendingUp, DollarSign, Star, Calendar, 
  Users, Award, Clock, ArrowUp, ArrowDown, 
  Menu, Bell, Settings, Home, Download
} from 'lucide-react';

export default function Analytics() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  // Dados mock para relatórios
  const stats = {
    totalRevenue: 15750.00,
    totalJobs: 42,
    avgRating: 4.8,
    responseTime: '2h 15min',
    completionRate: 98.5,
    revenueGrowth: 12.5,
    jobsGrowth: 8.3,
    ratingGrowth: 0.2
  };

  const monthlyData = [
    { month: 'Jan', revenue: 2400, jobs: 8 },
    { month: 'Fev', revenue: 3200, jobs: 12 },
    { month: 'Mar', revenue: 2800, jobs: 10 },
    { month: 'Abr', revenue: 4100, jobs: 15 },
    { month: 'Mai', revenue: 3800, jobs: 14 },
    { month: 'Jun', revenue: 4500, jobs: 18 }
  ];

  const topServices = [
    { service: 'Instalação Elétrica', count: 12, revenue: 4800 },
    { service: 'Manutenção Preventiva', count: 8, revenue: 2400 },
    { service: 'Reparo de Tomadas', count: 15, revenue: 1800 },
    { service: 'Troca de Fiação', count: 6, revenue: 3200 },
    { service: 'Instalação de Ventiladores', count: 10, revenue: 1500 }
  ];

  const recentReviews = [
    { client: 'Maria Silva', rating: 5, comment: 'Excelente trabalho, muito profissional!', date: '2 dias atrás' },
    { client: 'João Santos', rating: 5, comment: 'Pontual e eficiente. Recomendo!', date: '5 dias atrás' },
    { client: 'Ana Costa', rating: 4, comment: 'Bom trabalho, preço justo.', date: '1 semana atrás' }
  ];

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, href: '/professional/dashboard' },
    { id: 'jobs', label: 'Trabalhos', icon: BarChart3, href: '/professional/jobs' },
    { id: 'schedule', label: 'Agenda', icon: Calendar, href: '/professional/agenda' },
    { id: 'wallet', label: 'Carteira', icon: DollarSign, href: '/professional/carteira' },
    { id: 'messages', label: 'Mensagens', icon: Users, href: '/professional/chat' },
    { id: 'profile', label: 'Perfil', icon: Users, href: '/professional/perfil' },
    { id: 'analytics', label: 'Relatórios', icon: BarChart3, href: '/professional/analytics', active: true },
    { id: 'settings', label: 'Configurações', icon: Settings, href: '/professional/settings' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Mobile Header */}
      <div className="lg:hidden bg-black/50 backdrop-blur-sm border-b border-gray-800 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-white p-2 hover:bg-gray-800 rounded-lg"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-xl font-bold text-white">Relatórios</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <Bell className="h-6 w-6 text-gray-400" />
            <div className="w-8 h-8 bg-[var(--primary-orange)] rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-white">P</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-50 w-64 h-screen bg-gray-900/95 backdrop-blur-sm border-r border-gray-800 transition-transform duration-300`}>
          <div className="p-6">
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center">
                <Award className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-white font-bold">AjeitaKi Pro</h2>
                <p className="text-sm text-gray-400">Profissional</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="space-y-2">
              {sidebarItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                    item.active 
                      ? 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)]' 
                      : 'text-gray-300 hover:bg-gray-800/50 hover:text-white'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 lg:ml-0">
          <div className="p-4 lg:p-8">
            {/* Header */}
            <div className="hidden lg:flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">Relatórios e Analytics</h1>
                <p className="text-gray-400">Análise completa do seu desempenho profissional</p>
              </div>
              
              <div className="flex items-center space-x-4">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--primary-orange)]"
                >
                  <option value="7d">Últimos 7 dias</option>
                  <option value="30d">Últimos 30 dias</option>
                  <option value="90d">Últimos 90 dias</option>
                  <option value="1y">Último ano</option>
                </select>
                <button className="flex items-center space-x-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-all">
                  <Download className="h-4 w-4" />
                  <span>Exportar</span>
                </button>
              </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-500/20 rounded-lg">
                    <DollarSign className="h-6 w-6 text-green-400" />
                  </div>
                  <div className="flex items-center text-green-400 text-sm">
                    <ArrowUp className="h-4 w-4 mr-1" />
                    {stats.revenueGrowth}%
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-1">R$ {stats.totalRevenue.toFixed(2)}</h3>
                <p className="text-gray-400 text-sm">Receita Total</p>
              </div>

              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-500/20 rounded-lg">
                    <BarChart3 className="h-6 w-6 text-blue-400" />
                  </div>
                  <div className="flex items-center text-green-400 text-sm">
                    <ArrowUp className="h-4 w-4 mr-1" />
                    {stats.jobsGrowth}%
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-1">{stats.totalJobs}</h3>
                <p className="text-gray-400 text-sm">Trabalhos Concluídos</p>
              </div>

              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-yellow-500/20 rounded-lg">
                    <Star className="h-6 w-6 text-yellow-400" />
                  </div>
                  <div className="flex items-center text-green-400 text-sm">
                    <ArrowUp className="h-4 w-4 mr-1" />
                    {stats.ratingGrowth}
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-1">{stats.avgRating}</h3>
                <p className="text-gray-400 text-sm">Avaliação Média</p>
              </div>

              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-purple-500/20 rounded-lg">
                    <Clock className="h-6 w-6 text-purple-400" />
                  </div>
                  <div className="flex items-center text-green-400 text-sm">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    {stats.completionRate}%
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-1">{stats.responseTime}</h3>
                <p className="text-gray-400 text-sm">Tempo de Resposta</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Revenue Chart */}
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <h3 className="text-xl font-bold text-white mb-6">Receita Mensal</h3>
                <div className="space-y-4">
                  {monthlyData.map((data, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-gray-400 w-8">{data.month}</span>
                        <div className="flex-1">
                          <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                            <div 
                              className="bg-[var(--primary-orange)] h-full rounded-full transition-all"
                              style={{ width: `${(data.revenue / 5000) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-white font-semibold">R$ {data.revenue}</div>
                        <div className="text-gray-400 text-sm">{data.jobs} jobs</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Services */}
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <h3 className="text-xl font-bold text-white mb-6">Serviços Mais Solicitados</h3>
                <div className="space-y-4">
                  {topServices.map((service, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div>
                        <h4 className="text-white font-medium">{service.service}</h4>
                        <p className="text-gray-400 text-sm">{service.count} solicitações</p>
                      </div>
                      <div className="text-right">
                        <div className="text-[var(--primary-orange)] font-semibold">R$ {service.revenue}</div>
                        <div className="text-gray-400 text-sm">#{index + 1}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Reviews */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6">Avaliações Recentes</h3>
              <div className="space-y-4">
                {recentReviews.map((review, index) => (
                  <div key={index} className="p-4 bg-gray-700/30 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-[var(--primary-orange)] rounded-full flex items-center justify-center">
                          <span className="text-white font-semibold">{review.client.charAt(0)}</span>
                        </div>
                        <div>
                          <h4 className="text-white font-medium">{review.client}</h4>
                          <div className="flex items-center space-x-1">
                            {[...Array(5)].map((_, i) => (
                              <Star 
                                key={i} 
                                className={`h-4 w-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-600'}`} 
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-gray-400 text-sm">{review.date}</span>
                    </div>
                    <p className="text-gray-300 italic">"{review.comment}"</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
