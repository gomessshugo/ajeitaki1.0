import React from 'react';
import { ExternalLink, Zap, Star, Award } from 'lucide-react';
import { Carousel } from './Carousel';

interface Sponsor {
  id: string;
  name: string;
  logo: string;
  description: string;
  url: string;
  tier: 'premium' | 'gold' | 'silver';
  category: string;
}

interface SponsorsProps {
  userType: 'client' | 'professional';
}

const sponsors = [
  {
    id: '1',
    name: 'Leroy Merlin',
    logo: '🏠',
    description: 'Materiais de construção e decoração com os melhores preços',
    url: 'https://leroymerlin.com.br',
    tier: 'premium' as const,
    category: 'Materiais',
    discount: '15% OFF'
  },
  {
    id: '2',
    name: 'Telhanorte',
    logo: '🔨',
    description: 'Tudo para sua obra, construção e reforma',
    url: 'https://telhanorte.com.br',
    tier: 'premium' as const,
    category: 'Construção',
    discount: '20% OFF'
  },
  {
    id: '3',
    name: 'C&C Casa e Construção',
    logo: '🏗️',
    description: 'Soluções completas para profissionais da construção',
    url: 'https://cc.com.br',
    tier: 'gold' as const,
    category: 'Materiais',
    discount: '10% OFF'
  },
  {
    id: '4',
    name: 'Tramontina',
    logo: '🔧',
    description: 'Ferramentas profissionais de alta qualidade',
    url: 'https://tramontina.com.br',
    tier: 'gold' as const,
    category: 'Ferramentas',
    discount: '12% OFF'
  },
  {
    id: '5',
    name: 'Tigre',
    logo: '🚿',
    description: 'Soluções completas em tubos e conexões',
    url: 'https://tigre.com.br',
    tier: 'silver' as const,
    category: 'Hidráulica',
    discount: '8% OFF'
  },
  {
    id: '6',
    name: 'Sika',
    logo: '⚡',
    description: 'Produtos químicos para construção',
    url: 'https://bra.sika.com',
    tier: 'silver' as const,
    category: 'Químicos',
    discount: '5% OFF'
  }
];

export default function SponsorsSection({ userType }: SponsorsProps) {
  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'premium': return <Award className="h-5 w-5 text-purple-500" />;
      case 'gold': return <Star className="h-5 w-5 text-yellow-500" />;
      case 'silver': return <Zap className="h-5 w-5 text-gray-500" />;
      default: return null;
    }
  };

  const getTierStyles = (tier: string) => {
    if (userType === 'client') {
      switch (tier) {
        case 'premium': return 'border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-150';
        case 'gold': return 'border-yellow-200 bg-gradient-to-br from-yellow-50 to-yellow-100 hover:from-yellow-100 hover:to-yellow-150';
        case 'silver': return 'border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-150';
        default: return 'border-gray-200 bg-white';
      }
    } else {
      // Para profissionais: cartões com fundo branco/claro para contraste no degradê laranja
      switch (tier) {
        case 'premium': return 'border-purple-300 bg-white/95 hover:bg-white shadow-md';
        case 'gold': return 'border-yellow-300 bg-white/95 hover:bg-white shadow-md';
        case 'silver': return 'border-gray-300 bg-white/95 hover:bg-white shadow-md';
        default: return 'border-gray-300 bg-white/95';
      }
    }
  };

  const getTitle = () => {
    return userType === 'professional' 
      ? 'Parceiros Profissionais' 
      : 'Ofertas Especiais para Você';
  };

  const getDescription = () => {
    return userType === 'professional'
      ? 'Descontos exclusivos em materiais e ferramentas para profissionais cadastrados'
      : 'Aproveite ofertas especiais de nossos parceiros para seus projetos';
  };

  const containerClass = userType === 'client' 
    ? 'bg-gradient-to-br from-white via-orange-50/30 to-blue-50/30 border border-orange-100 rounded-2xl p-8 mb-8 shadow-sm'
    : 'bg-gradient-to-br from-[var(--primary-orange)] via-orange-400 to-white border-2 border-orange-300 rounded-2xl p-8 mb-8 shadow-2xl';

  const textClass = userType === 'client' ? 'text-gray-900' : 'text-gray-900';
  const subtextClass = userType === 'client' ? 'text-gray-600' : 'text-gray-800';

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <div className={`w-14 h-14 ${userType === 'client' ? 'bg-gradient-to-br from-orange-400 to-orange-600' : 'bg-white shadow-md'} rounded-2xl flex items-center justify-center shadow-lg`}>
            <Star className={`h-7 w-7 ${userType === 'client' ? 'text-white' : 'text-[var(--primary-orange)]'}`} />
          </div>
          <div>
            <h3 className={`text-2xl font-bold ${textClass} mb-1`}>{getTitle()}</h3>
            <p className={`${subtextClass} text-base`}>{getDescription()}</p>
          </div>
        </div>
        <div className={`text-xs ${userType === 'client' ? 'text-orange-600 bg-orange-100' : 'text-[var(--primary-orange)] bg-white'} px-3 py-2 rounded-full font-medium shadow-md`}>
          ✨ Patrocinado
        </div>
      </div>

      {/* Sponsors Carousel */}
      <div className="mb-6">
        <Carousel 
          items={sponsors} 
          userType={userType}
          autoPlay={true}
          autoPlayInterval={5000}
        />
      </div>

      {/* VIP Program */}
      <div className={`mt-8 p-6 rounded-2xl ${
        userType === 'client' 
          ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white'
          : 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white'
      } relative overflow-hidden shadow-xl`}>
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white/90 rounded-xl flex items-center justify-center shadow-md">
                <Star className="h-6 w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <span className="text-xl font-bold text-white">
                  {userType === 'professional' ? '🚀 Programa PRO' : '👑 Cliente VIP'}
                </span>
                <p className="text-white/95 text-sm mt-1">
                  {userType === 'professional' 
                    ? 'Benefícios exclusivos para profissionais'
                    : 'Vantagens especiais para nossos clientes'
                  }
                </p>
              </div>
            </div>
            <button className="bg-white hover:bg-white/90 text-[var(--primary-orange)] font-bold px-6 py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg">
              Saiba Mais →
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/95 rounded-xl p-4 shadow-md">
              <h5 className="font-bold text-gray-900 mb-2">💰 Descontos Exclusivos</h5>
              <p className="text-gray-800 text-sm">
                {userType === 'professional' 
                  ? 'Até 20% de desconto em materiais e ferramentas'
                  : 'Descontos progressivos baseados no seu histórico'
                }
              </p>
            </div>
            <div className="bg-white/95 rounded-xl p-4 shadow-md">
              <h5 className="font-bold text-gray-900 mb-2">🎁 Benefícios Extras</h5>
              <p className="text-gray-800 text-sm">
                {userType === 'professional' 
                  ? 'Frete grátis, suporte prioritário e catálogo exclusivo'
                  : 'Pontos por serviço, cashback e ofertas personalizadas'
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
