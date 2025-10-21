'use client';

import React, { useState } from 'react';
import { MessageCircle, Phone, Mail, Send, X, ChevronRight, HelpCircle, AlertCircle, Settings, Bug } from 'lucide-react';

interface SupportProps {
  userType: 'client' | 'professional';
  userInfo?: {
    name: string;
    email: string;
    phone?: string;
  };
}

interface SupportTicket {
  subject: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  message: string;
}

export const SupportModal: React.FC<SupportProps> = ({ userType, userInfo }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<'menu' | 'form' | 'success'>('menu');
  const [ticket, setTicket] = useState<SupportTicket>({
    subject: '',
    category: '',
    priority: 'medium',
    message: ''
  });

  const supportCategories = {
    client: [
      { id: 'service_request', name: '📋 Problemas com Pedidos', description: 'Dificuldades ao criar ou gerenciar pedidos' },
      { id: 'payment', name: '💳 Pagamentos', description: 'Questões sobre cobranças e faturas' },
      { id: 'professional_issue', name: '👷 Problema com Profissional', description: 'Conflitos ou insatisfação com serviços' },
      { id: 'platform_bug', name: '🐛 Bug na Plataforma', description: 'Erros técnicos no aplicativo' },
      { id: 'account', name: '👤 Conta', description: 'Problemas com login, perfil ou configurações' },
      { id: 'other', name: '❓ Outro', description: 'Outras dúvidas ou problemas' }
    ],
    professional: [
      { id: 'job_management', name: '💼 Gerenciar Trabalhos', description: 'Problemas com propostas e serviços' },
      { id: 'payment_pro', name: '💰 Pagamentos', description: 'Questões sobre recebimentos e taxas' },
      { id: 'client_issue', name: '👤 Problema com Cliente', description: 'Conflitos ou questões contratuais' },
      { id: 'verification', name: '✅ Verificação de Perfil', description: 'Status e documentação profissional' },
      { id: 'platform_bug', name: '🐛 Bug na Plataforma', description: 'Erros técnicos no aplicativo' },
      { id: 'account_pro', name: '⚙️ Conta', description: 'Problemas com login, perfil ou configurações' },
      { id: 'other', name: '❓ Outro', description: 'Outras dúvidas ou problemas' }
    ]
  };

  const quickActions = [
    {
      icon: MessageCircle,
      title: 'Chat ao Vivo',
      subtitle: 'Fale conosco agora',
      action: () => setStep('form'),
      available: true
    },
    {
      icon: Mail,
      title: 'Email',
      subtitle: 'suporte@ajeitaki.com',
      action: () => window.open('mailto:suporte@ajeitaki.com'),
      available: true
    },
    {
      icon: Phone,
      title: 'Telefone',
      subtitle: '(11) 99999-9999',
      action: () => window.open('tel:+5511999999999'),
      available: false // Simular indisponível
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simular envio
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setStep('success');
    
    // Reset após 3 segundos
    setTimeout(() => {
      setIsOpen(false);
      setStep('menu');
      setTicket({
        subject: '',
        category: '',
        priority: 'medium',
        message: ''
      });
    }, 3000);
  };

  const categories = supportCategories[userType];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 z-50 flex items-center justify-center"
      >
        <HelpCircle className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end md:items-center justify-center">
      <div className="bg-white rounded-t-3xl md:rounded-3xl w-full md:max-w-2xl md:mx-4 max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Central de Suporte</h2>
              <p className="text-sm text-gray-600">
                {userType === 'client' ? 'Como podemos ajudar você?' : 'Suporte para Profissionais'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {step === 'menu' && (
            <div className="space-y-6">
              {/* Quick Actions */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">🚀 Contato Rápido</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {quickActions.map((action, index) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={index}
                        onClick={action.action}
                        disabled={!action.available}
                        className={`p-4 rounded-2xl border-2 text-left transition-all ${
                          action.available
                            ? 'border-gray-200 hover:border-[var(--primary-orange)] hover:bg-orange-50 cursor-pointer'
                            : 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            action.available 
                              ? 'bg-[var(--primary-orange)]/10 text-[var(--primary-orange)]'
                              : 'bg-gray-200 text-gray-400'
                          }`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{action.title}</h4>
                            <p className="text-sm text-gray-600">{action.subtitle}</p>
                            {!action.available && (
                              <p className="text-xs text-red-500 mt-1">Indisponível</p>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Categories */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">📝 Abrir Ticket</h3>
                <div className="space-y-2">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        setTicket(prev => ({ ...prev, category: category.id, subject: category.name }));
                        setStep('form');
                      }}
                      className="w-full p-4 rounded-2xl border border-gray-200 hover:border-[var(--primary-orange)] hover:bg-orange-50 transition-all text-left group"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900 group-hover:text-[var(--primary-orange)]">
                            {category.name}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-[var(--primary-orange)]" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <button
                type="button"
                onClick={() => setStep('menu')}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                ← Voltar
              </button>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assunto
                </label>
                <input
                  type="text"
                  value={ticket.subject}
                  onChange={(e) => setTicket(prev => ({ ...prev, subject: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-colors"
                  placeholder="Descreva brevemente o problema"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prioridade
                </label>
                <select
                  value={ticket.priority}
                  onChange={(e) => setTicket(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-colors"
                >
                  <option value="low">🟢 Baixa - Posso aguardar</option>
                  <option value="medium">🟡 Média - Preciso de ajuda</option>
                  <option value="high">🔴 Alta - É urgente!</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Descreva o problema
                </label>
                <textarea
                  value={ticket.message}
                  onChange={(e) => setTicket(prev => ({ ...prev, message: e.target.value }))}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-colors resize-none"
                  placeholder="Conte-nos mais detalhes sobre o que aconteceu. Quanto mais informações, melhor poderemos ajudar!"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white px-6 py-4 rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 transition-all transform hover:scale-[1.02] shadow-lg flex items-center justify-center space-x-2"
              >
                <Send className="w-5 h-5" />
                <span>Enviar Ticket</span>
              </button>
            </form>
          )}

          {step === 'success' && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">✅ Ticket Enviado!</h3>
              <p className="text-gray-600 mb-6">
                Recebemos sua solicitação e responderemos em breve no email cadastrado.
              </p>
              <p className="text-sm text-gray-500">
                Número do ticket: <span className="font-mono font-semibold">#AK{Date.now().toString().slice(-6)}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportModal;
