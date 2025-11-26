'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageSquare, Search, Award, Settings, LogOut, Sun, Moon,
  User, Send
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { listenToUserChats, Chat } from '@/services/chat';

export default function ProfessionalChatPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [clientPhotos, setClientPhotos] = useState<Record<string, string>>({});
  const fetchedPhotosRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      router.push('/professional/dashboard');
      return;
    }

    setLoading(true);
    
    // Ouvir chats do profissional em tempo real
    const unsubscribe = listenToUserChats(user.uid, 'professional', (chatsData) => {
      setChats(chatsData);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [user, router]);

  // Buscar fotos de perfil dos clientes quando os chats mudarem
  useEffect(() => {
    if (!chats.length) return;

    chats.forEach((chat) => {
      if (chat.clientId && !fetchedPhotosRef.current.has(chat.clientId)) {
        fetchedPhotosRef.current.add(chat.clientId);
        
        // Buscar foto do cliente
        getDoc(doc(db, 'users', chat.clientId))
          .then(clientDoc => {
            if (clientDoc.exists()) {
              const clientData = clientDoc.data();
              const photo = clientData.photoURL || clientData.avatar;
              if (photo) {
                setClientPhotos(prev => ({
                  ...prev,
                  [chat.clientId]: photo
                }));
              }
            }
          })
          .catch(error => {
            console.error('Erro ao buscar foto do cliente:', error);
          });
      }
    });
  }, [chats]);

  const filteredChats = chats.filter(chat => {
    // Se o usuário atual é o profissional, o outro usuário é o cliente
    const otherUserName = chat.professionalId === user?.uid 
      ? chat.clientName 
      : chat.professionalName;
    return otherUserName?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/professional/settings" className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors">
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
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
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <MessageSquare className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white">
                  Mensagens
                </h1>
              </div>
              <p className="text-sm sm:text-base text-gray-400">
                Converse com seus clientes
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar conversas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all"
            />
          </div>
        </div>

        {/* Chats List */}
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-gray-400">Carregando mensagens...</p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-12 text-center">
              <MessageSquare className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">
                Nenhuma mensagem ainda
              </h3>
              <p className="text-gray-400">
                Suas conversas com clientes aparecerão aqui
              </p>
            </div>
          ) : (
            filteredChats.map((chat) => {
              // Se o usuário atual é o profissional, o outro usuário é o cliente
              const isCurrentUserProfessional = chat.professionalId === user?.uid;
              const otherUserName = isCurrentUserProfessional 
                ? chat.clientName 
                : chat.professionalName;
              const unreadCount = isCurrentUserProfessional 
                ? chat.unreadCountProfessional 
                : chat.unreadCountClient;
              const hasUnread = (unreadCount || 0) > 0;
              const lastMessageDate = chat.lastMessageAt?.toDate 
                ? chat.lastMessageAt.toDate() 
                : chat.lastMessageAt 
                  ? new Date(chat.lastMessageAt) 
                  : new Date();
              const clientPhoto = chat.clientId ? clientPhotos[chat.clientId] : null;

              return (
                <Link
                  key={chat.id}
                  href={`/professional/chat/${chat.id}`}
                  className="block bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-xl p-4 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex-shrink-0">
                      {clientPhoto ? (
                        <img 
                          src={clientPhoto} 
                          alt={otherUserName || 'Cliente'}
                          className="w-12 h-12 rounded-full object-cover border-2 border-[var(--primary-orange)]/30"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 flex items-center justify-center">
                          <User className="h-6 w-6 text-white" />
                        </div>
                      )}
                      {hasUnread && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-neutral-black"></div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-white truncate">
                          {otherUserName || 'Cliente'}
                        </h3>
                        <span className="text-xs text-gray-400">
                          {lastMessageDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                        </span>
                      </div>
                      <p className={`text-sm truncate ${
                        hasUnread ? 'text-white font-semibold' : 'text-gray-400'
                      }`}>
                        {chat.lastMessage || 'Nenhuma mensagem'}
                      </p>
                    </div>

                    <Send className="h-5 w-5 text-gray-600 flex-shrink-0" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}

