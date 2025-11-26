'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageCircle, Search, Zap, Settings, LogOut, Sun, Moon,
  User, Clock, Send
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { listenToUserChats, Chat } from '@/services/chat';

export default function ChatsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    setLoading(true);
    
    // Ouvir chats do cliente em tempo real
    const unsubscribe = listenToUserChats(user.uid, 'client', (chatsData) => {
      setChats(chatsData);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [user, router]);

  const filteredChats = chats.filter(chat => {
    const otherUserName = chat.clientId === user?.uid 
      ? chat.professionalName 
      : chat.clientName;
    return otherUserName?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className={`border-b sticky top-0 z-40 shadow-lg ${
        theme === 'dark' 
          ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' 
          : 'border-[var(--primary-orange)]/30 bg-white/98'
      } backdrop-blur-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/settings" className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
              }`}>
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className={`rounded-2xl p-6 sm:p-8 relative overflow-hidden border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-[var(--primary-orange)]/20'
          }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <MessageCircle className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className={`text-2xl sm:text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  Mensagens
                </h1>
              </div>
              <p className={`text-sm sm:text-base ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Converse com profissionais
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`} />
            <input
              type="text"
              placeholder="Buscar conversas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-12 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all ${
                theme === 'dark'
                  ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30 text-white placeholder-gray-500'
                  : 'bg-white border-gray-300 text-neutral-black placeholder-gray-400'
              }`}
            />
          </div>
        </div>

        {/* Chats List */}
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto"></div>
              <p className={`mt-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Carregando mensagens...</p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className={`text-center py-12 rounded-xl border ${
              theme === 'dark'
                ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
                : 'bg-white border-gray-200'
            }`}>
              <MessageCircle className={`h-16 w-16 mx-auto mb-4 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <h3 className={`text-lg font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                Nenhuma mensagem ainda
              </h3>
              <p className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Inicie uma conversa com um profissional
              </p>
            </div>
          ) : (
            filteredChats.map((chat) => {
              const otherUserName = chat.clientId === user?.uid 
                ? chat.professionalName 
                : chat.clientName;
              const unreadCount = chat.clientId === user?.uid 
                ? chat.unreadCountClient 
                : chat.unreadCountProfessional;
              const hasUnread = (unreadCount || 0) > 0;
              const lastMessageDate = chat.lastMessageAt?.toDate 
                ? chat.lastMessageAt.toDate() 
                : chat.lastMessageAt 
                  ? new Date(chat.lastMessageAt) 
                  : new Date();

              return (
                <Link
                  key={chat.id}
                  href={`/chat/${chat.id}`}
                  className={`block rounded-xl p-4 border transition-all hover:shadow-lg ${
                    theme === 'dark'
                      ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                      : 'bg-white border-gray-200 hover:border-[var(--primary-orange)]/40'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex-shrink-0">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 flex items-center justify-center">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      {hasUnread && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white"></div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className={`font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                          {otherUserName || 'Usuário'}
                        </h3>
                        <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {lastMessageDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                        </span>
                      </div>
                      <p className={`text-sm truncate ${
                        hasUnread
                          ? theme === 'dark' ? 'text-white font-semibold' : 'text-neutral-black font-semibold'
                          : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {chat.lastMessage || 'Nenhuma mensagem'}
                      </p>
                    </div>

                    <Send className={`h-5 w-5 flex-shrink-0 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
                    }`} />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
