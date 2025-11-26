'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Wrench, Home, Zap, Car, Paintbrush2, Hammer, Shield, Clock, Star, 
  ArrowRight, Play, CheckCircle, Users, Award, Smartphone, 
  Search, MessageCircle, CreditCard, BarChart3, Sparkles, MapPin, Target
} from 'lucide-react';
import SponsorsBanner from '@/components/SponsorsBanner';

export default function LandingPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter(); 
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const isCapacitor = (window as any).Capacitor?.isNativePlatform();
    const currentPath = window.location.pathname;

    // Evitar redirecionamentos quando o componente for carregado via prefetch em outras rotas
    if (isCapacitor && currentPath === '/') {
      console.log('📱 Mobile detectado (Capacitor)');

      const timer = setTimeout(() => {
        if (!user) {
          console.log('📱 Nenhum usuário logado - redirecionando para login...');
          window.location.href = '/auth/login';
        } else {
          console.log('📱 Usuário logado - redirecionando para dashboard...');
          window.location.href = '/cliente';
        }
      }, 100);

      return () => clearTimeout(timer);
    }

    // Web: redirecionar usuários autenticados para o dashboard
    if (!isLoading && user) {
      router.push('/cliente');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[var(--primary-black)] via-gray-900 to-[var(--primary-black)] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full animate-spin"></div>
          <div className="text-white font-medium">Carregando AjeitaKi...</div>
        </div>
      </div>
    );
  }

  const categories = [
    { name: 'Reformas', icon: Home, color: 'bg-blue-500', items: '2.5k+ profissionais' },
    { name: 'Elétrica', icon: Zap, color: 'bg-yellow-500', items: '1.8k+ profissionais' },
    { name: 'Automotivo', icon: Car, color: 'bg-red-500', items: '1.2k+ profissionais' },
    { name: 'Design', icon: Paintbrush2, color: 'bg-purple-500', items: '800+ profissionais' },
    { name: 'Marcenaria', icon: Hammer, color: 'bg-amber-600', items: '600+ profissionais' },
    { name: 'Segurança', icon: Shield, color: 'bg-gray-600', items: '400+ profissionais' },
  ];

  const testimonials = [
    {
      name: 'Maria Silva',
      service: 'Reforma Completa',
      rating: 5,
      comment: 'Encontrei o profissional perfeito em minutos. Trabalho impecável e preço justo!',
      avatar: '👩‍💼'
    },
    {
      name: 'João Santos',
      service: 'Instalação Elétrica',
      rating: 5,
      comment: 'Plataforma incrível! Consegui 3 orçamentos rapidamente e escolhi o melhor.',
      avatar: '👨‍🔧'
    },
    {
      name: 'Ana Costa',
      service: 'Design de Interiores',
      rating: 5,
      comment: 'Transformaram minha casa dos sonhos em realidade. Recomendo muito!',
      avatar: '👩‍🎨'
    }
  ];

  const stats = [
    { number: '25k+', label: 'Profissionais Verificados', icon: Users },
    { number: '150k+', label: 'Serviços Realizados', icon: CheckCircle },
    { number: '4.9', label: 'Avaliação Média', icon: Star },
    { number: '50+', label: 'Categorias Disponíveis', icon: Award }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-orange-50 text-gray-900 overflow-hidden relative">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50/20 via-transparent to-orange-100/20"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-orange-300/15 rounded-full blur-3xl"></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-orange-100/5 rounded-full blur-3xl"></div>

      {/* Header Futurístico */}
      <header className="relative z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/25">
                <Wrench className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                AjeitaKi
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/professional"
                className="hidden sm:block text-gray-700 hover:text-orange-600 px-4 py-2 text-sm font-medium transition-all hover:bg-orange-50 rounded-lg"
              >
                Sou Profissional
              </Link>
              <Link
                href="/auth/login"
                className="text-gray-700 hover:text-gray-900 px-4 py-2 text-sm font-medium transition-all hover:bg-orange-50 rounded-lg"
              >
                Entrar
              </Link>
              <Link
                href="/auth/register"
                className="bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white px-6 py-2 rounded-xl text-sm font-medium transition-all transform hover:scale-105 shadow-lg shadow-orange-500/25"
              >
                Começar Agora
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section Revolucionário */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-orange-100 to-orange-50 border border-orange-200 rounded-full text-orange-700 text-sm font-semibold shadow-sm">
                  <Sparkles className="h-4 w-4 mr-2 animate-pulse" />
                  Plataforma Inteligente de Serviços
                </div>
                <h1 className="text-5xl md:text-7xl font-black leading-tight">
                  <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-700 bg-clip-text text-transparent">
                    O Futuro dos
                  </span>
                  <br />
                  <span className="bg-gradient-to-r from-orange-600 to-orange-400 bg-clip-text text-transparent">
                    Serviços Domésticos
                  </span>
                </h1>
                <p className="text-xl text-gray-700 leading-relaxed max-w-2xl">
                  Conecte-se com +25.000 profissionais verificados usando nossa IA avançada.
                  Encontre a solução perfeita para qualquer serviço em segundos.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <Link
                  href="/auth/register"
                  className="group inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white font-bold rounded-2xl shadow-xl shadow-orange-500/25 transition-all transform hover:scale-105 hover:shadow-2xl hover:shadow-orange-500/40"
                >
                  <span>Solicitar Serviço</span>
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <button
                  onClick={() => setIsVideoPlaying(true)}
                  className="group inline-flex items-center justify-center px-8 py-4 bg-gray-100 hover:bg-gray-200 border border-gray-300 hover:border-gray-400 text-gray-800 font-semibold rounded-2xl transition-all"
                >
                  <Play className="mr-2 h-5 w-5 text-orange-600" />
                  <span>Ver Demo</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-8 pt-12">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center group">
                    <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl mb-4 mx-auto group-hover:scale-110 transition-all duration-300 shadow-lg">
                      <stat.icon className="h-8 w-8 text-orange-600" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{stat.number}</div>
                    <div className="text-sm text-gray-600 font-medium">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="relative z-10 bg-white p-8 rounded-3xl border border-gray-200 shadow-2xl backdrop-blur-sm">
                <div className="space-y-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
                    <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Search className="h-5 w-5 text-orange-600" />
                      <span className="text-gray-700 font-medium">Buscar: "Eletricista urgente"</span>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-5 rounded-2xl border border-orange-200">
                      <div className="flex items-center space-x-4 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center shadow-lg">
                          <Zap className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="text-gray-900 font-semibold text-lg">João Eletricista</div>
                          <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className="h-3 w-3 text-yellow-400 fill-current" />
                              ))}
                            </div>
                            <span className="text-orange-600 text-sm font-medium">4.9 • 127 avaliações</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-gray-600 text-sm">
                          Disponível agora • 15 min de distância
                        </div>
                        <div className="flex items-center space-x-2 text-green-600">
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium">Online</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -inset-4 bg-gradient-to-r from-orange-100/30 to-orange-200/20 rounded-3xl blur-2xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Categorias Tecnológicas */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Serviços <span className="text-orange-600 relative">
                Inteligentes
                <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Nossa IA conecta você ao profissional ideal baseado em localização, avaliações e disponibilidade em tempo real
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
            {categories.map((category, index) => (
              <Link
                key={category.name}
                href="/auth/register"
                className="group relative bg-white p-8 rounded-3xl border border-gray-200 hover:border-orange-300 hover:shadow-2xl hover:shadow-orange-100/50 transition-all duration-500 hover:scale-105 hover:-translate-y-2"
              >
                <div className="text-center">
                  <div className={`w-20 h-20 ${category.color} rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-xl`}>
                    <category.icon className="h-10 w-10 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2 text-lg">{category.name}</h3>
                  <p className="text-sm text-gray-600 font-medium">{category.items}</p>
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-orange-50/50 to-orange-100/30 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute top-4 right-4 w-3 h-3 bg-orange-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Tecnologia Avançada */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-white via-gray-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-12">
              <div>
                <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                  Tecnologia que <span className="text-orange-600 relative">
                    Transforma
                    <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
                  </span>
                </h2>
                <p className="text-xl text-gray-600 leading-relaxed">
                  Algoritmos avançados garantem a melhor experiência para clientes e profissionais com matching inteligente
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 group hover:border-orange-200">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Smartphone className="h-8 w-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">App Nativo</h3>
                  <p className="text-gray-600 leading-relaxed">Interface otimizada para dispositivos móveis com experiência app-like e navegação fluida</p>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 group hover:border-orange-200">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <MapPin className="h-8 w-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Geolocalização</h3>
                  <p className="text-gray-600 leading-relaxed">Encontre profissionais próximos com precisão GPS avançada e filtros inteligentes</p>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 group hover:border-orange-200">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <MessageCircle className="h-8 w-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Chat em Tempo Real</h3>
                  <p className="text-gray-600 leading-relaxed">Comunicação instantânea com notificações push e mensagens multimídia</p>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 group hover:border-orange-200">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <CreditCard className="h-8 w-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Pagamentos Seguros</h3>
                  <p className="text-gray-600 leading-relaxed">Transações protegidas com criptografia bancária e múltiplas opções de pagamento</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-md">
                <BarChart3 className="h-10 w-10 text-orange-600 mb-4" />
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Analytics em Tempo Real</h3>
                <p className="text-gray-600 mb-4">
                  Dashboards inteligentes com métricas detalhadas de performance
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Taxa de Sucesso</span>
                    <span className="text-orange-600">94.7%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-gradient-to-r from-orange-600 to-orange-400 h-2 rounded-full w-[94.7%]"></div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-md">
                <h4 className="text-lg font-bold text-gray-900 mb-4">Depoimentos Reais</h4>
                <div className="space-y-4">
                  {testimonials.slice(0, 2).map((testimonial, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-2xl">{testimonial.avatar}</span>
                        <div>
                          <div className="text-gray-900 font-medium text-sm">{testimonial.name}</div>
                          <div className="text-orange-600 text-xs">{'⭐'.repeat(testimonial.rating)}</div>
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm">{testimonial.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-orange-50 to-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="bg-white p-16 rounded-3xl border border-gray-200 shadow-2xl backdrop-blur-sm">
            <div className="mb-8">
              <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-orange-100 to-orange-50 border border-orange-200 rounded-full text-orange-700 text-sm font-semibold mb-8 shadow-sm">
                <Users className="h-4 w-4 mr-2" />
                Mais de 25.000 profissionais esperando por você
              </div>
            </div>
            <h2 className="text-4xl md:text-6xl font-bold text-gray-900 mb-8">
              Pronto para <span className="text-orange-600 relative">
                Começar?
                <div className="absolute -bottom-3 left-0 right-0 h-2 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></div>
              </span>
            </h2>
            <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              Junte-se a milhares de clientes satisfeitos. Cadastre-se gratuitamente e encontre o profissional ideal em minutos com nossa plataforma inteligente.
            </p>
            <div className="flex flex-col sm:flex-row justify-center space-y-6 sm:space-y-0 sm:space-x-8">
              <Link
                href="/auth/register"
                className="group inline-flex items-center justify-center px-10 py-5 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-600 text-white font-bold rounded-2xl shadow-2xl shadow-orange-500/30 transition-all transform hover:scale-105 hover:shadow-3xl hover:shadow-orange-500/40"
              >
                <Users className="mr-3 h-6 w-6 group-hover:rotate-12 transition-transform" />
                <span className="text-lg">Cadastrar como Cliente</span>
                <ArrowRight className="ml-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/professional/login"
                className="group inline-flex items-center justify-center px-10 py-5 bg-white hover:bg-gray-50 border-2 border-gray-300 hover:border-orange-300 text-gray-800 hover:text-orange-600 font-semibold rounded-2xl transition-all shadow-lg hover:shadow-xl"
              >
                <Wrench className="mr-3 h-6 w-6 group-hover:scale-110 transition-transform" />
                <span className="text-lg">Sou Profissional</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 🔥 SEÇÃO DE PATROCINADORES */}
      <section className="py-16 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-50 rounded-2xl mb-4">
              <Target className="h-8 w-8 text-orange-600" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Nossos Parceiros
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Empresas que confiam na AjeitaKi para conectar com seus clientes
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto">
            <SponsorsBanner height="h-32 md:h-40" />
          </div>
        </div>
      </section>

      {/* Footer Moderno */}
      <footer className="relative border-t border-gray-200 bg-gradient-to-br from-white via-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-4 gap-12">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-orange-600 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <Wrench className="h-7 w-7 text-white" />
                </div>
                <span className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">AjeitaKi</span>
              </div>
              <p className="text-gray-600 max-w-lg text-lg leading-relaxed">
                A plataforma mais avançada do Brasil para conectar clientes e profissionais de serviços domésticos com tecnologia de ponta.
              </p>
            </div>
            
            <div>
              <h4 className="text-gray-900 font-bold text-lg mb-6">Empresa</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Sobre nós
                </a></li>
                <li><a href="#" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Carreiras
                </a></li>
                <li><a href="#" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Imprensa
                </a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-gray-900 font-bold text-lg mb-6">Suporte</h4>
              <ul className="space-y-3">
                <li><Link href="/suporte" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Central de Ajuda
                </Link></li>
                <li><Link href="/suporte" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Contato
                </Link></li>
                <li><Link href="/termos-de-uso" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Termos de Uso
                </Link></li>
                <li><Link href="/politica-de-privacidade" className="text-gray-600 hover:text-orange-600 hover:translate-x-1 transition-all duration-200 inline-flex items-center">
                  <ArrowRight className="h-3 w-3 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  Política de Privacidade
                </Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-200 mt-16 pt-10 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-600 text-base font-medium">
              © 2024 AjeitaKi. Todos os direitos reservados.
            </p>
            <div className="flex items-center space-x-2 mt-6 md:mt-0">
              <span className="text-gray-600 text-base">Feito com</span>
              <span className="text-red-500 animate-pulse">❤️</span>
              <span className="text-gray-600 text-base font-medium">no Brasil</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Modal de Vídeo */}
      {isVideoPlaying && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-5xl shadow-2xl transform scale-95 animate-pulse">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Como funciona o AjeitaKi</h3>
              <button
                onClick={() => setIsVideoPlaying(false)}
                className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-800 transition-all hover:scale-110"
              >
                ×
              </button>
            </div>
            <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-50 rounded-2xl flex items-center justify-center border border-gray-200">
              <div className="text-center">
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                  <Play className="h-10 w-10 text-orange-600" />
                </div>
                <p className="text-gray-600 text-lg font-medium">Demo em desenvolvimento</p>
                <p className="text-gray-500 text-sm mt-2">Em breve você verá como nossa plataforma funciona na prática</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
