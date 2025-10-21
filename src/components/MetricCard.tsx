import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    label: string;
    type: 'up' | 'down' | 'neutral';
  };
  color: 'blue' | 'orange' | 'green' | 'purple' | 'yellow' | 'red';
  onClick?: () => void;
}

const colorClasses = {
  blue: {
    gradient: 'from-blue-50 to-blue-100',
    border: 'border-blue-200',
    text: 'text-blue-900',
    subtitle: 'text-blue-600',
    icon: 'bg-blue-500',
    hover: 'hover:shadow-blue-200'
  },
  orange: {
    gradient: 'from-orange-50 to-orange-100',
    border: 'border-orange-200',
    text: 'text-orange-900',
    subtitle: 'text-orange-600',
    icon: 'bg-[var(--primary-orange)]',
    hover: 'hover:shadow-orange-200'
  },
  green: {
    gradient: 'from-green-50 to-green-100',
    border: 'border-green-200',
    text: 'text-green-900',
    subtitle: 'text-green-600',
    icon: 'bg-green-500',
    hover: 'hover:shadow-green-200'
  },
  purple: {
    gradient: 'from-purple-50 to-purple-100',
    border: 'border-purple-200',
    text: 'text-purple-900',
    subtitle: 'text-purple-600',
    icon: 'bg-purple-500',
    hover: 'hover:shadow-purple-200'
  },
  yellow: {
    gradient: 'from-yellow-50 to-yellow-100',
    border: 'border-yellow-200',
    text: 'text-yellow-900',
    subtitle: 'text-yellow-600',
    icon: 'bg-yellow-500',
    hover: 'hover:shadow-yellow-200'
  },
  red: {
    gradient: 'from-red-50 to-red-100',
    border: 'border-red-200',
    text: 'text-red-900',
    subtitle: 'text-red-600',
    icon: 'bg-red-500',
    hover: 'hover:shadow-red-200'
  }
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  color,
  onClick
}) => {
  const classes = colorClasses[color];
  
  const getTrendIcon = () => {
    switch (trend?.type) {
      case 'up':
        return <TrendingUp className="h-3 w-3 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-3 w-3 text-red-500" />;
      default:
        return <Minus className="h-3 w-3 text-gray-400" />;
    }
  };

  const getTrendColor = () => {
    switch (trend?.type) {
      case 'up':
        return 'text-green-500';
      case 'down':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div 
      className={`group bg-gradient-to-br ${classes.gradient} rounded-2xl p-6 ${classes.border} border hover:shadow-lg ${classes.hover} hover:scale-105 transition-all duration-300 ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${classes.subtitle} mb-1`}>{title}</p>
          <p className={`text-3xl font-bold ${classes.text}`}>
            {value}
          </p>
          {subtitle && (
            <p className={`text-xs ${classes.subtitle} mt-1`}>{subtitle}</p>
          )}
          
          {trend && (
            <div className="flex items-center mt-3 text-xs">
              {getTrendIcon()}
              <span className={`ml-1 ${getTrendColor()}`}>
                {trend.value > 0 ? '+' : ''}{trend.value}% {trend.label}
              </span>
            </div>
          )}
        </div>
        
        <div className={`w-14 h-14 ${classes.icon} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
          <div className="text-white">
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
};
