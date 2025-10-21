'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Zap, Settings, LogOut, Sun, Moon, ArrowRight, ArrowLeft,
  Home, Wrench, Paintbrush, Droplet, Hammer, Leaf, CheckCircle
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';

const categories = [
  { id: 'eletrica', name: 'Elétrica', icon: Zap, color: 'yellow' },
  { id: 'hidraulica', name: 'Hidráulica', icon: Droplet, color: 'blue' },
  { id: 'pintura', name: 'Pintura', icon: Paintbrush, color: 'purple' },
  { id: 'marcenaria', name: 'Marcenaria', icon: Hammer, color: 'orange' },
  { id: 'limpeza', name: 'Limpeza', icon: Home, color: 'green' },
  { id: 'jardinagem', name: 'Jardinagem', icon: Leaf, color: 'emerald' }
];

const urgencyLevels = [
  { id: 'baixa', name: 'Baixa', desc: 'Sem pressa' },
  { id: 'media', name: 'Média', desc: 'Esta semana' },
  { id: 'alta', name: 'Alta', desc: 'Esta semana' },
  { id: 'urgente', name: 'Urgente', desc: 'Hoje/Amanhã' }
];

export default function RequestServicePage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    title: '',
    description: '',
    budget: '',
    urgency: 'media',
    address: '',
    city: '',
    state: '',
    cep: ''
  });

  const handleSubmit = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'service_requests'), {
        ...formData,
        clientId: user.uid,
        clientName: user.displayName || 'Cliente',
        status: 'aguardando_propostas',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setSuccess(true);
      setTimeout(() => {
        router.push('/pedidos');
      }, 2000);
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      alert('Erro ao criar pedido. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-10 w-10 text-white" />
          </div>
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Pedido Criado!
          </h2>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Profissionais serão notificados
          </p>
        </div>
      </div>
    );
  }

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

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex-1 relative">
                <div className={`h-2 rounded-full ${
                  s <= step 
                    ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600' 
                    : theme === 'dark' ? 'bg-neutral-black-light' : 'bg-gray-200'
                }`}></div>
                <div className={`absolute -top-3 left-0 w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  s <= step 
                    ? 'bg-[var(--primary-orange)] text-white' 
                    : theme === 'dark' ? 'bg-neutral-black-light text-gray-400' : 'bg-gray-200 text-gray-600'
                }`}>
                  {s}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm">
            <span className={step >= 1 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Categoria
            </span>
            <span className={step >= 2 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Detalhes
            </span>
            <span className={step >= 3 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Localização
            </span>
          </div>
        </div>

        {/* Step 1: Category */}
        {step === 1 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Qual serviço você precisa?
            </h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setFormData({ ...formData, category: cat.id })}
                    className={`p-6 rounded-xl border-2 transition-all text-center ${
                      formData.category === cat.id
                        ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                        : theme === 'dark'
                          ? 'border-neutral-black-lighter hover:border-[var(--primary-orange)]/50'
                          : 'border-gray-300 hover:border-[var(--primary-orange)]/50'
                    }`}
                  >
                    <Icon className={`h-8 w-8 mx-auto mb-2 ${
                      formData.category === cat.id ? 'text-[var(--primary-orange)]' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`} />
                    <p className={`font-semibold ${
                      formData.category === cat.id 
                        ? 'text-[var(--primary-orange)]' 
                        : theme === 'dark' ? 'text-white' : 'text-neutral-black'
                    }`}>
                      {cat.name}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => formData.category && setStep(2)}
              disabled={!formData.category}
              className="w-full mt-6 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continuar
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Conte-nos mais
            </h2>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Título do Serviço
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Consertar torneira vazando"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  placeholder="Descreva o problema ou serviço..."
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 resize-none ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Orçamento (R$)
                </label>
                <input
                  type="number"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  placeholder="Quanto pretende pagar?"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Urgência
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {urgencyLevels.map((level) => (
                    <button
                      key={level.id}
                      onClick={() => setFormData({ ...formData, urgency: level.id })}
                      className={`p-3 rounded-lg border-2 transition-all text-center ${
                        formData.urgency === level.id
                          ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                          : theme === 'dark'
                            ? 'border-neutral-black-lighter hover:border-[var(--primary-orange)]/50'
                            : 'border-gray-300 hover:border-[var(--primary-orange)]/50'
                      }`}
                    >
                      <p className={`font-bold text-sm ${
                        formData.urgency === level.id 
                          ? 'text-[var(--primary-orange)]' 
                          : theme === 'dark' ? 'text-white' : 'text-neutral-black'
                      }`}>
                        {level.name}
                      </p>
                      <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {level.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setStep(1)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 transition-all ${
                  theme === 'dark'
                    ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                    : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
                }`}
              >
                <ArrowLeft className="h-5 w-5" />
                Voltar
              </button>
              <button
                onClick={() => formData.title && formData.description && setStep(3)}
                disabled={!formData.title || !formData.description}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuar
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {step === 3 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Onde será o serviço?
            </h2>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Endereço
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Rua, número"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                        : 'bg-white border-gray-300 text-neutral-black'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Estado
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    maxLength={2}
                    placeholder="SP"
                    className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                        : 'bg-white border-gray-300 text-neutral-black'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  CEP
                </label>
                <input
                  type="text"
                  value={formData.cep}
                  onChange={(e) => setFormData({ ...formData, cep: e.target.value })}
                  placeholder="00000-000"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setStep(2)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 transition-all ${
                  theme === 'dark'
                    ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                    : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
                }`}
              >
                <ArrowLeft className="h-5 w-5" />
                Voltar
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !formData.address || !formData.city}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Criando...
                  </>
                ) : (
                  <>
                    Criar Pedido
                    <CheckCircle className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
