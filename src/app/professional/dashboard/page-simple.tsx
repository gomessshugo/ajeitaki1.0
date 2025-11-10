'use client';

import React from 'react';
import { 
  Clock, MapPin, DollarSign, Calendar, User, Star, Award, 
  TrendingUp, Bell, Settings, Wallet, CheckCircle, 
  X, Filter, Search, Menu, Home, MessageSquare, 
  Briefcase, BarChart3, Plus, Eye, Zap, LogOut, 
  Activity, Users, Target, AlertTriangle, ThumbsUp,
  Phone, Mail, BadgeCheck, Globe, Shield, Sun, Moon
} from 'lucide-react';

export default function ProfessionalDashboardSimple() {
  return (
    <div className="min-h-screen bg-neutral-black layout-professional">
      {/* Header */}
      <header className="bg-neutral-black-light/50 border-b border-[var(--primary-orange)]/30 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-white">
                  Dashboard Profissional
                </h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-400 hover:text-[var(--primary-orange)] transition-colors">
                <Bell className="h-6 w-6" />
              </button>
              <button className="p-2 text-gray-400 hover:text-[var(--primary-orange)] transition-colors">
                <Settings className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Stats Cards */}
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Trabalhos Concluídos</p>
                    <p className="text-3xl font-bold text-white">24</p>
                  </div>
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <CheckCircle className="h-8 w-8 text-[var(--primary-orange)]" />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Avaliação Média</p>
                    <p className="text-3xl font-bold text-white">4.8</p>
                  </div>
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Star className="h-8 w-8 text-[var(--primary-orange)]" />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Faturamento</p>
                    <p className="text-3xl font-bold text-white">R$ 2.450</p>
                  </div>
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <DollarSign className="h-8 w-8 text-[var(--primary-orange)]" />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Clientes Ativos</p>
                    <p className="text-3xl font-bold text-white">12</p>
                  </div>
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Users className="h-8 w-8 text-[var(--primary-orange)]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Jobs */}
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-6">Trabalhos Recentes</h2>
              <div className="space-y-4">
                <div className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white">Limpeza Residencial</h3>
                      <p className="text-gray-400 text-sm">Cliente: Maria Silva</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--primary-orange)] font-bold">R$ 120</p>
                      <p className="text-gray-400 text-sm">Concluído</p>
                    </div>
                  </div>
                </div>

                <div className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-white">Reparo Elétrico</h3>
                      <p className="text-gray-400 text-sm">Cliente: João Santos</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--primary-orange)] font-bold">R$ 200</p>
                      <p className="text-gray-400 text-sm">Em Andamento</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile Card */}
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
              <div className="text-center">
                <div className="w-20 h-20 bg-[var(--primary-orange)]/20 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <User className="h-10 w-10 text-[var(--primary-orange)]" />
                </div>
                <h3 className="text-xl font-bold text-white">João Profissional</h3>
                <p className="text-gray-400">Eletricista</p>
                <div className="flex items-center justify-center mt-2">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="text-white ml-1">4.8</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Ações Rápidas</h3>
              <div className="space-y-3">
                <button className="w-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white py-3 px-4 rounded-xl font-bold hover:shadow-lg transition-all">
                  <Plus className="h-5 w-5 inline mr-2" />
                  Novo Serviço
                </button>
                <button className="w-full bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white py-3 px-4 rounded-xl font-bold hover:bg-[var(--primary-orange)]/10 transition-all">
                  <MessageSquare className="h-5 w-5 inline mr-2" />
                  Mensagens
                </button>
                <button className="w-full bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white py-3 px-4 rounded-xl font-bold hover:bg-[var(--primary-orange)]/10 transition-all">
                  <Wallet className="h-5 w-5 inline mr-2" />
                  Carteira
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

