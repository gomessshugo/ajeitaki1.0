'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface HorizontalCard {
  id: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: 'blue' | 'orange' | 'green' | 'purple' | 'red' | 'yellow';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

interface HorizontalCardsProps {
  cards: HorizontalCard[];
  className?: string;
}

export const HorizontalCards: React.FC<HorizontalCardsProps> = ({ cards, className = '' }) => {
  const getColorClasses = (color: string) => {
    const colors = {
      blue: {
        bg: 'from-sky-50 via-sky-100 to-blue-100',
        border: 'border-sky-200',
        text: 'text-sky-700',
        value: 'text-sky-900',
        icon: 'from-sky-500 to-blue-600',
        shadow: 'hover:shadow-sky-200/50'
      },
      orange: {
        bg: 'from-orange-50 via-orange-100 to-red-100',
        border: 'border-orange-200',
        text: 'text-orange-700',
        value: 'text-orange-900',
        icon: 'from-orange-500 to-red-600',
        shadow: 'hover:shadow-orange-200/50'
      },
      green: {
        bg: 'from-emerald-50 via-emerald-100 to-green-100',
        border: 'border-emerald-200',
        text: 'text-emerald-700',
        value: 'text-emerald-900',
        icon: 'from-emerald-500 to-green-600',
        shadow: 'hover:shadow-emerald-200/50'
      },
      purple: {
        bg: 'from-violet-50 via-violet-100 to-purple-100',
        border: 'border-violet-200',
        text: 'text-violet-700',
        value: 'text-violet-900',
        icon: 'from-violet-500 to-purple-600',
        shadow: 'hover:shadow-violet-200/50'
      },
      red: {
        bg: 'from-rose-50 via-rose-100 to-red-100',
        border: 'border-rose-200',
        text: 'text-rose-700',
        value: 'text-rose-900',
        icon: 'from-rose-500 to-red-600',
        shadow: 'hover:shadow-rose-200/50'
      },
      yellow: {
        bg: 'from-amber-50 via-yellow-100 to-orange-100',
        border: 'border-amber-200',
        text: 'text-amber-700',
        value: 'text-amber-900',
        icon: 'from-amber-500 to-yellow-600',
        shadow: 'hover:shadow-amber-200/50'
      }
    };
    
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className={`overflow-x-auto pb-4 ${className}`}>
      <div className="flex space-x-4 min-w-max">
        {cards.map((card) => {
          const colorClasses = getColorClasses(card.color);
          const Icon = card.icon;
          
          return (
            <div
              key={card.id}
              className={`group bg-gradient-to-br ${colorClasses.bg} rounded-2xl p-4 border-2 ${colorClasses.border} hover:shadow-lg ${colorClasses.shadow} hover:scale-105 transition-all duration-300 cursor-pointer min-w-[280px] md:min-w-[320px]`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className={`text-sm font-bold ${colorClasses.text} mb-2`}>
                    {card.title}
                  </p>
                  <p className={`text-3xl md:text-4xl font-black ${colorClasses.value} mb-1`}>
                    {card.value}
                  </p>
                  {card.subtitle && (
                    <p className={`text-xs ${colorClasses.text} font-medium`}>
                      {card.subtitle}
                    </p>
                  )}
                  
                  {card.trend && (
                    <div className={`flex items-center mt-2 text-xs font-medium ${
                      card.trend.isPositive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <span className="mr-1">{card.trend.isPositive ? '↗' : '↘'}</span>
                      <span>{Math.abs(card.trend.value)}% {card.trend.isPositive ? 'aumento' : 'redução'}</span>
                    </div>
                  )}
                </div>
                
                <div className={`w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br ${colorClasses.icon} rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-12 transition-all shadow-lg ml-4`}>
                  <Icon className="h-7 w-7 md:h-8 md:w-8 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HorizontalCards;
