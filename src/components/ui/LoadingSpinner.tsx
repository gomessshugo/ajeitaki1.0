'use client';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'orange' | 'blue' | 'green' | 'red' | 'white';
  className?: string;
}

export function LoadingSpinner({ 
  size = 'md', 
  color = 'orange',
  className = '' 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const colorClasses = {
    orange: 'border-orange-500',
    blue: 'border-blue-500',
    green: 'border-green-500',
    red: 'border-red-500',
    white: 'border-white'
  };

  return (
    <div className={`animate-spin ${sizeClasses[size]} border-4 ${colorClasses[color]} border-t-transparent rounded-full ${className}`} />
  );
}

export function FullPageLoader({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
      <div className="flex flex-col items-center space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-white text-lg">{message}</p>
      </div>
    </div>
  );
}

export function InlineLoader({ size = 'md', message }: { size?: 'sm' | 'md'; message?: string }) {
  return (
    <div className="flex items-center justify-center space-x-3 py-8">
      <LoadingSpinner size={size} />
      {message && <span className="text-gray-300">{message}</span>}
    </div>
  );
}
