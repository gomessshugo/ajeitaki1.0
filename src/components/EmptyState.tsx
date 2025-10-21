import React from 'react';
import { Plus, Search, MapPin, Clock, Users, Briefcase } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
  type: 'client-no-requests' | 'client-filtered' | 'professional-no-jobs' | 'professional-filtered';
  filter?: string;
  onClearFilter?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ type, filter, onClearFilter }) => {
  const getContent = () => {
    switch (type) {
      case 'client-no-requests':
        return {
          icon: <Plus className="h-16 w-16 text-gray-300" />,
          title: 'Nenhum pedido ainda',
          description: 'Comece criando seu primeiro pedido de serviço e conecte-se com profissionais qualificados.',
          action: (
            <Link
              href="/pedidos/novo"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white font-semibold rounded-xl shadow-lg transition-all duration-200"
            >
              <Plus className="h-5 w-5 mr-2" />
              Fazer primeiro pedido
            </Link>
          )
        };
      
      case 'client-filtered':
        return {
          icon: <Search className="h-16 w-16 text-gray-300" />,
          title: `Nenhum pedido com status "${filter}"`,
          description: 'Tente alterar o filtro para ver pedidos com outros status.',
          action: onClearFilter ? (
            <button
              onClick={onClearFilter}
              className="inline-flex items-center px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-all duration-200"
            >
              Ver todos os pedidos
            </button>
          ) : null
        };
      
      case 'professional-no-jobs':
        return {
          icon: <Briefcase className="h-16 w-16 text-gray-400" />,
          title: 'Nenhum trabalho disponível',
          description: 'Não há trabalhos disponíveis no momento. Verifique novamente em alguns minutos.',
          action: (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Clock className="h-4 w-4" />
              <span>Atualizamos a cada 30 segundos</span>
            </div>
          )
        };
      
      case 'professional-filtered':
        return {
          icon: <Search className="h-16 w-16 text-gray-400" />,
          title: 'Nenhum trabalho encontrado',
          description: `Não encontramos trabalhos que correspondam aos filtros aplicados${filter ? ` para "${filter}"` : ''}.`,
          action: onClearFilter ? (
            <button
              onClick={onClearFilter}
              className="inline-flex items-center px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-xl transition-all duration-200"
            >
              Limpar filtros
            </button>
          ) : null
        };
      
      default:
        return {
          icon: <div className="h-16 w-16 bg-gray-200 rounded-full" />,
          title: 'Nada encontrado',
          description: 'Não há itens para exibir no momento.',
          action: null
        };
    }
  };

  const content = getContent();
  const isClientTheme = type.startsWith('client');

  return (
    <div className={`${isClientTheme ? 'bg-white' : 'bg-gray-800/50 border border-gray-700'} rounded-2xl p-12 text-center`}>
      <div className="flex flex-col items-center">
        <div className="mb-6">
          {content.icon}
        </div>
        
        <h3 className={`text-xl font-semibold ${isClientTheme ? 'text-gray-900' : 'text-white'} mb-2`}>
          {content.title}
        </h3>
        
        <p className={`${isClientTheme ? 'text-gray-600' : 'text-gray-400'} mb-6 max-w-md mx-auto leading-relaxed`}>
          {content.description}
        </p>
        
        {content.action && (
          <div className="mb-4">
            {content.action}
          </div>
        )}
        
        {/* Elementos decorativos */}
        <div className="flex items-center justify-center space-x-2 mt-4 opacity-30">
          <div className={`w-2 h-2 ${isClientTheme ? 'bg-gray-300' : 'bg-gray-600'} rounded-full`}></div>
          <div className={`w-2 h-2 ${isClientTheme ? 'bg-gray-300' : 'bg-gray-600'} rounded-full`}></div>
          <div className={`w-2 h-2 ${isClientTheme ? 'bg-gray-300' : 'bg-gray-600'} rounded-full`}></div>
        </div>
      </div>
    </div>
  );
};
