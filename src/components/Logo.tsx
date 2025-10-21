import React from 'react';
import { Wrench, Home, Zap } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'white' | 'dark';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  variant = 'default', 
  showText = true,
  className = '' 
}) => {
  const sizes = {
    sm: { container: 'w-8 h-8', icon: 'w-4 h-4', text: 'text-lg' },
    md: { container: 'w-12 h-12', icon: 'w-6 h-6', text: 'text-2xl' },
    lg: { container: 'w-16 h-16', icon: 'w-8 h-8', text: 'text-3xl' },
    xl: { container: 'w-20 h-20', icon: 'w-10 h-10', text: 'text-4xl' }
  };

  const variants = {
    default: {
      container: 'bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 shadow-lg',
      text: 'text-[var(--primary-black)]'
    },
    white: {
      container: 'bg-gradient-to-br from-white to-gray-100 shadow-md border border-gray-200',
      text: 'text-[var(--primary-orange)]'
    },
    dark: {
      container: 'bg-gradient-to-br from-gray-800 to-gray-900 shadow-lg',
      text: 'text-white'
    }
  };

  const currentSize = sizes[size];
  const currentVariant = variants[variant];

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      {/* Logo Icon */}
      <div className={`${currentSize.container} ${currentVariant.container} rounded-2xl flex items-center justify-center relative overflow-hidden group transition-all duration-300 hover:scale-110`}>
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        
        {/* Main icon - Wrench */}
        <div className="relative z-10 flex items-center justify-center">
          <Wrench 
            className={`${currentSize.icon} ${
              variant === 'white' ? 'text-[var(--primary-orange)]' : 'text-white'
            } transform -rotate-12 group-hover:rotate-0 transition-transform duration-300`} 
          />
          
          {/* Small decorative icons */}
          <div className={`absolute -top-1 -right-1 ${
            size === 'sm' ? 'w-2 h-2' : 'w-3 h-3'
          } ${
            variant === 'white' ? 'bg-[var(--primary-orange)]' : 'bg-white'
          } rounded-full opacity-80`}>
            <Zap className={`${
              size === 'sm' ? 'w-1 h-1' : 'w-2 h-2'
            } ${
              variant === 'white' ? 'text-white' : 'text-[var(--primary-orange)]'
            } absolute inset-0.5`} />
          </div>
        </div>
      </div>

      {/* Logo Text */}
      {showText && (
        <div className="flex flex-col">
          <div className={`${currentSize.text} font-black ${currentVariant.text} leading-none`}>
            <span className="bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 bg-clip-text text-transparent">
              Ajeita
            </span>
            <span className={variant === 'white' ? 'text-gray-700' : 'text-[var(--primary-black)]'}>
              Ki
            </span>
          </div>
          <div className={`text-xs font-medium ${
            variant === 'white' ? 'text-gray-500' : 'text-gray-600'
          } -mt-1`}>
            Soluções na sua casa
          </div>
        </div>
      )}
    </div>
  );
};

// Component for animated logo loading
export const AnimatedLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  return (
    <div className="flex items-center justify-center space-x-2">
      <div className="relative">
        <Logo size={size} showText={false} />
        <div className="absolute inset-0 animate-ping bg-[var(--primary-orange)]/20 rounded-2xl"></div>
      </div>
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-[var(--primary-orange)] rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-[var(--primary-orange)] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
        <div className="w-2 h-2 bg-[var(--primary-orange)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
      </div>
    </div>
  );
};

export default Logo;
