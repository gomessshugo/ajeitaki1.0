'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, FileText, MessageCircle, User, Wallet, Heart } from 'lucide-react';

const BottomNav = () => {
  const pathname = usePathname();

  // Não mostrar o BottomNav na página de chat individual
  if (pathname?.startsWith('/chat/')) {
    return null;
  }

  const navItems = [
    {
      href: '/cliente',
      icon: Home,
      label: 'Início',
    },
    {
      href: '/pedidos',
      icon: FileText,
      label: 'Pedidos',
    },
    {
      href: '/chats',
      icon: MessageCircle,
      label: 'Chat',
    },
    {
      href: '/cliente/favoritos',
      icon: Heart,
      label: 'Favoritos',
    },
    {
      href: '/perfil',
      icon: User,
      label: 'Perfil',
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-neutral-black/98 to-neutral-black/98 backdrop-blur-2xl border-t border-[var(--primary-orange)]/40 px-2 py-2 z-50 shadow-2xl shadow-neutral-black/50 w-full">
      <div className="flex justify-around max-w-screen-lg mx-auto gap-1 sm:gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center py-3 px-2 sm:px-4 rounded-2xl transition-all duration-300 min-w-[60px] sm:min-w-[70px] relative tap-animation ${
                isActive
                  ? 'text-white bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 scale-110 shadow-lg shadow-[var(--primary-orange)]/30'
                  : 'text-gray-300 hover:text-white hover:bg-neutral-black-light/50 active:scale-95'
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
                  isActive ? 'scale-110 drop-shadow-lg' : ''
                }`}
              />
              <span className={`text-xs mt-1 transition-all duration-300 font-semibold ${
                isActive ? 'text-white' : 'text-gray-300'
              }`}>
                {item.label}
              </span>
              {isActive && (
                <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-6 h-1 bg-gradient-to-r from-[var(--primary-orange)] to-orange-500 rounded-full shadow-lg shadow-[var(--primary-orange)]/50"></div>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
