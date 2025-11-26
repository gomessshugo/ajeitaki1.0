'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Briefcase, 
  Calendar, 
  MessageSquare, 
  User,
  Wallet,
  BarChart3,
  Settings,
  Image
} from 'lucide-react';

const ProfessionalBottomNav = () => {
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState('dashboard');

  const navItems = [
    {
      id: 'dashboard',
      label: 'Início',
      icon: Home,
      href: '/professional/dashboard'
    },
    {
      id: 'jobs',
      label: 'Trabalhos',
      icon: Briefcase,
      href: '/professional/jobs'
    },
    {
      id: 'agenda',
      label: 'Agenda',
      icon: Calendar,
      href: '/professional/agenda'
    },
    {
      id: 'wallet',
      label: 'Carteira',
      icon: Wallet,
      href: '/professional/carteira'
    },
    {
      id: 'messages',
      label: 'Chat',
      icon: MessageSquare,
      href: '/professional/chat'
    }
  ];

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-neutral-black/98 to-neutral-black-light/95 backdrop-blur-2xl border-t border-[var(--primary-orange)]/40 px-2 py-2 z-50 shadow-2xl shadow-neutral-black/50 w-full">
      <div className="flex justify-around max-w-screen-lg mx-auto gap-1 sm:gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex flex-col items-center py-3 px-2 sm:px-4 rounded-2xl transition-all duration-300 min-w-[60px] sm:min-w-[70px] relative tap-animation ${
                active
                  ? 'text-white bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 scale-110 shadow-lg shadow-[var(--primary-orange)]/30'
                  : 'text-gray-400 hover:text-white hover:bg-neutral-black-light/50 active:scale-95'
              }`}
              style={{
                WebkitTapHighlightColor: 'transparent',
                WebkitTouchCallout: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none'
              }}
            >
              <Icon
                size={20}
                className={`transition-all duration-300 sm:size-24 ${
                  active ? 'scale-110 drop-shadow-lg' : ''
                }`}
              />
              <span className={`text-xs mt-1 transition-all duration-300 font-semibold ${
                active ? 'text-white' : 'text-gray-400'
              }`}>
                {item.label}
              </span>
              {active && (
                <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-6 h-1 bg-gradient-to-r from-[var(--primary-orange)] to-orange-500 rounded-full shadow-lg shadow-[var(--primary-orange)]/50"></div>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default ProfessionalBottomNav;
