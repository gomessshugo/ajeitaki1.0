'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Check, X, Star, Zap, Crown, ArrowRight, ArrowLeft,
  Users, Briefcase, MessageSquare, TrendingUp, Shield, Sparkles,
  Sun, Moon, ChevronLeft, ChevronRight
} from 'lucide-react';
import { listenToUserSubscription, Subscription, PLAN_PRICES } from '@/services/subscriptions';
import BottomNav from '@/components/BottomNav';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

export default function PremiumPlansPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>(null);
  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'annual'>('monthly');
  const [loading, setLoading] = useState(true);
  const [currentPlanIndex, setCurrentPlanIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Garantir que o componente está montado antes de usar o tema
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Timeout para garantir que o loading não trave
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 2000);

    if (user) {
      const unsubscribe = listenToUserSubscription(user.uid, (subscription) => {
        setCurrentSubscription(subscription);
        setLoading(false);
        clearTimeout(timeout);
      });

      return () => {
        unsubscribe();
        clearTimeout(timeout);
      };
    } else {
      setLoading(false);
      clearTimeout(timeout);
    }
  }, [user]);

  const plans = [
    {
      id: 'basic',
      name: 'Básico',
      price: 0,
      period: 'Sempre grátis',
      description: 'Ideal para começar',
      features: [
        'Pedidos ilimitados',
        'Ver até 10 profissionais por busca',
        'Chat básico (texto)',
        '1 foto por pedido',
        'Taxa: 6% (cartão) / 2% (PIX)'
      ],
      limitations: [
        'Sem destaque nas buscas',
        'Sem prioridade no suporte'
      ],
      color: 'gray',
      icon: Users
    },
    {
      id: 'premium',
      name: 'Premium',
      price: selectedCycle === 'monthly' ? PLAN_PRICES.premium.monthly : PLAN_PRICES.premium.annual,
      period: selectedCycle === 'monthly' ? 'por mês' : 'por ano',
      description: 'Mais popular',
      popular: true,
      features: [
        'Pedidos ilimitados',
        'Ver TODOS os profissionais',
        'Destaque nas buscas de profissionais',
        'Destaque nas solicitações de serviços',
        'Chat premium (texto + imagens + arquivos)',
        'Até 5 fotos por pedido',
        'Taxa reduzida: 4% (cartão) / 1% (PIX)',
        'Prioridade no suporte',
        'Badge "Premium" no perfil',
        'Histórico completo',
        'Relatórios e estatísticas'
      ],
      color: 'orange',
      icon: Star
    },
    {
      id: 'pro',
      name: 'Pro',
      price: selectedCycle === 'monthly' ? PLAN_PRICES.pro.monthly : PLAN_PRICES.pro.annual,
      period: selectedCycle === 'monthly' ? 'por mês' : 'por ano',
      description: 'Máximo destaque',
      features: [
        'Tudo do Premium +',
        'Destaque MÁXIMO nas buscas',
        'Destaque MÁXIMO nas solicitações',
        'Aparece sempre no topo das listas',
        'Badge "PRO" exclusivo',
        'Taxa reduzida: 2% (cartão) / 0.5% (PIX)',
        'Suporte prioritário 24/7',
        'Agendamento automático',
        'Desconto de 10% em serviços',
        'Cashback de 2%',
        'Acesso antecipado a recursos',
        'Ferramentas de marketing avançadas'
      ],
      color: 'purple',
      icon: Crown
    }
  ];

  const handleSubscribe = async (planId: 'premium' | 'pro') => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    // Redirecionar para checkout (será implementado)
    router.push(`/premium/checkout?plan=${planId}&cycle=${selectedCycle}`);
  };

  const userType = user?.email?.includes('prof') ? 'professional' : 'client';

  // Classes condicionais baseadas no tema (garantir que o tema padrão seja dark)
  const currentTheme = (mounted && theme) ? theme : 'dark';
  // Forçar fundo escuro por padrão
  const bgMain = currentTheme === 'light' ? 'bg-gray-50' : 'bg-neutral-black';
  const bgCard = currentTheme === 'light' ? 'bg-white' : 'bg-neutral-black-light/50';
  const bgCardPopular = currentTheme === 'light' ? 'bg-gradient-to-br from-orange-50 to-white' : 'bg-gradient-to-br from-orange-900/20 to-neutral-black';
  const textPrimary = currentTheme === 'light' ? 'text-neutral-black' : 'text-white';
  const textSecondary = currentTheme === 'light' ? 'text-gray-600' : 'text-gray-400';
  const textTertiary = currentTheme === 'light' ? 'text-gray-700' : 'text-gray-300';
  const borderColor = currentTheme === 'light' ? 'border-gray-200' : 'border-gray-800';
  const borderHeader = currentTheme === 'light' ? 'border-gray-200' : 'border-gray-800';

  if (loading) {
    return (
      <div className={`min-h-screen ${bgMain} flex items-center justify-center`}>
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className={textPrimary}>Carregando planos...</p>
        </div>
      </div>
    );
  }

  // Se não houver usuário, mostrar mensagem para fazer login
  if (!user) {
    return (
      <div className={`min-h-screen ${bgMain} flex items-center justify-center p-4`}>
        <div className={`max-w-md w-full ${bgCard} border ${borderColor} rounded-2xl p-8 text-center`}>
          <h1 className={`text-2xl font-bold ${textPrimary} mb-4`}>Acesso Necessário</h1>
          <p className={textSecondary}>Você precisa estar logado para ver os planos premium.</p>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white font-bold rounded-xl transition-all mt-4"
          >
            Fazer Login
          </Link>
        </div>
      </div>
    );
  }

  const goToPreviousPlan = () => {
    setCurrentPlanIndex((prev) => (prev - 1 + plans.length) % plans.length);
  };

  const goToNextPlan = () => {
    setCurrentPlanIndex((prev) => (prev + 1) % plans.length);
  };

  const goToPlan = (index: number) => {
    setCurrentPlanIndex(index);
  };

  return (
    <div className={`min-h-screen ${bgMain} pb-20 lg:pb-24`} style={{ backgroundColor: currentTheme === 'light' ? '#F9FAFB' : '#1A1A1A' }}>
      {/* Header */}
      <header className={`border-b ${borderHeader} ${currentTheme === 'light' ? 'bg-white/95' : 'bg-neutral-black/95'} backdrop-blur-sm sticky top-0 z-40`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between mb-2">
            <Link 
              href={userType === 'client' ? '/cliente' : '/professional/dashboard'} 
              className={`inline-flex items-center transition-colors ${textSecondary} hover:opacity-80 text-sm`}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Voltar
            </Link>
            <button 
              onClick={toggleTheme}
              className={`p-1.5 rounded-lg transition-all duration-300 ${
                currentTheme === 'dark' 
                  ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                  : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
              }`}
              title={currentTheme === 'dark' ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
            >
              {currentTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-bold ${textPrimary} mb-1`}>Escolha seu Plano</h1>
          <p className={`${textSecondary} text-sm`}>Desbloqueie recursos exclusivos e maximize sua experiência</p>
        </div>
      </header>

      {/* Toggle Mensal/Anual */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          <span className={`text-sm font-medium ${selectedCycle === 'monthly' ? textPrimary : textSecondary}`}>
            Mensal
          </span>
          <button
            onClick={() => setSelectedCycle(selectedCycle === 'monthly' ? 'annual' : 'monthly')}
            className={`relative w-14 h-8 rounded-full transition-colors ${
              selectedCycle === 'annual' ? 'bg-[var(--primary-orange)]' : (currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-300')
            }`}
          >
            <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform ${
              selectedCycle === 'annual' ? 'translate-x-6' : ''
            }`} />
          </button>
          <span className={`text-sm font-medium ${selectedCycle === 'annual' ? textPrimary : textSecondary}`}>
            Anual
            <span className="ml-2 text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">Economize 17%</span>
          </span>
        </div>

        {/* Planos - Carrossel */}
        <div className="relative mb-6 sm:mb-8 max-w-4xl mx-auto px-4">
          <div className="relative overflow-hidden rounded-2xl">
            <div 
              className="flex transition-transform duration-500 ease-in-out"
              style={{ 
                transform: `translateX(-${currentPlanIndex * 100}%)`
              }}
            >
              {plans.map((plan) => {
                const Icon = plan.icon;
                const isCurrentPlan = currentSubscription?.plan === plan.id;
                const isBasic = plan.id === 'basic';

                return (
                  <div
                    key={plan.id}
                    className="min-w-full flex-shrink-0 px-2"
                  >
                    <div
                      className={`relative rounded-2xl p-4 sm:p-6 border-2 transition-all ${
                        plan.popular
                          ? `border-[var(--primary-orange)] ${bgCardPopular}`
                          : `${borderColor} ${bgCard}`
                      } ${isCurrentPlan ? 'ring-2 ring-green-500' : ''}`}
                      style={{ 
                        backgroundColor: currentTheme === 'light' ? '#FFFFFF' : 'rgba(45, 45, 45, 0.5)',
                        marginTop: plan.popular || isCurrentPlan ? '0.75rem' : '0'
                      }}
                    >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--primary-orange)] text-white px-3 py-0.5 rounded-full text-xs font-bold z-10 shadow-lg">
                    Mais Popular
                  </div>
                )}

                {isCurrentPlan && (
                  <div className="absolute -top-3 right-3 sm:right-4 bg-green-500 text-white px-2 py-0.5 rounded-full text-xs font-bold z-10 shadow-lg">
                    Seu Plano
                  </div>
                )}

                <div className="text-center mb-4 sm:mb-6">
                  <div className={`inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-2xl mb-3 sm:mb-4 ${
                    plan.color === 'orange' ? 'bg-orange-500/20' :
                    plan.color === 'purple' ? 'bg-purple-500/20' :
                    (currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200')
                  }`}>
                    <Icon className={`h-6 w-6 sm:h-8 sm:w-8 ${
                      plan.color === 'orange' ? 'text-orange-400' :
                      plan.color === 'purple' ? 'text-purple-400' :
                      (currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600')
                    }`} />
                  </div>
                  <h3 className={`text-xl sm:text-2xl font-bold ${textPrimary} mb-1 sm:mb-2`}>{plan.name}</h3>
                  <p className={`${textSecondary} text-xs sm:text-sm mb-3 sm:mb-4`}>{plan.description}</p>
                  <div className="mb-3 sm:mb-4">
                    {isBasic ? (
                      <div className={`text-3xl font-bold ${textPrimary}`}>Grátis</div>
                    ) : (
                      <>
                        <div className={`text-3xl font-bold ${textPrimary}`}>
                          R$ {plan.price.toFixed(2).replace('.', ',')}
                        </div>
                        <div className={`${textSecondary} text-sm`}>{plan.period}</div>
                        {selectedCycle === 'annual' && (
                          <div className="text-green-400 text-xs mt-1">
                            Economize R$ {(
                              plan.id === 'premium'
                                ? (PLAN_PRICES.premium.monthly * 12 - PLAN_PRICES.premium.annual)
                                : (PLAN_PRICES.pro.monthly * 12 - PLAN_PRICES.pro.annual)
                            ).toFixed(2).replace('.', ',')} por ano
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6 max-h-[300px] sm:max-h-none overflow-y-auto">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0 mt-0.5" />
                      <span className={`${textTertiary} text-xs sm:text-sm`}>{feature}</span>
                    </li>
                  ))}
                  {plan.limitations && plan.limitations.map((limitation, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <X className={`h-4 w-4 sm:h-5 sm:w-5 ${currentTheme === 'dark' ? 'text-gray-600' : 'text-gray-400'} flex-shrink-0 mt-0.5`} />
                      <span className={`${textSecondary} text-xs sm:text-sm line-through`}>{limitation}</span>
                    </li>
                  ))}
                </ul>

                {isCurrentPlan ? (
                  <button
                    disabled
                    className={`w-full px-6 py-3 ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-400' : 'bg-gray-200 text-gray-500'} rounded-xl font-semibold cursor-not-allowed`}
                  >
                    Plano Atual
                  </button>
                ) : isBasic ? (
                  <button
                    disabled
                    className={`w-full px-6 py-3 ${currentTheme === 'dark' ? 'bg-gray-800 text-gray-500' : 'bg-gray-100 text-gray-400'} rounded-xl font-semibold cursor-not-allowed`}
                  >
                    Plano Gratuito
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan.id as 'premium' | 'pro')}
                    className={`w-full px-6 py-3 rounded-xl font-semibold text-white transition-all ${
                      plan.popular
                        ? 'bg-[var(--primary-orange)] hover:bg-orange-600'
                        : (currentTheme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-600 hover:bg-gray-700')
                    }`}
                  >
                    Assinar Agora
                    <ArrowRight className="inline-block ml-2 h-5 w-5" />
                  </button>
                )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation arrows */}
          {plans.length > 1 && (
            <>
              <button
                onClick={goToPreviousPlan}
                className={`absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full ${
                  currentTheme === 'dark' ? 'bg-neutral-black-light/90 text-white border border-gray-700' : 'bg-white text-neutral-black border border-gray-200'
                } shadow-lg hover:scale-110 transition-transform z-10`}
                aria-label="Plano anterior"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              
              <button
                onClick={goToNextPlan}
                className={`absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full ${
                  currentTheme === 'dark' ? 'bg-neutral-black-light/90 text-white border border-gray-700' : 'bg-white text-neutral-black border border-gray-200'
                } shadow-lg hover:scale-110 transition-transform z-10`}
                aria-label="Próximo plano"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </>
          )}

          {/* Dots indicator */}
          {plans.length > 1 && (
            <div className="flex justify-center space-x-2 mt-6">
              {plans.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToPlan(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === currentPlanIndex 
                      ? `bg-[var(--primary-orange)] w-8` 
                      : currentTheme === 'dark' ? 'bg-gray-600 w-2 hover:bg-gray-500' : 'bg-gray-300 w-2 hover:bg-gray-400'
                  }`}
                  aria-label={`Ir para plano ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Comparação de Planos */}
        <div 
          className={`${bgCard} border ${borderColor} rounded-2xl p-8 mb-8`}
          style={{ 
            backgroundColor: currentTheme === 'light' ? '#FFFFFF' : 'rgba(45, 45, 45, 0.5)'
          }}
        >
          <h2 className={`text-2xl font-bold ${textPrimary} mb-6 text-center`}>Comparação de Planos</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${borderColor}`}>
                  <th className={`text-left py-4 ${textSecondary} font-semibold`}>Recurso</th>
                  <th className={`text-center py-4 ${textSecondary} font-semibold`}>Básico</th>
                  <th className="text-center py-4 text-orange-400 font-semibold">Premium</th>
                  <th className="text-center py-4 text-purple-400 font-semibold">Pro</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${borderColor}`}>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Pedidos</td>
                  <td className="text-center text-green-400">Ilimitados</td>
                  <td className="text-center text-green-400">Ilimitados</td>
                  <td className="text-center text-green-400">Ilimitados</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Ver profissionais</td>
                  <td className={`text-center ${textSecondary}`}>Até 10 por busca</td>
                  <td className="text-center text-green-400">Todos</td>
                  <td className="text-center text-green-400">Todos</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Destaque nas buscas</td>
                  <td className={`text-center ${textSecondary}`}>-</td>
                  <td className="text-center text-green-400">✓ Destaque</td>
                  <td className="text-center text-green-400">✓ Máximo destaque</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Destaque nas solicitações</td>
                  <td className={`text-center ${textSecondary}`}>-</td>
                  <td className="text-center text-green-400">✓ Destaque</td>
                  <td className="text-center text-green-400">✓ Topo da lista</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Chat</td>
                  <td className={`text-center ${textSecondary}`}>Texto</td>
                  <td className="text-center text-green-400">Premium</td>
                  <td className="text-center text-green-400">Premium</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Taxa de processamento</td>
                  <td className={`text-center ${textSecondary}`}>6% / 2%</td>
                  <td className="text-center text-green-400">4% / 1%</td>
                  <td className="text-center text-green-400">2% / 0.5%</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Suporte prioritário</td>
                  <td className={`text-center ${textSecondary}`}>-</td>
                  <td className="text-center text-green-400">✓</td>
                  <td className="text-center text-green-400">✓ 24/7</td>
                </tr>
                <tr>
                  <td className={`py-4 ${textTertiary}`}>Badge no perfil</td>
                  <td className={`text-center ${textSecondary}`}>-</td>
                  <td className="text-center text-green-400">✓ Premium</td>
                  <td className="text-center text-green-400">✓ PRO</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Menu no Rodapé */}
      {userType === 'client' ? (
        <BottomNav />
      ) : (
        <ProfessionalBottomNav />
      )}
    </div>
  );
}

